defmodule Swooll.GymsTest do
  use Swooll.DataCase
  import Swooll.Fixtures
  alias Swooll.Gyms

  test "a check-in expires, moves between gyms and is hidden from non-followers" do
    ana = user("ana")
    bia = user("bia")
    {a, b} = {gym(ana), gym(ana)}

    {:ok, _} = Gyms.check_in(ana, a.id, %{})
    {:ok, _} = Gyms.check_in(ana, b.id, %{})
    assert {Gyms.active_count(a.id), Gyms.active_count(b.id)} == {0, 1}

    assert Gyms.list_active(bia, b.id) == []
    follow(bia, ana)
    assert [_] = Gyms.list_active(bia, b.id)

    Repo.update_all(Gyms.Checkin, set: [expires_at: DateTime.add(DateTime.utc_now(), -1)])
    Gyms.expire_checkins()
    assert Gyms.active_count(b.id) == 0
  end
end
