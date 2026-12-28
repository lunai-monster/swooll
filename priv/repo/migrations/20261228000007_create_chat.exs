defmodule Swooll.Repo.Migrations.CreateChat do
  use Ecto.Migration

  def change do
    create table(:conversations) do
      add :kind, :string, null: false
      add :title, :string
      # Sorted pair of ids: prevents two direct conversations between the same people.
      add :direct_key, :string
      # Id of the last message (or of the conversation itself): sorts the inbox.
      add :activity_id, :uuid, null: false
      timestamps()
    end

    create unique_index(:conversations, [:direct_key])

    create table(:participants) do
      add :conversation_id, references(:conversations, on_delete: :delete_all), null: false
      add :user_id, references(:users, on_delete: :delete_all), null: false
      add :last_read_message_id, :uuid
      timestamps(updated_at: false)
    end

    create unique_index(:participants, [:conversation_id, :user_id])
    create index(:participants, [:user_id])

    create table(:messages) do
      add :conversation_id, references(:conversations, on_delete: :delete_all), null: false
      add :user_id, references(:users, on_delete: :delete_all), null: false
      add :client_id, :uuid
      add :body, :text, null: false
      timestamps(updated_at: false)
    end

    create index(:messages, [:conversation_id, :id])
    create unique_index(:messages, [:conversation_id, :user_id, :client_id])
  end
end
