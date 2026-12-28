defmodule SwoollWeb.WorkoutController do
  use SwoollWeb, :controller
  alias Swooll.Training

  def exercises(conn, params) do
    # Sort by name in the requester's language.
    exercises = params |> Training.list_exercises() |> Serializer.render()
    ok(conn, Enum.sort_by(exercises, &Swooll.Locale.sort_key(&1.name)))
  end

  def live(conn, _params), do: ok(conn, Training.list_live(me(conn)))

  def show(conn, %{"id" => id}) do
    with {:ok, workout} <- Training.fetch_workout(me(conn), id), do: ok(conn, workout)
  end

  def create(conn, params) do
    with {:ok, workout} <- Training.start_workout(me(conn), params), do: created(conn, workout)
  end

  def finish(conn, %{"id" => id}) do
    with {:ok, workout} <- Training.finish_workout(me(conn), id), do: ok(conn, workout)
  end

  def delete(conn, %{"id" => id}) do
    with :ok <- Training.delete_workout(me(conn), id), do: no_content(conn)
  end

  def add_set(conn, %{"id" => id} = params) do
    with {:ok, set} <- Training.add_set(me(conn), id, params), do: created(conn, set)
  end

  def delete_set(conn, %{"id" => id, "set_id" => set_id}) do
    with :ok <- Training.delete_set(me(conn), id, set_id), do: no_content(conn)
  end
end
