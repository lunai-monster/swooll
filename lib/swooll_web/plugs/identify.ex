defmodule SwoollWeb.Plugs.Identify do
  import Plug.Conn
  alias SwoollWeb.Plugs.Authenticate

  def init(opts), do: opts

  def call(conn, opts) do
    case get_req_header(conn, "authorization") do
      [] -> assign(conn, :current_user, Swooll.Accounts.Guest.new())
      _ -> Authenticate.call(conn, opts)
    end
  end
end
