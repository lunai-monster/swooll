defmodule SwoollWeb.Plugs.RateLimit do
  @moduledoc """
  Limits by account or, when logged out, by IP address.

      plug SwoollWeb.Plugs.RateLimit, name: :auth, limit: 20, window_ms: 60_000
  """

  import Plug.Conn

  def init(opts), do: Map.new(opts)

  def call(conn, %{name: name, limit: limit, window_ms: window_ms}) do
    subject = if user = conn.assigns[:current_user], do: user.id, else: conn.remote_ip

    case Swooll.RateLimiter.hit({name, subject}, limit, window_ms) do
      :ok -> conn
      error -> conn |> SwoollWeb.FallbackController.call(error) |> halt()
    end
  end
end
