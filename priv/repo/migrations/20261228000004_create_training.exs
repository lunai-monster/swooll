defmodule Swooll.Repo.Migrations.CreateTraining do
  use Ecto.Migration

  def change do
    create table(:exercises) do
      add :slug, :string, null: false
      add :names, :map, null: false
      add :muscle_group, :string, null: false
      add :equipment, :string, null: false
      timestamps(updated_at: false)
    end

    create unique_index(:exercises, [:slug])

    create table(:workouts) do
      add :user_id, references(:users, on_delete: :delete_all), null: false
      add :title, :string, null: false
      add :visibility, :string, null: false
      add :started_at, :utc_datetime_usec, null: false
      add :finished_at, :utc_datetime_usec
      timestamps()
    end

    create index(:workouts, [:user_id, :id])
    # Enforced by the database: one live workout per person.
    create unique_index(:workouts, [:user_id],
             where: "finished_at IS NULL",
             name: :workouts_one_live_per_user
           )

    create table(:workout_sets) do
      add :workout_id, references(:workouts, on_delete: :delete_all), null: false
      add :user_id, references(:users, on_delete: :delete_all), null: false
      add :exercise_id, references(:exercises, on_delete: :restrict), null: false
      add :client_id, :uuid
      add :weight_kg, :decimal, precision: 7, scale: 3, null: false
      add :reps, :integer, null: false
      add :rpe, :integer
      add :is_pr, :boolean, null: false, default: false
      timestamps(updated_at: false)
    end

    create index(:workout_sets, [:workout_id])
    create unique_index(:workout_sets, [:workout_id, :client_id])
    create index(:workout_sets, [:user_id, :exercise_id, :weight_kg])
  end
end
