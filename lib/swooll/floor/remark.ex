defmodule Swooll.Floor.Remark do
  use Swooll.Schema

  @longest 2000

  schema "remarks" do
    field :body, :string
    field :client_id, Ecto.UUID
    field :edited_at, :utc_datetime_usec
    field :media_ids, {:array, Ecto.UUID}, virtual: true, default: []
    field :reactions, {:array, :map}, virtual: true, default: []
    belongs_to :user, Swooll.Accounts.User
    belongs_to :circle, Swooll.Floor.Circle
    belongs_to :reply_to, __MODULE__
    has_many :media, Swooll.Media.Media, preload_order: [asc: :position]
    timestamps(updated_at: false)
  end

  def changeset(remark, attrs) do
    remark
    |> cast(attrs, [:body, :client_id, :media_ids])
    |> validate_length(:body, max: @longest)
    |> validate_length(:media_ids, max: 10)
    |> Swooll.Media.validate_unique_ids()
    |> require_content()
  end

  def edit_changeset(remark, attrs) do
    changeset = remark |> cast(attrs, [:body]) |> validate_length(:body, max: @longest)
    if remark.media == [], do: validate_required(changeset, [:body]), else: changeset
  end

  defp require_content(changeset) do
    if get_field(changeset, :media_ids) == [],
      do: validate_required(changeset, [:body]),
      else: changeset
  end
end
