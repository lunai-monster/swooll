defmodule SwoollWeb.AuthController do
  use SwoollWeb, :controller
  alias Swooll.Accounts

  def register(conn, params) do
    with {:ok, {user, token}} <- Accounts.register(params) do
      created(conn, %{token: token, user: Serializer.account(user)})
    end
  end

  def login(conn, params) do
    with {:ok, {user, token}} <- Accounts.login(params["login"], params["password"]) do
      ok(conn, %{token: token, user: Serializer.account(user)})
    end
  end

  def request_reset(conn, params) do
    :ok = Accounts.request_password_reset(params["email"])
    send_resp(conn, 202, "")
  end

  def reset(conn, params) do
    with {:ok, revoked} <-
           Accounts.reset_password(params["email"], params["code"], params["password"]) do
      disconnect_sessions(revoked)
      no_content(conn)
    end
  end

  def socket(conn, _params), do: created(conn, SwoollWeb.SocketPass.issue(conn.assigns.session))

  def logout(conn, _params) do
    session = conn.assigns.session
    :ok = Accounts.logout(session)
    disconnect_sessions([session.id])
    no_content(conn)
  end
end
