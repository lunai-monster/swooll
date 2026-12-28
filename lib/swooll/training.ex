defmodule Swooll.Training do
  @moduledoc """
  Live workouts. A workout starts open, receives sets in real time and is then finished.
  A set heavier than anything lifted before on that exercise is marked as a personal
  record (PR) and announced to followers.
  """

  import Ecto.Query
  import Swooll.Search, only: [matches_any_value: 2]
  alias Swooll.{Events, Page, Repo, Search, Social}
  alias Swooll.Training.{Exercise, Workout, WorkoutSet}

  @stale_hours 4
  @preloads [:user, sets: :exercise]

  def list_exercises(params) do
    # Search every language: people using the app in Portuguese also type "deadlift".
    query = from e in Exercise, where: matches_any_value(e.names, ^Search.contains(params["q"]))

    query =
      case params["muscle_group"] do
        group when is_binary(group) -> where(query, muscle_group: ^group)
        _ -> query
      end

    Repo.all(query)
  end

  def start_workout(user, attrs) do
    workout = %Workout{user_id: user.id, started_at: DateTime.utc_now()}

    with {:ok, workout} <- workout |> Workout.changeset(attrs) |> Repo.insert() do
      workout = Repo.preload(workout, @preloads)
      Events.broadcast("author:" <> user.id, "workout.started", %{workout: workout})
      {:ok, workout}
    end
  end

  def fetch_workout(viewer, id) do
    Workout |> Social.visible(viewer) |> preload(^@preloads) |> Repo.fetch(id)
  end

  def list_workouts(viewer, user, params) do
    from(w in Workout, where: w.user_id == ^user.id)
    |> Social.visible(viewer)
    |> preload(^@preloads)
    |> Page.paginate(params)
  end

  @doc "Who is training right now: the viewer and the people they follow."
  def list_live(viewer) do
    from(w in Workout,
      where: is_nil(w.finished_at),
      where: w.user_id == ^viewer.id or w.user_id in subquery(Social.following_ids(viewer.id)),
      order_by: [desc: w.id],
      limit: 50
    )
    |> Social.visible(viewer)
    |> preload(^@preloads)
    |> Repo.all()
  end

  def add_set(user, workout_id, attrs) do
    result =
      Repo.transact(fn ->
        # The lock serializes the workout's sets, so a PR is never judged in a race.
        with {:ok, workout} <- lock_live_workout(user, workout_id),
             changeset =
               WorkoutSet.changeset(%WorkoutSet{user_id: user.id, workout_id: workout.id}, attrs),
             {:new, changeset} <- check_replay(changeset, workout),
             {:ok, set} <- changeset |> mark_pr(user) |> Repo.insert() do
          {:ok, {:new, workout, Repo.preload(set, :exercise)}}
        else
          {:replay, set} -> {:ok, {:replay, set}}
          error -> error
        end
      end)

    case result do
      {:ok, {:new, workout, set}} ->
        Events.broadcast("workout:" <> workout.id, "set.added", %{set: set})

        if set.is_pr do
          workout = Repo.preload(workout, @preloads)
          Events.broadcast("author:" <> user.id, "workout.pr", %{workout: workout, set: set})
        end

        {:ok, set}

      {:ok, {:replay, set}} ->
        {:ok, set}

      error ->
        error
    end
  end

  def delete_set(user, workout_id, set_id) do
    with {:ok, workout} <- fetch_own_workout(user, workout_id),
         {:ok, set} <-
           Repo.fetch(from(s in WorkoutSet, where: s.workout_id == ^workout.id), set_id) do
      Repo.delete_all(from s in WorkoutSet, where: s.id == ^set.id)
      Events.broadcast("workout:" <> workout.id, "set.deleted", %{id: set.id})
      :ok
    end
  end

  def finish_workout(user, id) do
    with {:ok, workout} <- fetch_own_workout(user, id) do
      case close(from w in Workout, where: w.id == ^workout.id) do
        [finished] -> {:ok, finished}
        [] -> {:error, :workout_finished}
      end
    end
  end

  def delete_workout(user, id) do
    with {:ok, workout} <- fetch_own_workout(user, id) do
      Repo.delete_all(from w in Workout, where: w.id == ^workout.id)
      Events.broadcast("workout:" <> workout.id, "workout.deleted", %{id: workout.id})
      Events.broadcast("author:" <> user.id, "workout.deleted", %{id: workout.id})
      :ok
    end
  end

  @doc "Finishes workouts with no new sets for over #{@stale_hours} hours."
  def finish_stale_workouts do
    limit = DateTime.add(DateTime.utc_now(), -@stale_hours, :hour)
    recent = from s in WorkoutSet, where: s.created_at > ^limit, select: s.workout_id

    close(from w in Workout, where: w.started_at < ^limit and w.id not in subquery(recent))
  end

  @doc "Heaviest set per exercise; ties go to more reps."
  def personal_records(viewer, user) do
    visible_workouts = Workout |> Social.visible(viewer) |> select([w], w.id)

    Repo.all(
      from s in WorkoutSet,
        where: s.user_id == ^user.id and s.workout_id in subquery(visible_workouts),
        distinct: s.exercise_id,
        order_by: [asc: s.exercise_id, desc: s.weight_kg, desc: s.reps, asc: s.id],
        preload: :exercise
    )
  end

  @doc "Ephemeral events from the audience and the timer: they never touch the database."
  def cheer(user, workout_id, emoji) do
    Events.broadcast("workout:" <> workout_id, "workout.cheer", %{user: user, emoji: emoji})
  end

  def rest(workout_id, seconds) do
    ends_at = DateTime.add(DateTime.utc_now(), seconds, :second)

    Events.broadcast("workout:" <> workout_id, "workout.rest", %{
      seconds: seconds,
      ends_at: ends_at
    })
  end

  defp close(query) do
    now = DateTime.utc_now()

    {_, ids} =
      Repo.update_all(from(w in query, where: is_nil(w.finished_at), select: w.id),
        set: [finished_at: now, updated_at: now]
      )

    workouts = Repo.all(from w in Workout, where: w.id in ^ids, preload: ^@preloads)

    for workout <- workouts do
      Events.broadcast("workout:" <> workout.id, "workout.finished", %{workout: workout})
      Events.broadcast("author:" <> workout.user_id, "workout.finished", %{workout: workout})
      workout
    end
  end

  defp fetch_own_workout(user, id) do
    Repo.fetch(from(w in Workout, where: w.user_id == ^user.id), id)
  end

  defp lock_live_workout(user, id) do
    query = from w in Workout, where: w.user_id == ^user.id, lock: "FOR UPDATE"

    with {:ok, workout} <- Repo.fetch(query, id) do
      if workout.finished_at, do: {:error, :workout_finished}, else: {:ok, workout}
    end
  end

  # Retrying with the same client_id returns the original set instead of a copy.
  defp check_replay(changeset, workout) do
    client_id = Ecto.Changeset.get_change(changeset, :client_id)

    set =
      client_id &&
        Repo.one(
          from s in WorkoutSet,
            where: s.workout_id == ^workout.id and s.client_id == ^client_id,
            preload: :exercise
        )

    if set, do: {:replay, set}, else: {:new, changeset}
  end

  defp mark_pr(%{valid?: false} = changeset, _user), do: changeset

  defp mark_pr(changeset, user) do
    exercise_id = Ecto.Changeset.get_field(changeset, :exercise_id)
    weight = Ecto.Changeset.get_field(changeset, :weight_kg)

    best =
      Repo.one(
        from s in WorkoutSet,
          where: s.user_id == ^user.id and s.exercise_id == ^exercise_id,
          select: max(s.weight_kg)
      )

    # The first set of an exercise is just the baseline, not a record.
    Ecto.Changeset.put_change(changeset, :is_pr, best != nil and Decimal.gt?(weight, best))
  end
end
