defmodule Swooll.FloorTest do
  use Swooll.DataCase, async: false
  import Swooll.Fixtures
  alias Swooll.{Floor, Moderation, Social}
  alias Swooll.Floor.Layout

  setup do
    %{ana: user("ana"), bia: user("bia")}
  end

  defp circle(user, attrs \\ %{}) do
    {:ok, circle} = Floor.open_circle(user, Map.merge(%{"title" => "Agachamento"}, attrs))
    circle
  end

  defp speak(user, circle, body \\ "Bora", attrs \\ %{}) do
    {:ok, remark} = Floor.speak(user, circle.id, Map.put(attrs, "body", body))
    remark
  end

  test "circles never overlap on the floor" do
    spots = Enum.reduce(1..60, [], fn _, taken -> [Layout.place(taken) | taken] end)

    for {{a, b}, i} <- Enum.with_index(spots), {{x, y}, j} <- Enum.with_index(spots), i < j do
      assert :math.sqrt((a - x) ** 2 + (b - y) ** 2) >= 400
    end
  end

  test "speaking warms a circle and moves it to the top", %{ana: ana, bia: bia} do
    first = circle(ana)
    second = circle(ana, %{"title" => "Supino"})
    assert Enum.map(Floor.list_circles(bia, %{}).entries, & &1.id) == [second.id, first.id]
    speak(bia, first)
    assert [%{heat: 1, remarks_count: 1} = top, _] = Floor.list_circles(bia, %{}).entries
    assert top.id == first.id
    assert [found] = Floor.list_circles(bia, %{"q" => "SUPI"}).entries
    assert found.id == second.id
  end

  test "a retried remark is kept once", %{ana: ana} do
    circle = circle(ana)
    key = %{"client_id" => Ecto.UUID.generate()}
    assert speak(ana, circle, "Oi", key).id == speak(ana, circle, "Oi", key).id
    {:ok, %{entries: entries}} = Floor.list_remarks(ana, circle.id, %{})
    assert length(entries) == 1
  end

  test "a remark branches into its own circle", %{ana: ana, bia: bia} do
    parent = circle(ana)
    remark = speak(bia, parent, "E a mobilidade?")
    child = circle(ana, %{"title" => "Mobilidade", "origin_id" => remark.id})
    assert child.parent_id == parent.id
    assert child.origin.body == "E a mobilidade?"
  end

  test "blocking hides circles, remarks and quotes", %{ana: ana, bia: bia} do
    cai = user("cai")
    hers = circle(ana)
    ours = circle(bia)
    remark = speak(ana, ours)
    branch = circle(cai, %{"title" => "Outra", "origin_id" => remark.id})
    :ok = Social.block(bia, ana)

    assert {:error, :not_found} = Floor.fetch_circle(bia, hers.id)
    assert {:ok, %{entries: []}} = Floor.list_remarks(bia, ours.id, %{})
    assert {:ok, %{origin: nil}} = Floor.fetch_circle(bia, branch.id)
    refute hers.id in Enum.map(Floor.list_floor(bia), & &1.id)
  end

  test "only an empty circle can be closed by its owner", %{ana: ana, bia: bia} do
    circle = circle(ana)
    assert {:error, :not_found} = Floor.close_circle(bia, circle.id)
    remark = speak(bia, circle)
    assert {:error, :forbidden} = Floor.close_circle(ana, circle.id)
    assert {:error, :not_found} = Floor.delete_remark(ana, remark.id)
    :ok = Floor.delete_remark(bia, remark.id)
    assert {:ok, %{remarks_count: 0}} = Floor.fetch_circle(ana, circle.id)
    assert :ok = Floor.close_circle(ana, circle.id)
  end

  test "remarks and circles can be reported", %{ana: ana, bia: bia} do
    circle = circle(ana)
    remark = speak(ana, circle, "Feio")

    for {kind, id, body} <- [{"remark", remark.id, "Feio"}, {"circle", circle.id, "Agachamento"}] do
      attrs = %{"target_kind" => kind, "target_id" => id, "reason" => "spam"}
      assert {:ok, %{snapshot: %{"body" => ^body}}} = Moderation.report(bia, attrs)
    end
  end
end
