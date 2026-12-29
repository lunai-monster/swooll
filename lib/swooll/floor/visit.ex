defmodule Swooll.Floor.Visit do
  use Ecto.Schema

  @primary_key false
  @foreign_key_type Ecto.UUID
  schema "visits" do
    belongs_to :user, Swooll.Accounts.User, primary_key: true
    belongs_to :circle, Swooll.Floor.Circle, primary_key: true
    field :last_read_id, Ecto.UUID
  end
end
