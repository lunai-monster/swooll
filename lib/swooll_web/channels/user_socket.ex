defmodule SwoollWeb.UserSocket do
  use Phoenix.Socket

  channel "me", SwoollWeb.MeChannel
  channel "post:*", SwoollWeb.PostChannel
  channel "workout:*", SwoollWeb.WorkoutChannel
  channel "gym:*", SwoollWeb.GymChannel
  channel "chat:*", SwoollWeb.ChatChannel
  channel "floor", SwoollWeb.FloorChannel
  channel "circle:*", SwoollWeb.CircleChannel
  channel "moderation", SwoollWeb.ModerationChannel

  @impl true
  def connect(params, socket, connect_info) do
    case SwoollWeb.SocketPass.authenticate(connect_info[:auth_token]) do
      {:ok, session} ->
        {:ok,
         assign(socket,
           current_user: session.user,
           session_id: session.id,
           device_locale: Swooll.Locale.match(params["locale"])
         )}

      _ ->
        :error
    end
  end

  @impl true
  def id(socket), do: "session:" <> socket.assigns.session_id
end
