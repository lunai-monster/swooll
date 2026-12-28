defmodule Swooll.Repo.Migrations.CreateFeed do
  use Ecto.Migration

  def change do
    create table(:posts) do
      add :user_id, references(:users, on_delete: :delete_all), null: false
      add :workout_id, references(:workouts, on_delete: :delete_all)
      add :body, :text
      add :visibility, :string, null: false
      timestamps()
    end

    create index(:posts, [:user_id, :id])
    create unique_index(:posts, [:workout_id])

    create table(:comments) do
      add :post_id, references(:posts, on_delete: :delete_all), null: false
      add :user_id, references(:users, on_delete: :delete_all), null: false
      add :body, :text, null: false
      timestamps(updated_at: false)
    end

    create index(:comments, [:post_id, :id])
    create index(:comments, [:user_id])

    create table(:respects) do
      add :post_id, references(:posts, on_delete: :delete_all), null: false
      add :user_id, references(:users, on_delete: :delete_all), null: false
      timestamps(updated_at: false)
    end

    create unique_index(:respects, [:post_id, :user_id])
    create index(:respects, [:user_id])

    # Losing its post turns media into an orphan, which a job later removes.
    alter table(:media) do
      add :post_id, references(:posts, on_delete: :nilify_all)
      add :position, :integer
    end

    create index(:media, [:post_id])
    create index(:media, [:updated_at], where: "post_id IS NULL", name: :media_unattached)
  end
end
