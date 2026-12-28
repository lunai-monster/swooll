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

  def logout(conn, _params) do
    session = conn.assigns.session
    :ok = Accounts.logout(session)
    disconnect_sessions([session.id])
    no_content(conn)
  end
end
