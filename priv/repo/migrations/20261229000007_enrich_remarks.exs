defmodule Swooll.Repo.Migrations.EnrichRemarks do
  use Ecto.Migration

  def change do
    alter table(:remarks) do
      modify :body, :text, null: true, from: {:text, null: false}
      add :reply_to_id, references(:remarks, on_delete: :nilify_all)
      add :edited_at, :utc_datetime_usec
    end

    create index(:remarks, [:reply_to_id])

    create table(:reactions, primary_key: false) do
      add :remark_id, references(:remarks, on_delete: :delete_all), primary_key: true
      add :user_id, references(:users, on_delete: :delete_all), primary_key: true
      add :emoji, :string, size: 16, primary_key: true
      add :created_at, :utc_datetime_usec, null: false
    end

    create index(:reactions, [:user_id])

    create table(:visits, primary_key: false) do
      add :user_id, references(:users, on_delete: :delete_all), primary_key: true
      add :circle_id, references(:circles, on_delete: :delete_all), primary_key: true
      add :last_read_id, :uuid, null: false
    end

    create index(:visits, [:circle_id])

    alter table(:media) do
      add :remark_id, references(:remarks, on_delete: :nilify_all)
    end

    create index(:media, [:remark_id])

    drop constraint(:media, :media_single_owner, check: "post_id IS NULL OR message_id IS NULL")

    create constraint(:media, :media_single_owner,
             check: "num_nonnulls(post_id, message_id, remark_id) <= 1"
           )

    drop index(:media, [:updated_at],
           where: "post_id IS NULL AND message_id IS NULL",
           name: :media_unattached
         )

    create index(:media, [:updated_at],
             where: "post_id IS NULL AND message_id IS NULL AND remark_id IS NULL",
             name: :media_unattached
           )
  end
end
