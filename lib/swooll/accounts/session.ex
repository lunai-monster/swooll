defmodule Swooll.Accounts.Session do
  use Swooll.Schema

  schema "sessions" do
    field :token_hash, :binary, redact: true
    field :expires_at, :utc_datetime_usec
    belongs_to :user, Swooll.Accounts.User
    timestamps(updated_at: false)
  end
end
