defmodule Swooll.Floor.Remark do
  use Swooll.Schema

  @longest 2000
  @longest_choice 80

  schema "remarks" do
    field :body, :string
    field :client_id, Ecto.UUID
    field :edited_at, :utc_datetime_usec
    field :choices, {:array, :string}, default: []
    field :votes, :map, virtual: true, default: %{counts: %{}, mine: nil}
    field :media_ids, {:array, Ecto.UUID}, virtual: true, default: []
    field :reactions, {:array, :map}, virtual: true, default: []
    belongs_to :user, Swooll.Accounts.User
    belongs_to :circle, Swooll.Floor.Circle
    belongs_to :reply_to, __MODULE__
    belongs_to :workout, Swooll.Training.Workout
    has_many :media, Swooll.Media.Media, preload_order: [asc: :position]
    timestamps(updated_at: false)
  end

  def changeset(remark, attrs) do
    remark
    |> cast(attrs, [:body, :client_id, :media_ids, :choices, :workout_id])
    |> update_change(:choices, fn choices -> Enum.map(choices, &String.trim(&1 || "")) end)
    |> validate_choices()
    |> validate_length(:body, max: @longest)
    |> validate_length(:media_ids, max: 10)
    |> Swooll.Media.validate_unique_ids()
    |> require_content()
  end

  def counts(%{choices: choices, votes: votes}) do
    choices |> Enum.with_index() |> Enum.map(fn {_, index} -> Map.get(votes.counts, index, 0) end)
  end

  def edit_changeset(remark, attrs) do
    changeset = remark |> cast(attrs, [:body]) |> validate_length(:body, max: @longest)

    if remark.media == [] and is_nil(remark.workout_id),
      do: validate_required(changeset, [:body]),
      else: changeset
  end

  defp validate_choices(changeset) do
    validate_change(changeset, :choices, fn :choices, choices ->
      fits? = Enum.all?(choices, &(String.length(&1) in 1..@longest_choice))
      distinct? = Enum.uniq(choices) == choices

      if choices == [] or (length(choices) in 2..6 and fits? and distinct?),
        do: [],
        else: [choices: "is invalid"]
    end)
  end

  defp require_content(changeset) do
    poll? = get_field(changeset, :choices) != []
    bare? = get_field(changeset, :media_ids) == [] and is_nil(get_field(changeset, :workout_id))
    if poll? or bare?, do: validate_required(changeset, [:body]), else: changeset
  end
end
