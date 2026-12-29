defmodule Swooll.Repo.Migrations.AddChatExtras do
  use Ecto.Migration

  def change do
    alter table(:remarks) do
      add :choices, {:array, :string}, null: false, default: []
      add :workout_id, references(:workouts, on_delete: :nilify_all)
    end

    create index(:remarks, [:workout_id], where: "workout_id IS NOT NULL")

    create table(:votes, primary_key: false) do
      add :remark_id, references(:remarks, on_delete: :delete_all), primary_key: true
      add :user_id, references(:users, on_delete: :delete_all), primary_key: true
      add :choice, :integer, null: false
      add :created_at, :utc_datetime_usec, null: false
    end

    create index(:votes, [:user_id])

    alter table(:notifications) do
      add :circle_id, references(:circles, on_delete: :delete_all)
      add :remark_id, references(:remarks, on_delete: :delete_all)
    end

    create index(:notifications, [:circle_id], where: "circle_id IS NOT NULL")
    create index(:notifications, [:remark_id], where: "remark_id IS NOT NULL")
  end
end
