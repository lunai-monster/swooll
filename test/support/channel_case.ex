defmodule SwoollWeb.ChannelCase do
  @moduledoc "Channel tests, with a shared sandbox because channels are separate processes."

  use ExUnit.CaseTemplate

  using do
    quote do
      import Phoenix.ChannelTest
      import SwoollWeb.ChannelCase
      import Swooll.Fixtures
      @endpoint SwoollWeb.Endpoint
    end
  end

  setup tags do
    Swooll.DataCase.setup_sandbox(tags)
    :ok
  end

  def socket_for(user) do
    Phoenix.ChannelTest.__socket__(
      SwoollWeb.UserSocket,
      "test:" <> user.id,
      %{current_user: user, session_id: "test", device_locale: nil},
      SwoollWeb.Endpoint,
      []
    )
  end
end
