defmodule SwoollWeb.API do
  @moduledoc "Standard responses: `{data}`, plus `{meta}` on paginated lists."

  import Plug.Conn
  import Phoenix.Controller, only: [json: 2]
  alias SwoollWeb.Serializer

  def ok(conn, data, status \\ 200)

  def ok(conn, %Swooll.Page{} = page, status) do
    conn
    |> put_status(status)
    |> json(%{data: Serializer.render(page.entries), meta: %{next_cursor: page.next_cursor}})
  end

  def ok(conn, data, status) do
    conn |> put_status(status) |> json(%{data: Serializer.render(data)})
  end

  def created(conn, data), do: ok(conn, data, 201)
  def no_content(conn), do: send_resp(conn, 204, "")

  @doc "Disconnects the WebSockets of revoked sessions."
  def disconnect_sessions(session_ids) do
    Enum.each(session_ids, &SwoollWeb.Endpoint.broadcast("session:" <> &1, "disconnect", %{}))
  end
end
