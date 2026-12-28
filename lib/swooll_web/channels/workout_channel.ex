defmodule SwoollWeb.WorkoutChannel do
  @moduledoc """
  Channel `workout:ID`: a live workout. The athlete logs sets and rests; the audience
  follows along and cheers.
  """

  use SwoollWeb, :channel
  alias Swooll.{Events, Training}
  alias SwoollWeb.Presence

  intercept ["presence_diff"]

  @cheers ~w(💪 🔥 👏 🚀 🐐)

  @impl true
  def join("workout:" <> id, _params, socket) do
    Viewer.localize(socket)
    Events.subscribe("workout:" <> id)

    case Training.fetch_workout(socket.assigns.current_user, id) do
      {:ok, workout} ->
        send(self(), :after_join)

        socket =
          socket
          |> Viewer.attach()
          |> assign(:workout_id, workout.id)
          |> assign(:owner?, workout.user_id == socket.assigns.current_user.id)

        {:ok, Serializer.render(%{workout: workout}), socket}

      error ->
        Viewer.join_error(error)
    end
  end

  @impl true
  def handle_in("set.add", params, %{assigns: %{owner?: true}} = socket) do
    socket.assigns.current_user
    |> Training.add_set(socket.assigns.workout_id, params)
    |> Viewer.reply(socket)
  end

  def handle_in("rest", %{"seconds" => seconds}, %{assigns: %{owner?: true}} = socket)
      when seconds in 1..3600 do
    Training.rest(socket.assigns.workout_id, seconds)
    {:reply, :ok, socket}
  end

  def handle_in(event, _params, %{assigns: %{owner?: false}} = socket)
      when event in ["set.add", "rest"] do
    Viewer.reply({:error, :forbidden}, socket)
  end

  def handle_in("cheer", %{"emoji" => emoji}, socket) when emoji in @cheers do
    with :ok <- Viewer.limit(socket, :cheer, 15, 10_000) do
      Training.cheer(socket.assigns.current_user, socket.assigns.workout_id, emoji)
    end
    |> Viewer.reply(socket)
  end

  def handle_in(_, _, socket), do: Viewer.reply({:error, :bad_request}, socket)

  # Only the count goes out: names would expose who is watching.
  @impl true
  def handle_out("presence_diff", _diff, socket), do: push_viewers(socket)

  @impl true
  def handle_info(:after_join, socket) do
    unless socket.assigns.owner? do
      {:ok, _} = Presence.track(socket, socket.assigns.current_user.id, %{})
    end

    push_viewers(socket)
  end

  def handle_info({:event, "relations.changed", _}, socket) do
    Viewer.revalidate(socket, &Training.fetch_workout(&1, socket.assigns.workout_id))
  end

  def handle_info({:event, "workout.cheer" = name, payload}, socket) do
    Viewer.forward_if(socket, not Viewer.hidden?(socket, payload.user.id), name, payload)
  end

  def handle_info({:event, name, payload}, socket), do: Viewer.forward(socket, name, payload)

  defp push_viewers(socket) do
    push(socket, "workout.viewers", %{count: socket |> Presence.list() |> map_size()})
    {:noreply, socket}
  end
end
