defmodule SwoollWeb.Presence do
  use Phoenix.Presence, otp_app: :swooll, pubsub_server: Swooll.PubSub
end
