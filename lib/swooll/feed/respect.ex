defmodule Swooll.Feed.Respect do
  use Swooll.Schema

  schema "respects" do
    belongs_to :user, Swooll.Accounts.User
    belongs_to :post, Swooll.Feed.Post
    timestamps(updated_at: false)
  end
end
