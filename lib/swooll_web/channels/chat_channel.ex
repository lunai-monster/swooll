defmodule SwoollWeb.ChatChannel do
  @moduledoc """
  Channel `chat:ID`: messages, typing, read receipts and presence.

  When reconnecting, join with `{"after_id": "<last message received>"}` to get what was
  missed. If the reply has `has_more: true`, join again from the last one received.
  """

  use SwoollWeb, :channel
  alias Swooll.{Chat, Events}
  alias SwoollWeb.Presence

  @impl true
  def join("chat:" <> id, params, socket) do
    Viewer.localize(socket)
    # Subscribe before querying: a message in between may arrive twice
    # (clients ignore repeated ids) but is never lost.
    Events.subscribe("chat:" <> id)

    case Chat.fetch_conversation(socket.assigns.current_user, id) do
      {:ok, conversation} ->
        send(self(), :after_join)
        {messages, has_more} = missed(conversation.id, params)

        reply = %{conversation: conversation, messages: messages, has_more: has_more}
        socket = socket |> Viewer.attach() |> assign(:conversation_id, conversation.id)
        {:ok, Serializer.render(reply), socket}

      error ->
        Viewer.join_error(error)
    end
  end

  @impl true
  def handle_in("message.send", params, socket) do
    %{current_user: user, conversation_id: id} = socket.assigns

    with :ok <- Viewer.limit(socket, :message, 30, 10_000) do
      Chat.send_message(user, id, params)
    end
    |> Viewer.reply(socket)
  end

  def handle_in("message.read", params, socket) do
    socket.assigns.current_user
    |> Chat.mark_read(socket.assigns.conversation_id, params["message_id"])
    |> Viewer.reply(socket)
  end

  def handle_in("typing", params, socket) do
    if Viewer.limit(socket, :typing, 10, 10_000) == :ok do
      broadcast_from(socket, "typing", %{
        user_id: socket.assigns.current_user.id,
        typing: params["typing"] != false
      })
    end

    {:noreply, socket}
  end

  def handle_in(_, _, socket), do: Viewer.reply({:error, :bad_request}, socket)

  @impl true
  def handle_info(:after_join, socket) do
    user = socket.assigns.current_user
    {:ok, _} = Presence.track(socket, user.id, %{username: user.username})
    push(socket, "presence_state", Presence.list(socket))
    {:noreply, socket}
  end

  def handle_info({:event, "relations.changed", _}, socket) do
    Viewer.revalidate(socket, &Chat.fetch_conversation(&1, socket.assigns.conversation_id))
  end

  def handle_info({:event, name, payload}, socket), do: Viewer.forward(socket, name, payload)

  defp missed(conversation_id, %{"after_id" => after_id}) do
    case Ecto.UUID.cast(after_id) do
      {:ok, id} -> Chat.messages_after(conversation_id, id)
      :error -> {[], false}
    end
  end

  defp missed(_, _), do: {[], false}
end
