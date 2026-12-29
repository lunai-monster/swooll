defmodule SwoollWeb.FloorChannel do
  use SwoollWeb, :channel
  alias Swooll.{Events, Floor}
  alias SwoollWeb.Presence

  intercept ["presence_diff", "typing", "cheer"]

  @cheers ~w(💪 🔥 👏 😂 🐐)
  @edge 20_000

  @impl true
  def join("floor", _params, socket) do
    Viewer.localize(socket)
    Events.subscribe("floor")
    user = socket.assigns.current_user
    Events.subscribe("author:" <> user.id)
    send(self(), :after_join)
    socket = Viewer.attach(socket)
    {:ok, Serializer.render(%{circles: Floor.list_floor(user)}), socket}
  end

  @impl true
  def handle_in("move", params, socket) do
    with :ok <- Viewer.limit(socket, :move, 30, 10_000),
         {:ok, place} <- place(socket, params) do
      {:ok, _} = Presence.update(socket, me(socket).id, &Map.merge(&1, place))
      {:reply, :ok, socket}
    else
      error -> Viewer.reply(error, socket)
    end
  end

  def handle_in("typing", %{"size" => size}, socket) when size in 0..1000 do
    if Viewer.limit(socket, :typing, 20, 10_000) == :ok,
      do: broadcast_from(socket, "typing", %{user_id: me(socket).id, size: size})

    {:noreply, socket}
  end

  def handle_in("cheer", %{"emoji" => emoji}, socket) when emoji in @cheers do
    with :ok <- Viewer.limit(socket, :floor_cheer, 15, 10_000) do
      broadcast(socket, "cheer", %{user_id: me(socket).id, emoji: emoji})
    end
    |> Viewer.reply(socket)
  end

  def handle_in(_, _, socket), do: Viewer.reply({:error, :bad_request}, socket)

  @impl true
  def handle_out("presence_diff", %{joins: joins, leaves: leaves}, socket) do
    push(socket, "presence_diff", %{joins: seen(socket, joins), leaves: seen(socket, leaves)})
    {:noreply, socket}
  end

  def handle_out(event, %{user_id: id} = payload, socket) do
    unless Viewer.hidden?(socket, id), do: push(socket, event, payload)
    {:noreply, socket}
  end

  @impl true
  def handle_info(:after_join, socket) do
    user = me(socket)

    meta = %{
      user: Serializer.render(user),
      circle_id: nil,
      x: 0,
      y: 0,
      training: Floor.training?(user)
    }

    {:ok, _} = Presence.track(socket, user.id, meta)
    push_everyone(socket)
  end

  def handle_info({:event, "relations.changed", _}, socket) do
    socket = Viewer.refresh(socket)
    push(socket, "floor.reset", Serializer.render(%{circles: Floor.list_floor(me(socket))}))
    push_everyone(socket)
  end

  def handle_info({:event, "circle.created" = name, %{circle: circle}}, socket) do
    circle = Floor.veil(circle, socket.assigns.relations.hidden)
    visible? = not Viewer.hidden?(socket, circle.user_id)
    Viewer.forward_if(socket, visible?, name, %{circle: circle})
  end

  def handle_info({:event, "circle.spoke" = name, payload}, socket),
    do: Viewer.forward_if(socket, not Viewer.hidden?(socket, payload.user_id), name, payload)

  def handle_info({:event, name, payload}, socket)
      when name in ["circle.removed", "circle.pinned", "remark.deleted"],
      do: Viewer.forward(socket, name, payload)

  def handle_info({:event, "workout." <> what, _}, socket)
      when what in ["started", "finished", "deleted"] do
    training = Floor.training?(me(socket))
    Presence.update(socket, me(socket).id, &Map.put(&1, :training, training))
    {:noreply, socket}
  end

  def handle_info({:event, _, _}, socket), do: {:noreply, socket}

  defp me(socket), do: socket.assigns.current_user

  defp place(socket, %{"circle_id" => id}) when is_binary(id) do
    with {:ok, circle} <- Floor.fetch_circle(me(socket), id),
         do: {:ok, %{circle_id: circle.id, x: circle.x, y: circle.y}}
  end

  defp place(_, %{"x" => x, "y" => y}) when is_number(x) and is_number(y),
    do: {:ok, %{circle_id: nil, x: clamp(x), y: clamp(y)}}

  defp place(_, _), do: {:error, :bad_request}

  defp clamp(value), do: value |> max(-@edge) |> min(@edge) |> round()

  defp seen(socket, people), do: Map.reject(people, fn {id, _} -> Viewer.hidden?(socket, id) end)

  defp push_everyone(socket) do
    push(socket, "presence_state", seen(socket, Presence.list(socket)))
    {:noreply, socket}
  end
end
