defmodule Swooll.Training.WorkoutSet do
  use Swooll.Schema

  schema "workout_sets" do
    field :user_id, Ecto.UUID
    field :client_id, Ecto.UUID
    # Always stored in kg, with three decimals so that lb values come back exact.
    field :weight_kg, :decimal
    field :weight_lb, :decimal, virtual: true
    field :reps, :integer
    field :rpe, :integer
    field :is_pr, :boolean, default: false
    belongs_to :workout, Swooll.Training.Workout
    belongs_to :exercise, Swooll.Training.Exercise
    timestamps(updated_at: false)
  end

  def changeset(set, attrs) do
    set
    |> cast(attrs, [:exercise_id, :client_id, :weight_kg, :weight_lb, :reps, :rpe])
    |> convert_pounds()
    |> validate_required([:exercise_id, :weight_kg, :reps])
    |> validate_number(:weight_kg, greater_than_or_equal_to: 0, less_than: 2000)
    |> validate_number(:reps, greater_than: 0, less_than_or_equal_to: 1000)
    |> validate_number(:rpe, greater_than_or_equal_to: 1, less_than_or_equal_to: 10)
    |> foreign_key_constraint(:exercise_id)
    |> round_weight()
  end

  # Only after checking the range: rounding 1e1000000000 would exhaust memory.
  defp round_weight(%{valid?: true} = changeset),
    do: update_change(changeset, :weight_kg, &Decimal.round(&1, 3))

  defp round_weight(changeset), do: changeset

  defp convert_pounds(changeset) do
    case {get_change(changeset, :weight_lb), get_change(changeset, :weight_kg)} do
      {nil, _} -> changeset
      {lb, nil} -> put_change(changeset, :weight_kg, Swooll.Units.lb_to_kg(lb))
      {_, _} -> add_error(changeset, :weight_lb, "ambiguous", validation: :ambiguous_weight)
    end
  end
end
