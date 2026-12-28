defmodule SwoollWeb.Plugs.Locale do
  @moduledoc "The request language, taken from `Accept-Language`."

  import Plug.Conn
  alias Swooll.Locale

  def init(opts), do: opts

  def call(conn, _opts) do
    header = conn |> get_req_header("accept-language") |> List.first()

    # Always set it, even to the default: one process serves many requests.
    conn
    |> set(Locale.from_accept_language(header))
    |> put_resp_header("vary", "accept-language")
  end

  def apply_preference(conn, nil), do: conn
  def apply_preference(conn, locale), do: set(conn, locale)

  defp set(conn, locale), do: put_resp_header(conn, "content-language", Locale.put(locale))
end
