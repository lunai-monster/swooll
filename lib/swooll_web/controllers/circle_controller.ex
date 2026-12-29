defmodule SwoollWeb.CircleController do
  use SwoollWeb, :controller
  alias Swooll.{Floor, RateLimiter}

  def index(conn, params), do: ok(conn, Floor.list_circles(me(conn), params))
  def floor(conn, _params), do: ok(conn, Floor.list_floor(me(conn)))

  def show(conn, %{"id" => id}) do
    with {:ok, circle} <- Floor.fetch_circle(me(conn), id), do: ok(conn, circle)
  end

  def create(conn, params) do
    with {:ok, circle} <- Floor.open_circle(me(conn), params), do: created(conn, circle)
  end

  def delete(conn, %{"id" => id}) do
    with :ok <- Floor.close_circle(me(conn), id), do: no_content(conn)
  end

  def remarks(conn, %{"id" => id} = params) do
    with {:ok, page} <- Floor.list_remarks(me(conn), id, params), do: ok(conn, page)
  end

  def speak(conn, %{"id" => id} = params) do
    with :ok <- RateLimiter.hit({:remark, me(conn).id}, 15, 10_000),
         {:ok, remark} <- Floor.speak(me(conn), id, params),
         do: created(conn, remark)
  end

  def edit_remark(conn, %{"id" => id} = params) do
    with :ok <- RateLimiter.hit({:remark, me(conn).id}, 15, 10_000),
         {:ok, remark} <- Floor.edit_remark(me(conn), id, params),
         do: ok(conn, remark)
  end

  def react(conn, %{"id" => id, "emoji" => emoji}), do: set_reaction(conn, id, emoji, true)
  def unreact(conn, %{"id" => id, "emoji" => emoji}), do: set_reaction(conn, id, emoji, false)

  def vote(conn, %{"id" => id, "choice" => choice}) when is_integer(choice),
    do: set_vote(conn, id, choice)

  def vote(_conn, _params), do: {:error, :bad_request}
  def unvote(conn, %{"id" => id}), do: set_vote(conn, id, nil)

  defp set_vote(conn, id, choice) do
    with :ok <- RateLimiter.hit({:reaction, me(conn).id}, 40, 10_000),
         {:ok, remark} <- Floor.vote(me(conn), id, choice),
         do: ok(conn, %{id: remark.id, poll: SwoollWeb.Serializer.poll(remark)})
  end

  def read(conn, %{"id" => id} = params) do
    with {:ok, visit} <- Floor.mark_read(me(conn), id, params["remark_id"]), do: ok(conn, visit)
  end

  defp set_reaction(conn, id, emoji, active?) do
    with :ok <- RateLimiter.hit({:reaction, me(conn).id}, 40, 10_000),
         {:ok, reactions} <- Floor.react(me(conn), id, emoji, active?),
         do: ok(conn, reactions)
  end

  def delete_remark(conn, %{"id" => id}) do
    with :ok <- Floor.delete_remark(me(conn), id), do: no_content(conn)
  end
end
