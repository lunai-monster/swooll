defmodule Swooll.Floor.Vote do
  use Ecto.Schema

  @primary_key false
  @foreign_key_type Ecto.UUID
  schema "votes" do
    belongs_to :remark, Swooll.Floor.Remark, primary_key: true
    belongs_to :user, Swooll.Accounts.User, primary_key: true
    field :choice, :integer
    field :created_at, :utc_datetime_usec
  end
end
