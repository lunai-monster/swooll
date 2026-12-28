defmodule SwoollWeb.MeController do
  use SwoollWeb, :controller
  alias Swooll.{Accounts, Gyms, Notifications, Social}

  def show(conn, _params), do: ok(conn, Serializer.account(me(conn)))

  def update(conn, params) do
    with {:ok, user} <- Accounts.update_profile(me(conn), params) do
      ok(conn, Serializer.account(user))
    end
  end

  def password(conn, params) do
    with {:ok, revoked} <-
           Accounts.change_password(
             conn.assigns.session,
             params["current_password"],
             params["password"]
           ) do
      disconnect_sessions(revoked)
      no_content(conn)
    end
  end

  def delete(conn, params) do
    with {:ok, sessions} <- Accounts.delete_account(me(conn), params["password"]) do
      disconnect_sessions(sessions)
      no_content(conn)
    end
  end

  def blocks(conn, params), do: ok(conn, Social.list_blocked(me(conn), params))

  def notifications(conn, params), do: ok(conn, Notifications.list(me(conn), params))

  def read_notifications(conn, _params) do
    :ok = Notifications.mark_all_read(me(conn))
    no_content(conn)
  end

  def check_out(conn, _params) do
    :ok = Gyms.check_out(me(conn))
    no_content(conn)
  end
end
