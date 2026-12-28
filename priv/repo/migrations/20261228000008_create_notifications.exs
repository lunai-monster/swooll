defmodule Swooll.Repo.Migrations.CreateNotifications do
  use Ecto.Migration

  def change do
    create table(:notifications) do
      add :user_id, references(:users, on_delete: :delete_all), null: false
      add :actor_id, references(:users, on_delete: :delete_all), null: false
      add :kind, :string, null: false
      add :post_id, references(:posts, on_delete: :delete_all)
      add :comment_id, references(:comments, on_delete: :delete_all)
      add :read_at, :utc_datetime_usec
      timestamps(updated_at: false)
    end

    create index(:notifications, [:user_id, :id])
    # Following and unfollowing in a loop must not become spam.
    create unique_index(:notifications, [:user_id, :actor_id, :kind, :post_id],
             where: "kind IN ('follow', 'respect')",
             nulls_distinct: false,
             name: :notifications_dedupe
           )
  end
end
