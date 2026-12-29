defmodule SwoollWeb.PostController do
  use SwoollWeb, :controller
  alias Swooll.Feed

  def feed(conn, params), do: ok(conn, Feed.home(me(conn), params))
  def explore(conn, params), do: ok(conn, Feed.explore(me(conn), params))

  def show(conn, %{"id" => id}) do
    with {:ok, post} <- Feed.fetch_post(me(conn), id), do: ok(conn, post)
  end

  def create(conn, params) do
    with {:ok, post} <- Feed.create_post(me(conn), params), do: created(conn, post)
  end

  def update(conn, %{"id" => id} = params) do
    with {:ok, post} <- Feed.update_post(me(conn), id, params), do: ok(conn, post)
  end

  def delete(conn, %{"id" => id}) do
    with :ok <- Feed.delete_post(me(conn), id), do: no_content(conn)
  end

  def respect(conn, %{"id" => id}) do
    with {:ok, state} <- Feed.respect(me(conn), id), do: ok(conn, state)
  end

  def unrespect(conn, %{"id" => id}) do
    with {:ok, state} <- Feed.unrespect(me(conn), id), do: ok(conn, state)
  end

  def comments(conn, %{"id" => id} = params) do
    with {:ok, page} <- Feed.list_comments(me(conn), id, params), do: ok(conn, page)
  end

  def create_comment(conn, %{"id" => id} = params) do
    with {:ok, comment} <- Feed.create_comment(me(conn), id, params), do: created(conn, comment)
  end

  def delete_comment(conn, %{"id" => id}) do
    with :ok <- Feed.delete_comment(me(conn), id), do: no_content(conn)
  end
end
