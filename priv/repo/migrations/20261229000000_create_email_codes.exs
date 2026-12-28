defmodule Swooll.Repo.Migrations.CreateEmailCodes do
  use Ecto.Migration

  def change do
    alter table(:users) do
      add :email_confirmed_at, :utc_datetime_usec
    end

    create table(:email_codes) do
      add :user_id, references(:users, on_delete: :delete_all), null: false
      add :purpose, :string, null: false
      add :email, :string, null: false
      add :code_hash, :binary, null: false
      add :attempts, :integer, null: false, default: 0
      add :expires_at, :utc_datetime_usec, null: false
      timestamps(updated_at: false)
    end

    create unique_index(:email_codes, [:user_id, :purpose])
  end
end
