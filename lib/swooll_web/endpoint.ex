defmodule SwoollWeb.Endpoint do
  use Phoenix.Endpoint, otp_app: :swooll

  socket "/socket", SwoollWeb.UserSocket,
    websocket: true,
    longpoll: false,
    auth_token: true

  plug Plug.Static,
    at: "/",
    from: :swooll,
    gzip: not code_reloading?,
    only: SwoollWeb.static_paths(),
    raise_on_missing_only: code_reloading?

  if code_reloading? do
    plug Phoenix.CodeReloader
    plug Phoenix.Ecto.CheckRepoStatus, otp_app: :swooll
  end

  plug SwoollWeb.Plugs.ClientIp
  plug Plug.RequestId
  plug Plug.Telemetry, event_prefix: [:phoenix, :endpoint]

  plug SwoollWeb.Plugs.Locale

  plug Plug.Parsers,
    parsers: [:json],
    pass: ["*/*"],
    length: 1_000_000,
    json_decoder: Phoenix.json_library()

  plug Plug.MethodOverride
  plug Plug.Head
  plug SwoollWeb.Router
end
