defmodule Swooll.Floor.Remark do
  use Swooll.Schema

  schema "remarks" do
    field :body, :string
    field :client_id, Ecto.UUID
    belongs_to :user, Swooll.Accounts.User
    belongs_to :circle, Swooll.Floor.Circle
    timestamps(updated_at: false)
  end

  def changeset(remark, attrs) do
    remark
    |> cast(attrs, [:body, :client_id])
    |> validate_required([:body])
    |> validate_length(:body, max: 1000)
  end
end
