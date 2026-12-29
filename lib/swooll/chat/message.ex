defmodule Swooll.Chat.Message do
  use Swooll.Schema

  schema "messages" do
    field :body, :string
    field :client_id, Ecto.UUID
    belongs_to :user, Swooll.Accounts.User
    belongs_to :conversation, Swooll.Chat.Conversation
    has_many :media, Swooll.Media.Media, preload_order: [asc: :position]
    field :media_ids, {:array, Ecto.UUID}, virtual: true, default: []
    timestamps(updated_at: false)
  end

  def changeset(message, attrs) do
    message
    |> cast(attrs, [:body, :client_id, :media_ids])
    |> validate_length(:body, max: 4000)
    |> validate_length(:media_ids, max: 10)
    |> Swooll.Media.validate_unique_ids()
    |> require_content()
  end

  defp require_content(changeset) do
    if get_field(changeset, :media_ids) == [],
      do: validate_required(changeset, [:body]),
      else: changeset
  end
end
