defmodule SwoollWeb.Plugs.RateLimit do
  import Plug.Conn

  def init(opts), do: Map.new(opts)

  def call(conn, %{name: name, limit: limit, window_ms: window_ms}) do
    subject =
      case conn.assigns[:session] do
        nil -> conn.remote_ip
        session -> session.user_id
      end

    case Swooll.RateLimiter.hit({name, subject}, limit, window_ms) do
      :ok -> conn
      error -> conn |> SwoollWeb.FallbackController.call(error) |> halt()
    end
  end
end
