defmodule SwoollWeb.CircleChannel do
  use SwoollWeb, :channel
  alias Swooll.{Events, Floor}

  @impl true
  def join("circle:" <> id, _params, socket) do
    Viewer.localize(socket)
    Events.subscribe("circle:" <> id)

    case Floor.fetch_circle(socket.assigns.current_user, id) do
      {:ok, circle} ->
        socket = socket |> Viewer.attach() |> assign(:circle_id, circle.id)
        {:ok, Serializer.render(%{circle: circle}), socket}

      error ->
        Viewer.join_error(error)
    end
  end

  @impl true
  def handle_in(_, _, socket), do: Viewer.reply({:error, :bad_request}, socket)

  @impl true
  def handle_info({:event, "relations.changed", _}, socket),
    do: Viewer.revalidate(socket, &Floor.fetch_circle(&1, socket.assigns.circle_id))

  def handle_info({:event, "remark.created" = name, payload}, socket) do
    remark = Floor.veil(payload.remark, socket.assigns.relations.hidden)
    Viewer.forward_if(socket, not Viewer.hidden?(socket, remark.user_id), name, %{remark: remark})
  end

  def handle_info({:event, name, %{user_id: user_id} = payload}, socket),
    do: Viewer.forward_if(socket, not Viewer.hidden?(socket, user_id), name, payload)

  def handle_info({:event, name, payload}, socket), do: Viewer.forward(socket, name, payload)
end
