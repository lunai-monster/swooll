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

  test "every topic has a home that is always open", %{ana: ana, bia: bia} do
    homes = Enum.filter(Floor.list_floor(ana), & &1.home)

    assert homes |> Enum.map(& &1.topic) |> Enum.sort() ==
             Enum.sort(Ecto.Enum.values(Swooll.Floor.Circle, :topic))

    home = Enum.find(homes, &(&1.topic == :nutrition))
    speak(ana, home, "Oi")
    diet = circle(bia, %{"title" => "Marmita", "topic" => "nutrition"})
    assert diet.parent_id == home.id
    assert Enum.map(Floor.list_circles(ana, %{}).entries, & &1.id) == [diet.id]
    assert {:error, :not_found} = Floor.close_circle(ana, home.id)
    gone = speak(bia, home, "Errei")
    last = fn -> elem(Floor.fetch_circle(ana, home.id), 1).last_remark.body end
    assert last.() == "Errei"
    assert :ok = Floor.delete_remark(bia, gone.id)
    assert last.() == "Oi"
  end

  test "polls count one changeable vote per person", %{ana: ana, bia: bia} do
    circle = circle(ana)
    poll = speak(ana, circle, "Melhor dia?", %{"choices" => ["Segunda", "Sexta"]})
    assert {:ok, %{votes: %{mine: 1}}} = Floor.vote(bia, poll.id, 1)
    assert {:ok, _} = Floor.vote(ana, poll.id, 1)
    assert {:ok, remark} = Floor.vote(bia, poll.id, 0)
    assert Swooll.Floor.Remark.counts(remark) == [1, 1]
    assert {:ok, %{votes: %{mine: nil}}} = Floor.vote(bia, poll.id, nil)
    assert {:error, :bad_request} = Floor.vote(bia, poll.id, 2)
    assert {:error, :bad_request} = Floor.vote(bia, speak(ana, circle).id, 0)
    assert {:error, :not_found} = Floor.edit_remark(ana, poll.id, %{"body" => "Pior dia?"})

    for choices <- [["Só uma"], ["A", "A"], ["A", " "]] do
      attrs = %{"body" => "Qual?", "choices" => choices}
      assert {:error, %Ecto.Changeset{}} = Floor.speak(ana, circle.id, attrs)
    end
  end

  test "only your own public workout can be shared", %{ana: ana, bia: bia} do
    circle = circle(ana)
    start = &Swooll.Training.start_workout(&1, %{"title" => "Perna", "visibility" => &2})
    {:ok, open} = start.(ana, "public")
    {:ok, closed} = start.(bia, "followers")
    share = &Floor.speak(&1, circle.id, %{"workout_id" => &2.id})
    assert {:ok, %{workout: %{title: "Perna"}, body: nil}} = share.(ana, open)
    assert {:error, :not_found} = share.(bia, open)
    assert {:error, :not_found} = share.(bia, closed)
    {:ok, page} = Floor.list_remarks(bia, circle.id, %{})
    assert [%{workout: %{id: id}}] = page.entries
    assert id == open.id
  end

  test "replies and mentions call people until they read the circle", %{ana: ana, bia: bia} do
    circle = circle(ana)
    first = speak(ana, circle, "Oi")
    speak(bia, circle, "Oi, @ana e @bia", %{"reply_to_id" => first.id})
    speak(bia, circle, "Vem, @Ana! mail@ana")
    kinds = fn user -> Enum.map(Swooll.Notifications.list(user, %{}).entries, & &1.kind) end
    assert kinds.(ana) == ["remark_mention", "remark_reply"]
    assert kinds.(bia) == []
    assert Swooll.Notifications.unread_count(ana.id) == 2
    {:ok, _} = Floor.mark_read(ana, circle.id, nil)
    assert Swooll.Notifications.unread_count(ana.id) == 0
  end

  test "remarks can be searched inside a circle", %{ana: ana} do
    circle = circle(ana)
    speak(ana, circle, "Creatina todo dia")
    speak(ana, circle, "Dormi bem")
    {:ok, page} = Floor.list_remarks(ana, circle.id, %{"q" => "CREAT"})
    assert Enum.map(page.entries, & &1.body) == ["Creatina todo dia"]
  end

  test "topics are fixed, and a branch stays in its topic", %{ana: ana, bia: bia} do
    diet = circle(ana, %{"title" => "Marmita", "topic" => "nutrition"})
    other = circle(ana)
    assert other.topic == :chat

    assert {:error, %Ecto.Changeset{}} =
             Floor.open_circle(ana, %{"title" => "Xis", "topic" => "nope"})

    assert Enum.map(Floor.list_circles(bia, %{"topic" => "nutrition"}).entries, & &1.id) == [
             diet.id
           ]

    remark = speak(bia, diet, "E whey?")
    assert circle(ana, %{"title" => "Whey", "origin_id" => remark.id}).topic == :nutrition
    assert %{last_remark: %{body: "E whey?"}} = Floor.fetch_circle(ana, diet.id) |> elem(1)

    :ok = Floor.pin_circle(other.id, true)
    assert [%{id: id}] = Floor.list_circles(bia, %{"pinned" => "true"}).entries
    assert id == other.id
    :ok = Floor.pin_circle(other.id, false)
    assert [] = Floor.list_circles(bia, %{"pinned" => "true"}).entries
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

  test "a reply quotes a remark of the same circle", %{ana: ana, bia: bia} do
    circle = circle(ana)
    first = speak(ana, circle, "Oi")
    assert speak(bia, circle, "Olá", %{"reply_to_id" => first.id}).reply_to.body == "Oi"
    attrs = %{"body" => "Olá", "reply_to_id" => first.id}
    assert {:error, :not_found} = Floor.speak(bia, circle(bia).id, attrs)
    cai = user("cai")
    {:ok, shared} = Floor.open_circle(cai, %{"title" => "Todos"})
    quoted = speak(ana, shared, "Citada")
    speak(bia, shared, "Resposta", %{"reply_to_id" => quoted.id})
    :ok = Social.block(cai, ana)

    assert {:ok, %{entries: [%{body: "Resposta", reply_to: nil}]}} =
             Floor.list_remarks(cai, shared.id, %{})
  end

  test "only the author edits a remark", %{ana: ana, bia: bia} do
    remark = speak(ana, circle(ana), "Oii")
    assert {:error, :not_found} = Floor.edit_remark(bia, remark.id, %{"body" => "Oi"})
    assert {:error, %Ecto.Changeset{}} = Floor.edit_remark(ana, remark.id, %{"body" => " "})

    assert {:ok, %{body: "Oi", edited_at: %DateTime{}}} =
             Floor.edit_remark(ana, remark.id, %{"body" => "Oi"})
  end

  test "reactions count each person once", %{ana: ana, bia: bia} do
    remark = speak(ana, circle(ana))
    {:ok, _} = Floor.react(ana, remark.id, "🔥", true)
    {:ok, _} = Floor.react(bia, remark.id, "🔥", true)

    assert {:ok, %{reactions: [%{emoji: "🔥", count: 2, mine: true}]}} =
             Floor.react(bia, remark.id, "🔥", true)

    assert {:ok, %{reactions: [%{count: 1, mine: false}]}} =
             Floor.react(bia, remark.id, "🔥", false)

    assert {:error, :bad_request} = Floor.react(bia, remark.id, "x", true)
    {:ok, %{entries: [listed]}} = Floor.list_remarks(ana, remark.circle_id, %{})
    assert [%{count: 1, mine: true}] = listed.reactions
  end

  test "reading catches up with the circle and never goes back", %{ana: ana, bia: bia} do
    circle = circle(ana)
    first = speak(ana, circle)
    second = speak(ana, circle)
    assert {:ok, %{last_read_id: nil}} = Floor.fetch_circle(bia, circle.id)
    {:ok, _} = Floor.mark_read(bia, circle.id, second.id)
    {:ok, _} = Floor.mark_read(bia, circle.id, first.id)
    {:ok, read} = Floor.fetch_circle(bia, circle.id)
    assert read.last_read_id == read.activity_id
    :ok = Floor.delete_remark(ana, second.id)
    other = user("cai")
    {:ok, _} = Floor.mark_read(other, circle.id, first.id)
    {:ok, read} = Floor.fetch_circle(other, circle.id)
    assert read.last_read_id == read.activity_id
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
