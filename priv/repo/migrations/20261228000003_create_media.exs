defmodule Swooll.Repo.Migrations.CreateMedia do
  use Ecto.Migration

  def change do
    create table(:media) do
      add :user_id, references(:users, on_delete: :delete_all), null: false
      add :kind, :string, null: false
      add :status, :string, null: false
      add :content_type, :string, null: false
      add :byte_size, :bigint, null: false
      add :alt, :string, size: 500
      add :width, :integer
      add :height, :integer
      add :duration_ms, :integer
      add :failure, :string
      timestamps()
    end

    create index(:media, [:user_id])

    alter table(:users) do
      modify :avatar_media_id, references(:media, on_delete: :nilify_all), from: :uuid
    end

    create index(:users, [:avatar_media_id])
  end
end
