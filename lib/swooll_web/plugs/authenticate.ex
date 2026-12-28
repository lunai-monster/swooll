defmodule SwoollWeb.Plugs.Authenticate do
  import Plug.Conn

  def init(opts), do: opts

  def call(conn, _opts) do
    with ["Bearer " <> token] <- get_req_header(conn, "authorization"),
         {:ok, session} <- Swooll.Accounts.authenticate(token) do
      conn
      |> SwoollWeb.Plugs.Locale.apply_preference(session.user.locale)
      |> assign(:session, session)
      |> assign(:current_user, session.user)
    else
      _ -> conn |> SwoollWeb.FallbackController.call({:error, :unauthorized}) |> halt()
    end
  end
end
