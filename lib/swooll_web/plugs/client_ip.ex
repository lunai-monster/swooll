defmodule SwoollWeb.Plugs.ClientIp do
  import Plug.Conn

  def init(opts), do: opts

  def call(conn, _opts) do
    with true <- Application.get_env(:swooll, :behind_proxy, false),
         [_ | _] = values <- get_req_header(conn, "x-forwarded-for"),
         last = values |> Enum.join(",") |> String.split(",") |> List.last() |> String.trim(),
         {:ok, ip} <- last |> to_charlist() |> :inet.parse_strict_address() do
      %{conn | remote_ip: ip}
    else
      _ -> conn
    end
  end
end
