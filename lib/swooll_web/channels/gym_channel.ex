defmodule SwoollWeb.GymChannel do
  @moduledoc "Channel `gym:ID`: live occupancy, plus arrivals and departures of people you may see."

  use SwoollWeb, :channel
  alias Swooll.{Events, Gyms}

  @impl true
  def join("gym:" <> id, _params, socket) do
    Viewer.localize(socket)
    Events.subscribe("gym:" <> id)

    case Gyms.fetch_gym(id) do
      {:ok, gym} ->
        checkins = Gyms.list_active(socket.assigns.current_user, gym.id)
        {:ok, Serializer.render(%{gym: gym, checkins: checkins}), Viewer.attach(socket)}

      error ->
        Viewer.join_error(error)
    end
  end

  @impl true
  def handle_in(_, _, socket), do: Viewer.reply({:error, :bad_request}, socket)

  @impl true
  def handle_info({:event, "relations.changed", _}, socket),
    do: {:noreply, Viewer.refresh(socket)}

  def handle_info({:event, name, %{checkin: checkin, active_count: count}}, socket) do
    push(socket, "gym.occupancy", %{active_count: count})

    payload = if name == "checkin.ended", do: %{id: checkin.id}, else: %{checkin: checkin}
    Viewer.forward_if(socket, Viewer.sees?(socket, checkin), name, payload)
  end
end
