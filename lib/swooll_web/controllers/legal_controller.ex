defmodule SwoollWeb.LegalController do
  use SwoollWeb, :controller

  def show(conn, _params), do: ok(conn, Map.new(Application.fetch_env!(:swooll, :legal)))
end
