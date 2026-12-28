defmodule Swooll.Repo.Migrations.CreateReports do
  use Ecto.Migration

  def change do
    alter table(:users) do
      add :role, :string, null: false, default: "member"
      add :suspended_at, :utc_datetime_usec
      add :suspended_until, :utc_datetime_usec
    end

    create table(:reports) do
      add :reporter_id, references(:users, on_delete: :nilify_all)
      add :target_user_id, references(:users, on_delete: :delete_all), null: false
      add :target_kind, :string, null: false
      add :target_id, :uuid, null: false
      add :reason, :string, null: false
      add :details, :string, size: 1000
      add :snapshot, :map, null: false
      add :status, :string, null: false
      add :resolution, :string
      add :note, :string, size: 1000
      add :resolved_by_id, references(:users, on_delete: :nilify_all)
      add :resolved_at, :utc_datetime_usec
      timestamps(updated_at: false)
    end

    create index(:reports, [:status, :id])
    create index(:reports, [:target_kind, :target_id])
    create index(:reports, [:target_user_id])
    create index(:reports, [:resolved_by_id])

    create unique_index(:reports, [:reporter_id, :target_kind, :target_id],
             where: "status = 'open'",
             name: :reports_one_open_per_reporter
           )
  end
end
