defmodule SwoollWeb.HealthController do
  use SwoollWeb, :controller

  def show(conn, _params) do
    Swooll.Repo.query!("SELECT 1")
    ok(conn, %{status: "ok"})
  end
end
