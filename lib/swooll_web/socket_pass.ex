defmodule SwoollWeb.SocketPass do
  alias Swooll.Accounts

  @salt "socket pass"
  @max_age 60

  def issue(session) do
    %{token: Phoenix.Token.sign(SwoollWeb.Endpoint, @salt, session.id), expires_in: @max_age}
  end

  def authenticate(token) do
    case Phoenix.Token.verify(SwoollWeb.Endpoint, @salt, token, max_age: @max_age) do
      {:ok, session_id} -> Accounts.authenticate_session(session_id)
      _ -> Accounts.authenticate(token)
    end
  end
end
