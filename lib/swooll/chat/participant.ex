defmodule Swooll.Chat.Participant do
  use Swooll.Schema

  schema "participants" do
    field :last_read_message_id, Ecto.UUID
    belongs_to :user, Swooll.Accounts.User
    belongs_to :conversation, Swooll.Chat.Conversation
    timestamps(updated_at: false)
  end
end
