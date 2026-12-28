defmodule Swooll.Social.Block do
  use Swooll.Schema

  schema "blocks" do
    belongs_to :blocker, Swooll.Accounts.User
    belongs_to :blocked, Swooll.Accounts.User
    timestamps(updated_at: false)
  end
end
