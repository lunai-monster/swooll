defmodule Swooll.Repo.Migrations.AddMessageMedia do
  use Ecto.Migration

  def change do
    alter table(:media) do
      add :message_id, references(:messages, on_delete: :nilify_all)
    end

    create index(:media, [:message_id])

    create constraint(:media, :media_single_owner, check: "post_id IS NULL OR message_id IS NULL")

    drop index(:media, [:updated_at], where: "post_id IS NULL", name: :media_unattached)

    create index(:media, [:updated_at],
             where: "post_id IS NULL AND message_id IS NULL",
             name: :media_unattached
           )

    alter table(:messages) do
      modify :body, :text, null: true, from: {:text, null: false}
    end
  end
end
