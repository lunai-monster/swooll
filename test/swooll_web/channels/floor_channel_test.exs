defmodule SwoollWeb.FloorChannelTest do
  use SwoollWeb.ChannelCase, async: false
  alias Swooll.{Floor, Social, Training}

  setup do
    ana = user("ana")
    {:ok, circle} = Floor.open_circle(ana, %{"title" => "Agachamento"})
    %{ana: ana, bia: user("bia"), circle: circle}
  end

  defp join!(user, topic) do
    {:ok, reply, socket} = subscribe_and_join(socket_for(user), topic, %{})
    {reply, socket}
  end

  test "people walk into circles and the floor hears a preview", ctx do
    {%{circles: circles}, socket} = join!(ctx.bia, "floor")
    assert [%{title: "Agachamento"}] = Enum.reject(circles, & &1.home)
    assert_push "presence_state", _
    ref = push(socket, "move", %{"circle_id" => ctx.circle.id})
    assert_reply ref, :ok
    id = ctx.circle.id
    key = ctx.bia.id
    assert_push "presence_diff", %{joins: %{^key => %{metas: [%{circle_id: ^id}]}}}

    {:ok, _} = Floor.speak(ctx.ana, id, %{"body" => String.duplicate("a", 300)})
    assert_push "circle.spoke", %{circle_id: ^id, body: body}
    assert String.length(body) == 120

    ref = push(socket, "move", %{"x" => 9.0e9, "y" => 5})
    assert_reply ref, :ok

    assert_push "presence_diff", %{
      joins: %{^key => %{metas: [%{circle_id: nil, x: 20_000, y: 5}]}}
    }

    ref = push(socket, "move", %{"x" => "a"})
    assert_reply ref, :error, _
  end

  test "a public workout shows on the floor, a private one doesn't", ctx do
    {_, socket} = join!(ctx.bia, "floor")
    assert_push "presence_state", _
    key = ctx.bia.id
    secret = workout(ctx.bia, %{"visibility" => "private"})
    :sys.get_state(socket.channel_pid)
    refute_push "presence_diff", %{joins: %{^key => %{metas: [%{training: true}]}}}, 80
    {:ok, _} = Training.delete_workout(ctx.bia, secret.id) |> then(&{:ok, &1})
    workout(ctx.bia, %{"visibility" => "public"})
    assert_push "presence_diff", %{joins: %{^key => %{metas: [%{training: true}]}}}
  end

  test "blocked people don't see or hear each other", ctx do
    :ok = Social.block(ctx.bia, ctx.ana)
    {%{circles: circles}, _} = join!(ctx.bia, "floor")
    assert Enum.all?(circles, & &1.home)
    assert_push "presence_state", _
    {:ok, other} = Floor.open_circle(ctx.bia, %{"title" => "Remada"})
    assert_push "circle.created", _
    {:ok, _} = Floor.speak(ctx.ana, ctx.circle.id, %{"body" => "Oi"})
    refute_push "circle.spoke", _, 80
    assert {:error, _} = subscribe_and_join(socket_for(ctx.ana), "circle:" <> other.id, %{})
  end

  test "a circle delivers and removes remarks live", ctx do
    join!(ctx.bia, "circle:" <> ctx.circle.id)
    {:ok, %{id: id}} = Floor.speak(ctx.ana, ctx.circle.id, %{"body" => "100kg x 5"})
    assert_push "remark.created", %{remark: %{id: ^id, user: %{username: "ana"}}}
    {:ok, _} = Floor.react(ctx.bia, id, "🔥", true)
    assert_push "remark.reacted", %{id: ^id, counts: [%{emoji: "🔥", count: 1}]}
    {:ok, _} = Floor.edit_remark(ctx.ana, id, %{"body" => "105kg x 5"})
    assert_push "remark.edited", %{id: ^id, body: "105kg x 5"}
    :ok = Floor.delete_remark(ctx.ana, id)
    assert_push "remark.deleted", %{id: ^id}
  end
end
