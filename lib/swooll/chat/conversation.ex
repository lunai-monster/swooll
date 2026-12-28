defmodule Swooll.Chat.Conversation do
  use Swooll.Schema

  schema "conversations" do
    field :kind, :string
    field :title, :string
    field :direct_key, :string
    field :activity_id, Ecto.UUID
    field :unread_count, :integer, virtual: true, default: 0
    field :last_message, :any, virtual: true
    has_many :participants, Swooll.Chat.Participant, preload_order: [asc: :id]
    timestamps()
  end

  def group_changeset(conversation, attrs) do
    conversation
    |> cast(attrs, [:title])
    |> validate_required([:title])
    |> validate_length(:title, max: 80)
  end
end
