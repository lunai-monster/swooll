defmodule Swooll.Repo.Migrations.CreateExports do
  use Ecto.Migration

  def change do
    create table(:exports) do
      add :user_id, references(:users, on_delete: :delete_all), null: false
      add :status, :string, null: false
      add :expires_at, :utc_datetime_usec, null: false
      timestamps()
    end

    create unique_index(:exports, [:user_id])
    create index(:exports, [:expires_at])
  end
end
