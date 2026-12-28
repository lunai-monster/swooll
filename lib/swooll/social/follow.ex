defmodule Swooll.Social.Follow do
  use Swooll.Schema

  schema "follows" do
    belongs_to :follower, Swooll.Accounts.User
    belongs_to :followed, Swooll.Accounts.User
    timestamps(updated_at: false)
  end
end
