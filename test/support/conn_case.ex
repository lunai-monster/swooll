defmodule SwoollWeb.ConnCase do
  use ExUnit.CaseTemplate

  using do
    quote do
      @endpoint SwoollWeb.Endpoint

      use SwoollWeb, :verified_routes

      import Plug.Conn
      import Phoenix.ConnTest
      import SwoollWeb.ConnCase
    end
  end

  setup tags do
    Swooll.DataCase.setup_sandbox(tags)
    {:ok, conn: Phoenix.ConnTest.build_conn()}
  end
end
