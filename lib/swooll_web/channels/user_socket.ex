defmodule SwoollWeb.UserSocket do
  @moduledoc """
  The single real-time connection. The session token travels in the Phoenix client's
  `authToken` (a handshake header), never in the URL, so it can't leak into logs.
  """

  use Phoenix.Socket

  channel "me", SwoollWeb.MeChannel
  channel "post:*", SwoollWeb.PostChannel
  channel "workout:*", SwoollWeb.WorkoutChannel
  channel "gym:*", SwoollWeb.GymChannel
  channel "chat:*", SwoollWeb.ChatChannel

  @impl true
  def connect(params, socket, connect_info) do
    case Swooll.Accounts.authenticate(connect_info[:auth_token]) do
      {:ok, session} ->
        {:ok,
         assign(socket,
           current_user: session.user,
           session_id: session.id,
           # Used when the account hasn't chosen a language.
           device_locale: Swooll.Locale.match(params["locale"])
         )}

      _ ->
        :error
    end
  end

  # Lets us disconnect the sockets of a revoked session.
  @impl true
  def id(socket), do: "session:" <> socket.assigns.session_id
end
