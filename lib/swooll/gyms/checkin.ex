defmodule Swooll.Gyms.Checkin do
  use Swooll.Schema

  # Location is sensitive: only followers see it by default.
  schema "checkins" do
    field :visibility, :string, default: "followers"
    field :expires_at, :utc_datetime_usec
    field :ended_at, :utc_datetime_usec
    belongs_to :user, Swooll.Accounts.User
    belongs_to :gym, Swooll.Gyms.Gym
    timestamps(updated_at: false)
  end

  def changeset(checkin, attrs) do
    checkin
    |> cast(attrs, [:visibility])
    |> validate_required([:visibility])
    |> validate_inclusion(:visibility, Swooll.Schema.visibilities())
    |> unique_constraint(:base,
      name: :checkins_one_active_per_user,
      message: "you already have an active check-in"
    )
  end
end
