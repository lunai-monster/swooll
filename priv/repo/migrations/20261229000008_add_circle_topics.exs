defmodule Swooll.Repo.Migrations.AddCircleTopics do
  use Ecto.Migration

  def change do
    alter table(:circles) do
      add :topic, :string, size: 20, null: false, default: "chat"
      add :pinned_at, :utc_datetime_usec
    end

    create index(:circles, [:topic, :activity_id])
    create index(:circles, [:pinned_at], where: "pinned_at IS NOT NULL")
  end
end
