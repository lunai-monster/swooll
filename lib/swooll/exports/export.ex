defmodule Swooll.Exports.Export do
  use Swooll.Schema

  schema "exports" do
    field :status, Ecto.Enum, values: [:processing, :ready, :failed], default: :processing
    field :expires_at, :utc_datetime_usec
    belongs_to :user, Swooll.Accounts.User
    timestamps()
  end
end
