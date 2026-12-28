defmodule SwoollWeb.Plugs.Locale do
  import Plug.Conn
  alias Swooll.Locale

  def init(opts), do: opts

  def call(conn, _opts) do
    header = conn |> get_req_header("accept-language") |> List.first()

    conn
    |> set(Locale.from_accept_language(header))
    |> put_resp_header("vary", "accept-language")
  end

  def apply_preference(conn, nil), do: conn
  def apply_preference(conn, locale), do: set(conn, locale)

  defp set(conn, locale), do: put_resp_header(conn, "content-language", Locale.put(locale))
end
