defmodule Swooll.Accounts.User do
  use Swooll.Schema

  schema "users" do
    field :username, :string
    field :email, :string, redact: true
    field :email_confirmed_at, :utc_datetime_usec
    field :role, Ecto.Enum, values: [:member, :moderator], default: :member
    field :suspended_at, :utc_datetime_usec
    field :suspended_until, :utc_datetime_usec
    field :password, :string, virtual: true, redact: true
    field :password_hash, :string, redact: true
    field :name, :string
    field :bio, :string
    field :avatar_media_id, Ecto.UUID
    field :locale, :string
    field :birth_date, :date, redact: true
    field :accept_terms, :boolean, virtual: true
    field :terms_version, :string
    field :terms_accepted_at, :utc_datetime_usec
    field :unit_system, :string, default: "metric"
    timestamps()
  end

  def registration_changeset(user, attrs) do
    user
    |> cast(attrs, [:username])
    |> update_change(:username, &normalize/1)
    |> validate_required([:username])
    |> validate_format(:username, ~r/\A[a-z0-9_]{3,30}\z/)
    |> unique_constraint(:username)
    |> email_changeset(attrs)
    |> profile_changeset(attrs)
    |> password_changeset(attrs)
    |> consent_changeset(attrs)
  end

  def consent_changeset(user, attrs) do
    user
    |> cast(attrs, [:birth_date, :accept_terms])
    |> validate_required([:birth_date])
    |> validate_age()
    |> validate_acceptance(:accept_terms)
    |> terms_changeset()
  end

  def terms_changeset(user) do
    change(user, terms_version: legal(:terms_version), terms_accepted_at: DateTime.utc_now())
  end

  def terms_current?(user), do: user.terms_version == legal(:terms_version)

  defp validate_age(changeset) do
    min_age = legal(:min_age)
    latest = Date.shift(Date.utc_today(), year: -min_age)

    validate_change(changeset, :birth_date, fn :birth_date, date ->
      cond do
        Date.after?(date, Date.utc_today()) or date.year < 1900 ->
          [birth_date: {"is invalid", validation: :date}]

        Date.after?(date, latest) ->
          [birth_date: {"is too young", validation: :min_age, min_age: min_age}]

        true ->
          []
      end
    end)
  end

  defp legal(key), do: Application.fetch_env!(:swooll, :legal)[key]

  def email_changeset(user, attrs) do
    user
    |> cast(attrs, [:email])
    |> update_change(:email, &normalize/1)
    |> validate_required([:email])
    |> validate_format(:email, ~r/\A[^\s@]+@[^\s@]+\.[^\s@]+\z/)
    |> validate_length(:email, max: 160)
    |> unsafe_validate_unique(:email, Swooll.Repo)
    |> unique_constraint(:email)
  end

  def suspended?(%{suspended_at: nil}), do: false
  def suspended?(%{suspended_until: nil}), do: true
  def suspended?(%{suspended_until: until}), do: DateTime.after?(until, DateTime.utc_now())

  def confirmation_changeset(user, email) do
    user
    |> change(email: email, email_confirmed_at: DateTime.utc_now())
    |> unique_constraint(:email)
  end

  def profile_changeset(user, attrs) do
    user
    |> cast(attrs, [:name, :bio, :locale, :unit_system])
    |> validate_required([:name, :unit_system])
    |> validate_inclusion(:locale, Swooll.Locale.supported())
    |> validate_inclusion(:unit_system, ~w(metric imperial))
    |> validate_length(:name, max: 60)
    |> validate_length(:bio, max: 300)
  end

  def update_changeset(user, attrs) do
    user |> cast(attrs, [:avatar_media_id]) |> validate_avatar() |> profile_changeset(attrs)
  end

  defp validate_avatar(changeset) do
    validate_change(changeset, :avatar_media_id, fn :avatar_media_id, id ->
      if Swooll.Media.avatar?(changeset.data.id, id),
        do: [],
        else: [avatar_media_id: {"is not available", validation: :media}]
    end)
  end

  def password_changeset(user, attrs) do
    user
    |> cast(attrs, [:password])
    |> validate_required([:password])
    |> validate_length(:password, min: 8)
    |> validate_length(:password, max: 72, count: :bytes)
    |> hash_password()
  end

  defp hash_password(%{valid?: true, changes: %{password: password}} = changeset) do
    changeset
    |> put_change(:password_hash, Bcrypt.hash_pwd_salt(password))
    |> delete_change(:password)
  end

  defp hash_password(changeset), do: changeset

  def normalize(value), do: value && value |> String.trim() |> String.downcase()
end
