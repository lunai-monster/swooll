defmodule SwoollWeb.ConversationController do
  use SwoollWeb, :controller
  alias Swooll.Chat

  def index(conn, params), do: ok(conn, Chat.list_conversations(me(conn), params))

  def show(conn, %{"id" => id}) do
    with {:ok, conversation} <- Chat.fetch_conversation(me(conn), id), do: ok(conn, conversation)
  end

  def create(conn, params) do
    with {:ok, conversation} <- Chat.open_conversation(me(conn), params),
         do: ok(conn, conversation)
  end

  def leave(conn, %{"id" => id}) do
    with :ok <- Chat.leave(me(conn), id), do: no_content(conn)
  end

  def messages(conn, %{"id" => id} = params) do
    with {:ok, page} <- Chat.list_messages(me(conn), id, params), do: ok(conn, page)
  end

  def send_message(conn, %{"id" => id} = params) do
    with :ok <- Swooll.RateLimiter.hit({:message, me(conn).id}, 30, 10_000),
         {:ok, message} <- Chat.send_message(me(conn), id, params),
         do: created(conn, message)
  end

  def delete_message(conn, %{"id" => id}) do
    with :ok <- Chat.delete_message(me(conn), id), do: no_content(conn)
  end

  def read(conn, %{"id" => id} = params) do
    with :ok <- Chat.mark_read(me(conn), id, params["message_id"]), do: no_content(conn)
  end
end
