defmodule SwoollWeb.MediaController do
  use SwoollWeb, :controller
  alias Swooll.Media

  def create(conn, params) do
    with {:ok, upload} <- Media.create_upload(me(conn), params), do: created(conn, upload)
  end

  def show(conn, %{"id" => id}) do
    with {:ok, media} <- Media.fetch(me(conn), id), do: ok(conn, media)
  end

  def complete(conn, %{"id" => id}) do
    with {:ok, media} <- Media.complete_upload(me(conn), id), do: ok(conn, media, 202)
  end

  def delete(conn, %{"id" => id}) do
    with :ok <- Media.delete(me(conn), id), do: no_content(conn)
  end
end
