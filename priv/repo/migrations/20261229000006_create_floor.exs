defmodule Swooll.Repo.Migrations.CreateFloor do
  use Ecto.Migration

  def change do
    create table(:circles) do
      add :user_id, references(:users, on_delete: :nilify_all)
      add :parent_id, references(:circles, on_delete: :nilify_all)
      add :title, :string, size: 80, null: false
      add :x, :integer, null: false
      add :y, :integer, null: false
      add :activity_id, :uuid, null: false
      add :remarks_count, :integer, null: false, default: 0
      timestamps(updated_at: false)
    end

    create index(:circles, [:activity_id])
    create index(:circles, [:user_id])
    create index(:circles, [:parent_id])

    create table(:remarks) do
      add :circle_id, references(:circles, on_delete: :delete_all), null: false
      add :user_id, references(:users, on_delete: :delete_all), null: false
      add :client_id, :uuid
      add :body, :text, null: false
      timestamps(updated_at: false)
    end

    create index(:remarks, [:circle_id, :id])
    create index(:remarks, [:user_id])
    create unique_index(:remarks, [:circle_id, :user_id, :client_id])

    alter table(:circles) do
      add :origin_id, references(:remarks, on_delete: :nilify_all)
    end

    create index(:circles, [:origin_id])
  end
end
