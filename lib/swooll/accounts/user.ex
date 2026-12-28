defmodule Swooll.Accounts.User do
  use Swooll.Schema

  schema "users" do
    field :username, :string
    field :email, :string, redact: true
    field :password, :string, virtual: true, redact: true
    field :password_hash, :string, redact: true
    field :name, :string
    field :bio, :string
    field :avatar_media_id, Ecto.UUID
    # nil: follow the device language.
    field :locale, :string
    field :unit_system, :string, default: "metric"
    timestamps()
  end

  def registration_changeset(user, attrs) do
    user
    |> cast(attrs, [:username, :email])
    |> update_change(:username, &normalize/1)
    |> update_change(:email, &normalize/1)
    |> validate_required([:username, :email])
    |> validate_format(:username, ~r/\A[a-z0-9_]{3,30}\z/)
    |> validate_format(:email, ~r/\A[^\s@]+@[^\s@]+\.[^\s@]+\z/)
    |> validate_length(:email, max: 160)
    |> unique_constraint(:username)
    |> unique_constraint(:email)
    |> profile_changeset(attrs)
    |> password_changeset(attrs)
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

  @doc "Profile edit by an existing user, who may also pick an uploaded avatar."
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
    # bcrypt ignores everything past the 72nd byte.
    |> validate_length(:password, max: 72, count: :bytes)
    |> hash_password()
  end

  defp hash_password(%{valid?: true, changes: %{password: password}} = changeset) do
    changeset
    |> put_change(:password_hash, Bcrypt.hash_pwd_salt(password))
    |> delete_change(:password)
  end

  defp hash_password(changeset), do: changeset

  defp normalize(value), do: value && value |> String.trim() |> String.downcase()
end
