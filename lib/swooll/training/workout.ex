defmodule Swooll.Training.Workout do
  use Swooll.Schema

  schema "workouts" do
    field :title, :string
    field :visibility, :string, default: "followers"
    field :started_at, :utc_datetime_usec
    field :finished_at, :utc_datetime_usec
    belongs_to :user, Swooll.Accounts.User
    has_many :sets, Swooll.Training.WorkoutSet, preload_order: [asc: :id]
    timestamps()
  end

  def changeset(workout, attrs) do
    workout
    |> cast(attrs, [:title, :visibility])
    |> validate_required([:title, :visibility])
    |> validate_length(:title, max: 80)
    |> validate_inclusion(:visibility, Swooll.Schema.visibilities())
    |> unique_constraint(:base,
      name: :workouts_one_live_per_user,
      message: "you already have a live workout"
    )
  end
end
