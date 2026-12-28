defmodule SwoollWeb.FallbackController do
  use SwoollWeb, :controller

  def call(conn, {:error, error}) do
    {status, body} = SwoollWeb.Errors.build(error)
    conn |> put_status(status) |> json(body)
  end
end
