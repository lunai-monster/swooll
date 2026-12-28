defmodule SwoollWeb.MeChannel do
  @moduledoc """
  Channel `me`: whatever matters to the person on any screen. Delivers the live feed of
  people they follow, notifications and the inbox.
  """

  use SwoollWeb, :channel
  alias Swooll.{Events, Notifications, Training}

  @impl true
  def join("me", _params, socket) do
    Viewer.localize(socket)
    user = socket.assigns.current_user
    Events.subscribe("user:" <> user.id)
    socket = socket |> Viewer.attach() |> assign(:authors, MapSet.new()) |> sync_authors()

    snapshot = %{
      user: Serializer.account(user),
      unread_notifications: Notifications.unread_count(user.id),
      live_workouts: Training.list_live(user)
    }

    {:ok, Serializer.render(snapshot), socket}
  end

  @impl true
  def handle_info({:event, "relations.changed", _}, socket) do
    {:noreply, socket |> Viewer.refresh() |> sync_authors()}
  end

  def handle_info({:event, "notification.created" = name, payload}, socket) do
    visible? = not Viewer.hidden?(socket, payload.notification.actor_id)
    Viewer.forward_if(socket, visible?, name, payload)
  end

  def handle_info({:event, name, %{post: post} = payload}, socket) do
    Viewer.forward_if(socket, Viewer.sees?(socket, post), name, payload)
  end

  def handle_info({:event, name, %{workout: workout} = payload}, socket) do
    Viewer.forward_if(socket, Viewer.sees?(socket, workout), name, payload)
  end

  def handle_info({:event, name, %{checkin: checkin} = payload}, socket) do
    Viewer.forward_if(socket, Viewer.sees?(socket, checkin), name, payload)
  end

  def handle_info({:event, name, payload}, socket), do: Viewer.forward(socket, name, payload)

  # Subscribes to newly followed authors and drops the ones no longer followed.
  defp sync_authors(socket) do
    current = socket.assigns.authors
    wanted = MapSet.put(socket.assigns.relations.following, socket.assigns.current_user.id)

    for id <- MapSet.difference(wanted, current), do: Events.subscribe("author:" <> id)
    for id <- MapSet.difference(current, wanted), do: Events.unsubscribe("author:" <> id)

    assign(socket, :authors, wanted)
  end
end
