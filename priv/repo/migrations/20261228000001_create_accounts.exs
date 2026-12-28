defmodule Swooll.Repo.Migrations.CreateAccounts do
  use Ecto.Migration

  def change do
    # Accent-insensitive search: "sao paulo" finds "São Paulo".
    execute "CREATE EXTENSION IF NOT EXISTS unaccent", "DROP EXTENSION IF EXISTS unaccent"

    create table(:users) do
      add :username, :string, null: false
      add :email, :string, null: false
      add :password_hash, :string, null: false
      add :name, :string, null: false
      add :bio, :string, size: 300
      add :avatar_media_id, :uuid
      add :locale, :string
      add :unit_system, :string, null: false, default: "metric"
      timestamps()
    end

    create unique_index(:users, [:username])
    create unique_index(:users, [:email])

    create table(:sessions) do
      add :user_id, references(:users, on_delete: :delete_all), null: false
      add :token_hash, :binary, null: false
      add :expires_at, :utc_datetime_usec, null: false
      timestamps(updated_at: false)
    end

    create unique_index(:sessions, [:token_hash])
    create index(:sessions, [:user_id])
  end
end
