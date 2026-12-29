defmodule SwoollWeb.ExportController do
  use SwoollWeb, :controller
  alias Swooll.Exports

  def create(conn, params) do
    with {:ok, export} <- Exports.request(me(conn), params["current_password"]),
         do: created(conn, export)
  end

  def show(conn, _params) do
    with {:ok, export} <- Exports.fetch(me(conn)), do: ok(conn, export)
  end
end
