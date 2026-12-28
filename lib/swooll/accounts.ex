defmodule Swooll.Accounts do
  @moduledoc "Accounts, passwords and sessions. Only a hash of each token is stored."

  import Ecto.Query
  import Swooll.Search, only: [matches: 2]
  alias Swooll.{Page, Repo, Social}
  alias Swooll.Accounts.{Session, User}

  @session_days 60

  def register(attrs) do
    Repo.transact(fn ->
      with {:ok, user} <- %User{} |> User.registration_changeset(attrs) |> Repo.insert() do
        {:ok, {user, create_session(user)}}
      end
    end)
  end

  def login(login, password) when is_binary(login) and is_binary(password) do
    login = login |> String.trim() |> String.downcase()
    user = Repo.one(from u in User, where: u.username == ^login or u.email == ^login)

    if user && Bcrypt.verify_pass(password, user.password_hash) do
      {:ok, {user, create_session(user)}}
    else
      # Take the same time when the account doesn't exist.
      unless user, do: Bcrypt.no_user_verify()
      {:error, :invalid_credentials}
    end
  end

  def login(_, _), do: {:error, :invalid_credentials}

  def authenticate(token) when is_binary(token) do
    query =
      from s in Session,
        where: s.token_hash == ^hash(token) and s.expires_at > ^DateTime.utc_now(),
        preload: :user

    case Repo.one(query) do
      nil -> {:error, :unauthorized}
      session -> {:ok, session}
    end
  end

  def authenticate(_), do: {:error, :unauthorized}

  def logout(%Session{} = session) do
    Repo.delete_all(from s in Session, where: s.id == ^session.id)
    :ok
  end

  def update_profile(user, attrs) do
    with {:ok, user} <- user |> User.update_changeset(attrs) |> Repo.update() do
      # Open channels reload the person, so a new language applies at once.
      Swooll.Events.relations_changed([user.id])
      {:ok, user}
    end
  end

  def get_user(id), do: Repo.get(User, id)

  @doc "Changes the password and returns the ids of the other sessions, now revoked."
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

  @doc "Deletes the account and everything it owns. Returns the ids of the ended sessions."
  def delete_account(user, password) do
    with :ok <- verify_password(user, password) do
      ids = Repo.all(from s in Session, where: s.user_id == ^user.id, select: s.id)

      Repo.transact(fn ->
        Swooll.Media.purge(Swooll.Media.ids_of_user(user.id))
        Repo.delete_all(from u in User, where: u.id == ^user.id)
        {:ok, ids}
      end)
    end
  end

  @doc "A profile as seen by `viewer`. Blocked people get a 404."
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

  defp verify_password(user, password) do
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
