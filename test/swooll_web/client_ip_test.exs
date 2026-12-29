defmodule SwoollWeb.ClientIpTest do
  use SwoollWeb.ConnCase
  alias SwoollWeb.Plugs.ClientIp

  defp remote_ip(conn, header) do
    conn |> put_req_header("x-forwarded-for", header) |> ClientIp.call([]) |> Map.get(:remote_ip)
  end

  test "the header only counts behind the proxy, and only its last address", %{conn: conn} do
    assert remote_ip(conn, "203.0.113.7") == {127, 0, 0, 1}

    Application.put_env(:swooll, :behind_proxy, true)
    on_exit(fn -> Application.delete_env(:swooll, :behind_proxy) end)
    assert remote_ip(conn, "10.9.9.9, 203.0.113.7") == {203, 0, 113, 7}
    assert remote_ip(conn, "2001:db8::1") == {0x2001, 0xDB8, 0, 0, 0, 0, 0, 1}
    assert remote_ip(conn, "junk") == {127, 0, 0, 1}
  end
end
