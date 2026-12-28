defmodule SwoollWeb.Plugs.RequireConfirmedEmail do
  import Plug.Conn

  def init(opts), do: opts

  def call(%{assigns: %{current_user: %{email_confirmed_at: nil}}} = conn, _opts) do
    conn |> SwoollWeb.FallbackController.call({:error, :email_unconfirmed}) |> halt()
  end

  def call(conn, _opts), do: conn
end
