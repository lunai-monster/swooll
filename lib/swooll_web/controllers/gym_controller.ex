defmodule SwoollWeb.GymController do
  use SwoollWeb, :controller
  alias Swooll.Gyms

  def index(conn, params), do: ok(conn, Gyms.list_gyms(params))

  def show(conn, %{"id" => id}) do
    with {:ok, gym} <- Gyms.fetch_gym(id), do: ok(conn, gym)
  end

  def create(conn, params) do
    with {:ok, gym} <- Gyms.create_gym(me(conn), params), do: created(conn, gym)
  end

  def checkins(conn, %{"id" => id}) do
    with {:ok, gym} <- Gyms.fetch_gym(id), do: ok(conn, Gyms.list_active(me(conn), gym.id))
  end

  def check_in(conn, %{"id" => id} = params) do
    with {:ok, checkin} <- Gyms.check_in(me(conn), id, params), do: created(conn, checkin)
  end
end
