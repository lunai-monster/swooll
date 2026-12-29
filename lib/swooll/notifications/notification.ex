defmodule Swooll.Notifications.Notification do
  use Swooll.Schema

  schema "notifications" do
    field :kind, :string
    field :read_at, :utc_datetime_usec
    field :post_id, Ecto.UUID
    field :comment_id, Ecto.UUID
    field :circle_id, Ecto.UUID
    field :remark_id, Ecto.UUID
    belongs_to :user, Swooll.Accounts.User
    belongs_to :actor, Swooll.Accounts.User
    timestamps(updated_at: false)
  end
end
