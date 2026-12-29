defmodule Swooll.Accounts do
  import Ecto.Query
  import Swooll.Search, only: [matches: 2]
  alias Swooll.{Events, Page, RateLimiter, Repo, Social}
  alias Swooll.Accounts.{EmailCode, MailWorker, Session, User}

  @session_days 60

  def register(attrs) do
    Repo.transact(fn ->
      with {:ok, user} <- %User{} |> User.registration_changeset(attrs) |> Repo.insert() do
        send_mail(:confirm_email, user.email, user)
        {:ok, {user, create_session(user)}}
      end
    end)
  end

  def request_confirmation(%User{email_confirmed_at: nil} = user) do
    with :ok <- limit_mail(user.id) do
      send_mail(:confirm_email, user.email, user)
      :ok
    end
  end

  def request_confirmation(_user), do: {:error, :email_already_confirmed}

  def request_email_change(user, email, password) do
    changeset = User.email_changeset(user, %{"email" => email})

    with :ok <- verify_password(user, password),
         {:ok, %{email: email}} <- Ecto.Changeset.apply_action(changeset, :update),
         :ok <- limit_mail(user.id) do
      send_mail(:confirm_email, email, user)
      :ok
    end
  end

  def confirm_email(user, code) do
    with {:ok, email} <- EmailCode.redeem(user.id, :confirm_email, code),
         {:ok, user} <- user |> User.confirmation_changeset(email) |> Repo.update() do
      announce_update(user)
      {:ok, user}
    end
  end

  def request_password_reset(email) when is_binary(email) do
    email = User.normalize(email)
    if limit_mail(email) == :ok, do: send_mail(:reset_password, email, nil)
    :ok
  end

  def request_password_reset(_), do: :ok

  def reset_password(email, code, password) when is_binary(email) do
    user = Repo.get_by(User, email: User.normalize(email))
    changeset = User.password_changeset(user || %User{}, %{"password" => password})

    with {:ok, _} <- Ecto.Changeset.apply_action(changeset, :update),
         {:ok, email} <- redeem_reset(user, code) do
      Repo.transact(fn ->
        user = Repo.update!(changeset)
        if user.email == email, do: user |> User.confirmation_changeset(email) |> Repo.update!()
        Repo.delete_all(from c in EmailCode, where: c.user_id == ^user.id)
        {:ok, end_sessions(user.id)}
      end)
    end
  end

  def reset_password(_, _, _), do: {:error, :invalid_code}

  defp redeem_reset(nil, _code), do: {:error, :invalid_code}
  defp redeem_reset(user, code), do: EmailCode.redeem(user.id, :reset_password, code)

  defp limit_mail(key), do: RateLimiter.hit({:mail, key}, 5, :timer.hours(1))

  defp send_mail(purpose, email, user) do
    Oban.insert!(
      MailWorker.new(%{
        purpose: purpose,
        email: email,
        user_id: user && user.id,
        locale: (user && user.locale) || Swooll.Locale.current()
      })
    )
  end

  def login(login, password) when is_binary(login) and is_binary(password) do
    login = login |> String.trim() |> String.downcase()
    user = Repo.one(from u in User, where: u.username == ^login or u.email == ^login)

    cond do
      is_nil(user) ->
        Bcrypt.no_user_verify()
        {:error, :invalid_credentials}

      not Bcrypt.verify_pass(password, user.password_hash) ->
        {:error, :invalid_credentials}

      User.suspended?(user) ->
        {:error, :account_suspended}

      true ->
        {:ok, {user, create_session(user)}}
    end
  end

  def login(_, _), do: {:error, :invalid_credentials}

  def authenticate(token) when is_binary(token),
    do: open_session(from s in Session, where: s.token_hash == ^hash(token))

  def authenticate(_), do: {:error, :unauthorized}

  def authenticate_session(id), do: open_session(from s in Session, where: s.id == ^id)

  defp open_session(query) do
    query = from s in query, where: s.expires_at > ^DateTime.utc_now(), preload: :user

    case Repo.one(query) do
      nil ->
        {:error, :unauthorized}

      session ->
        if User.suspended?(session.user), do: {:error, :unauthorized}, else: {:ok, session}
    end
  end

  def logout(%Session{} = session) do
    Repo.delete_all(from s in Session, where: s.id == ^session.id)
    :ok
  end

  def update_profile(user, attrs) do
    with {:ok, user} <- user |> User.update_changeset(attrs) |> Repo.update() do
      announce_update(user)
      {:ok, user}
    end
  end

  def accept_terms(user) do
    user = user |> User.terms_changeset() |> Repo.update!()
    announce_update(user)
    {:ok, user}
  end

  defp announce_update(user) do
    Events.relations_changed([user.id])
    Events.broadcast("user:" <> user.id, "account.updated", %{user: user})
  end

  def get_user(id), do: Repo.get(User, id)

  def change_password(%Session{user: user} = session, current, new) do
    with :ok <- verify_password(user, current) do
      Repo.transact(fn ->
        with {:ok, _} <- user |> User.password_changeset(%{"password" => new}) |> Repo.update() do
          {_, revoked} =
            Repo.delete_all(
              from s in Session,
                where: s.user_id == ^user.id and s.id != ^session.id,
                select: s.id
            )

          {:ok, revoked}
        end
      end)
    end
  end

  def delete_account(user, password) do
    with :ok <- verify_password(user, password) do
      ids = Repo.all(from s in Session, where: s.user_id == ^user.id, select: s.id)

      Repo.transact(fn ->
        Swooll.Media.purge(Swooll.Media.ids_of_user(user.id))
        Swooll.Exports.purge(user)
        Repo.delete_all(from u in User, where: u.id == ^user.id)
        {:ok, ids}
      end)
    end
  end

  def suspend(user, until) do
    Repo.transact(fn ->
      user
      |> Ecto.Changeset.change(suspended_at: DateTime.utc_now(), suspended_until: until)
      |> Repo.update!()

      {:ok, end_sessions(user.id)}
    end)
  end

  def reinstate(user) do
    user |> Ecto.Changeset.change(suspended_at: nil, suspended_until: nil) |> Repo.update!()
    :ok
  end

  def set_role(username, role) when role in [:member, :moderator] do
    with %User{} = user <- Repo.get_by(User, username: username) do
      user = user |> Ecto.Changeset.change(role: role) |> Repo.update!()
      announce_update(user)
      {:ok, user}
    else
      nil -> {:error, :not_found}
    end
  end

  def fetch_user(viewer, username) when is_binary(username) do
    query =
      from u in User,
        where: u.username == ^String.downcase(username),
        where: u.id not in subquery(Social.hidden_ids(viewer.id))

    case Repo.one(query) do
      nil -> {:error, :not_found}
      user -> {:ok, user}
    end
  end

  def fetch_user(_, _), do: {:error, :not_found}

  def search_users(viewer, params) do
    term = Swooll.Search.prefix(params["q"])

    User
    |> where([u], matches(u.username, ^term) or matches(u.name, ^term))
    |> where([u], u.id not in subquery(Social.hidden_ids(viewer.id)))
    |> Page.paginate(params)
  end

  defp end_sessions(user_id) do
    {_, ids} = Repo.delete_all(from s in Session, where: s.user_id == ^user_id, select: s.id)
    ids
  end

  def verify_password(user, password) do
    if is_binary(password) and Bcrypt.verify_pass(password, user.password_hash),
      do: :ok,
      else: {:error, :invalid_credentials}
  end

  defp create_session(user) do
    token = 32 |> :crypto.strong_rand_bytes() |> Base.url_encode64(padding: false)

    Repo.insert!(%Session{
      user_id: user.id,
      token_hash: hash(token),
      expires_at: DateTime.add(DateTime.utc_now(), @session_days, :day)
    })

    token
  end

  defp hash(token), do: :crypto.hash(:sha256, token)
end
