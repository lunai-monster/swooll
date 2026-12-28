defmodule SwoollWeb.Plugs.RequireModerator do
  import Plug.Conn

  def init(opts), do: opts

  def call(%{assigns: %{current_user: %{role: :moderator}}} = conn, _opts), do: conn

  def call(conn, _opts) do
    conn |> SwoollWeb.FallbackController.call({:error, :forbidden}) |> halt()
  end
end
