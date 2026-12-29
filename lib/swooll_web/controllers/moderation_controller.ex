defmodule SwoollWeb.ModerationController do
  use SwoollWeb, :controller
  alias Swooll.Moderation

  def report(conn, params) do
    with {:ok, report} <- Moderation.report(me(conn), params),
         do: created(conn, Serializer.receipt(report))
  end

  def index(conn, params), do: ok(conn, Moderation.list_reports(params))

  def show(conn, %{"id" => id}) do
    with {:ok, report} <- Moderation.fetch_report(id), do: ok(conn, report)
  end

  def resolve(conn, %{"id" => id} = params) do
    with {:ok, report, revoked} <- Moderation.resolve(me(conn), id, params) do
      disconnect_sessions(revoked)
      ok(conn, report)
    end
  end

  def reinstate(conn, %{"username" => username}) do
    with :ok <- Moderation.reinstate(username), do: no_content(conn)
  end

  def pin(conn, %{"id" => id}) do
    with :ok <- Swooll.Floor.pin_circle(id, true), do: no_content(conn)
  end

  def unpin(conn, %{"id" => id}) do
    with :ok <- Swooll.Floor.pin_circle(id, false), do: no_content(conn)
  end
end
