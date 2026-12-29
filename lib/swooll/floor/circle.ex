defmodule Swooll.Floor.Circle do
  use Swooll.Schema

  schema "circles" do
    field :title, :string
    field :x, :integer
    field :y, :integer
    field :activity_id, Ecto.UUID
    field :remarks_count, :integer, default: 0
    field :heat, :integer, virtual: true, default: 0
    field :last_read_id, Ecto.UUID, virtual: true
    belongs_to :user, Swooll.Accounts.User
    belongs_to :parent, __MODULE__
    belongs_to :origin, Swooll.Floor.Remark
    timestamps(updated_at: false)
  end

  def changeset(circle, attrs) do
    circle
    |> cast(attrs, [:title])
    |> update_change(:title, &(&1 && String.trim(&1)))
    |> validate_required([:title])
    |> validate_length(:title, min: 3, max: 80)
  end
end
