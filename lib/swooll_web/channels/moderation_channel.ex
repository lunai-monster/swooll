defmodule SwoollWeb.ModerationChannel do
  use SwoollWeb, :channel
  alias Swooll.{Events, Moderation}

  @impl true
  def join("moderation", _params, socket) do
    socket = Viewer.attach(socket)

    case authorize(socket.assigns.current_user) do
      {:ok, _} ->
        Events.subscribe("moderation")
        page = Moderation.list_reports(%{})
        reply = %{reports: page.entries, next_cursor: page.next_cursor}
        {:ok, Serializer.render(reply), socket}

      error ->
        Viewer.join_error(error)
    end
  end

  @impl true
  def handle_in(_, _, socket), do: Viewer.reply({:error, :bad_request}, socket)

  @impl true
  def handle_info({:event, "relations.changed", _}, socket),
    do: Viewer.revalidate(socket, &authorize/1)

  def handle_info({:event, name, payload}, socket), do: Viewer.forward(socket, name, payload)

  defp authorize(%{role: :moderator} = user), do: {:ok, user}
  defp authorize(_), do: {:error, :forbidden}
end
