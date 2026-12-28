defmodule Swooll.Chat.Message do
  use Swooll.Schema

  schema "messages" do
    field :body, :string
    field :client_id, Ecto.UUID
    belongs_to :user, Swooll.Accounts.User
    belongs_to :conversation, Swooll.Chat.Conversation
    timestamps(updated_at: false)
  end

  def changeset(message, attrs) do
    message
    |> cast(attrs, [:body, :client_id])
    |> validate_required([:body])
    |> validate_length(:body, max: 4000)
  end
end
