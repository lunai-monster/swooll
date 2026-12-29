defmodule SwoollWeb.PostChannel do
  use SwoollWeb, :channel
  alias Swooll.{Events, Feed}

  intercept ["typing"]

  @impl true
  def join("post:" <> id, _params, socket) do
    Viewer.localize(socket)
    Events.subscribe("post:" <> id)

    case Feed.fetch_post(socket.assigns.current_user, id) do
      {:ok, post} ->
        {:ok, Serializer.render(%{post: post}),
         socket |> Viewer.attach() |> assign(:post_id, post.id)}

      error ->
        Viewer.join_error(error)
    end
  end

  @impl true
  def handle_in("typing", _params, socket) do
    if Viewer.limit(socket, :typing, 10, 10_000) == :ok do
      broadcast_from(socket, "typing", %{user: Serializer.render(socket.assigns.current_user)})
    end

    {:noreply, socket}
  end

  def handle_in("comment.create", params, socket) do
    socket.assigns.current_user
    |> Feed.create_comment(socket.assigns.post_id, params)
    |> Viewer.reply(socket)
  end

  def handle_in(_, _, socket), do: Viewer.reply({:error, :bad_request}, socket)

  @impl true
  def handle_out("typing", %{user: user} = payload, socket) do
    unless Viewer.hidden?(socket, user.id), do: push(socket, "typing", payload)
    {:noreply, socket}
  end

  @impl true
  def handle_info({:event, "relations.changed", _}, socket) do
    Viewer.revalidate(socket, &Feed.fetch_post(&1, socket.assigns.post_id))
  end

  def handle_info({:event, "comment.created" = name, payload}, socket) do
    visible? = not Viewer.hidden?(socket, payload.comment.user_id)
    Viewer.forward_if(socket, visible?, name, payload)
  end

  def handle_info({:event, "post.respected" = name, payload}, socket) do
    payload =
      if Viewer.hidden?(socket, payload.user.id), do: %{payload | user: nil}, else: payload

    Viewer.forward(socket, name, payload)
  end

  def handle_info({:event, "post.updated" = name, %{post: post}}, socket) do
    if Viewer.sees?(socket, post),
      do: Viewer.forward(socket, name, Serializer.changes(post)),
      else: Viewer.revalidate(socket, &Feed.fetch_post(&1, post.id))
  end

  def handle_info({:event, name, payload}, socket), do: Viewer.forward(socket, name, payload)
end
