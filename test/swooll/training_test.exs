defmodule Swooll.TrainingTest do
  use Swooll.DataCase
  import Swooll.Fixtures
  alias Swooll.Training

  setup do
    %{ana: user("ana"), supino: exercise()}
  end

  test "the first set is the baseline; beating the weight is a PR", %{ana: ana, supino: supino} do
    workout = workout(ana)
    refute set(ana, workout, supino, 80).is_pr
    refute set(ana, workout, supino, 80).is_pr
    assert set(ana, workout, supino, 82.5).is_pr
  end

  test "resending the same set doesn't duplicate it", %{ana: ana, supino: supino} do
    workout = workout(ana)
    client_id = Ecto.UUID.generate()
    first = set(ana, workout, supino, 80, %{"client_id" => client_id})
    assert set(ana, workout, supino, 80, %{"client_id" => client_id}).id == first.id
    {:ok, workout} = Training.fetch_workout(ana, workout.id)
    assert length(workout.sets) == 1
  end

  test "a person has a single live workout", %{ana: ana} do
    workout(ana)
    assert {:error, changeset} = Training.start_workout(ana, %{"title" => "B"})
    assert %{base: [_]} = errors_on(changeset)
  end

  test "a finished workout takes no more sets", %{ana: ana, supino: supino} do
    workout = workout(ana)
    {:ok, _} = Training.finish_workout(ana, workout.id)
    attrs = %{"exercise_id" => supino.id, "weight_kg" => 1, "reps" => 1}
    assert {:error, :workout_finished} = Training.add_set(ana, workout.id, attrs)
    assert {:error, :workout_finished} = Training.finish_workout(ana, workout.id)
  end

  test "records return the heaviest set and honor visibility", %{ana: ana, supino: supino} do
    workout = workout(ana, %{"visibility" => "private"})
    set(ana, workout, supino, 80)
    set(ana, workout, supino, 100)
    assert [record] = Training.personal_records(ana, ana)
    assert Decimal.equal?(record.weight_kg, 100)
    assert [] = Training.personal_records(user("bia"), ana)
  end

  test "a forgotten workout is finished; an active one goes on", %{ana: ana, supino: supino} do
    old = DateTime.add(DateTime.utc_now(), -5, :hour)
    bia = user("bia")
    forgotten = workout(ana)
    active = workout(bia)
    Repo.update_all(Training.Workout, set: [started_at: old])
    set(bia, active, supino, 50)

    assert [%{id: id}] = Training.finish_stale_workouts()
    assert id == forgotten.id
  end
end
