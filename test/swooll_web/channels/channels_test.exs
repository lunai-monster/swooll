defmodule SwoollWeb.ChannelsTest do
  use SwoollWeb.ChannelCase, async: false
  alias Swooll.{Chat, Feed, Gyms, Social, Training}

  setup do
    %{ana: user("ana"), bia: user("bia")}
  end

  defp join!(user, topic, params \\ %{}) do
    {:ok, reply, socket} = subscribe_and_join(socket_for(user), topic, params)
    {reply, socket}
  end

  describe "me" do
    test "the live feed tracks follows and unfollows without reconnecting", %{ana: ana, bia: bia} do
      {_, socket} = join!(bia, "me")
      post(ana)
      refute_push "post.created", _, 50

      follow(bia, ana)
      :sys.get_state(socket.channel_pid)
      %{id: id} = post(ana)
      assert_push "post.created", %{post: %{id: ^id}}

      :ok = Social.unfollow(bia, ana)
      :sys.get_state(socket.channel_pid)
      post(ana)
      refute_push "post.created", _, 50
    end

    test "PRs of people I follow arrive; private workouts don't", %{ana: ana, bia: bia} do
      follow(bia, ana)
      join!(bia, "me")
      supino = exercise()

      secret = workout(ana, %{"visibility" => "private"})
      refute_push "workout.started", _, 50
      set(ana, secret, supino, 80)
      {:ok, _} = Training.finish_workout(ana, secret.id)

      live = workout(ana)
      assert_push "workout.started", _
      set(ana, live, supino, 90)
      assert_push "workout.pr", %{set: %{weight_kg: 90.0}}
    end

    test "one event reaches each person in their language, and changing it applies at once",
         ctx do
      supino = exercise()
      workout = workout(ctx.ana)
      follow(ctx.bia, ctx.ana)
      {:ok, bia} = Swooll.Accounts.update_profile(ctx.bia, %{"locale" => "es"})
      {_, socket} = join!(bia, "workout:" <> workout.id)

      set(ctx.ana, workout, supino, 80)
      assert_push "set.added", %{set: %{exercise: %{name: "Press de banca"}}}

      {:ok, _} = Swooll.Accounts.update_profile(bia, %{"locale" => "pt-BR"})
      :sys.get_state(socket.channel_pid)
      set(ctx.ana, workout, supino, 80)
      assert_push "set.added", %{set: %{exercise: %{name: "Supino reto"}}}
    end

    test "live notification with the unread count", %{ana: ana, bia: bia} do
      join!(ana, "me")
      follow(bia, ana)

      assert_push "notification.created", %{
        unread_count: 1,
        notification: %{kind: "follow", actor: %{username: "bia"}}
      }
    end
  end

  describe "post" do
    test "live comments and respects; a block cuts access at once", %{ana: ana, bia: bia} do
      post = post(ana)
      Process.flag(:trap_exit, true)
      {_, socket} = join!(bia, "post:" <> post.id)

      {:ok, comment} = Feed.create_comment(ana, post.id, %{"body" => "beast"})
      assert_push "comment.created", %{comment: %{body: "beast"}, comments_count: 1}
      :ok = Feed.delete_comment(ana, comment.id)
      assert_push "comment.deleted", %{comments_count: 0}
      {:ok, _} = Feed.respect(ana, post.id)
      assert_push "post.respected", %{respects_count: 1}

      ref = Process.monitor(socket.channel_pid)
      :ok = Social.block(ana, bia)
      assert_push "access.revoked", _
      assert_receive {:DOWN, ^ref, _, _, _}
    end

    test "an edit arrives live, and closing the post cuts access", %{ana: ana, bia: bia} do
      follow(bia, ana)
      %{id: id} = post(ana)
      join!(bia, "me")
      {_, socket} = join!(bia, "post:" <> id)
      Process.monitor(socket.channel_pid)
      Process.unlink(socket.channel_pid)

      {:ok, _} = Feed.update_post(ana, id, %{"body" => "PR", "visibility" => "followers"})
      assert_push "post.updated", %{id: ^id, body: "PR", visibility: "followers"}
      assert_push "post.updated", %{id: ^id}

      {:ok, _} = Feed.update_post(ana, id, %{"visibility" => "private"})
      assert_push "access.revoked", _
      assert_push "post.deleted", %{id: ^id}
      assert_receive {:DOWN, _, :process, _, :normal}
    end

    test "an invalid or invisible topic is refused", %{ana: ana, bia: bia} do
      private = post(ana, %{"visibility" => "private"})

      for topic <- ["post:junk", "post:" <> private.id] do
        assert {:error, %{error: %{code: "not_found"}}} =
                 subscribe_and_join(socket_for(bia), topic, %{})
      end
    end
  end

  describe "workout" do
    test "the audience sees sets, rests and cheers, but can't log sets", ctx do
      follow(ctx.bia, ctx.ana)
      supino = exercise()
      workout = workout(ctx.ana)
      {_, fan} = join!(ctx.bia, "workout:" <> workout.id)
      assert_push "workout.viewers", %{count: 1}

      ref = push(fan, "set.add", %{})
      assert_reply ref, :error, %{error: %{code: "forbidden"}}

      {_, owner} = join!(ctx.ana, "workout:" <> workout.id)
      set = %{"exercise_id" => supino.id, "weight_kg" => 100, "reps" => 3}
      ref = push(owner, "set.add", set)
      assert_reply ref, :ok, %{weight_kg: 100.0}
      assert_push "set.added", %{set: %{reps: 3}}
      assert_push "set.added", %{set: %{reps: 3}}

      ref = push(owner, "rest", %{"seconds" => 90})
      assert_reply ref, :ok
      assert_push "workout.rest", %{seconds: 90}

      ref = push(fan, "cheer", %{"emoji" => "🔥"})
      assert_reply ref, :ok
      assert_push "workout.cheer", %{emoji: "🔥", user: %{username: "bia"}}
    end
  end

  describe "gym" do
    test "non-followers only get the occupancy", %{ana: ana, bia: bia} do
      gym = gym(ana)
      join!(bia, "gym:" <> gym.id)
      {:ok, _} = Gyms.check_in(ana, gym.id, %{})
      assert_push "gym.occupancy", %{active_count: 1}
      refute_push "checkin.created", _, 50

      {:ok, _} = Gyms.check_in(ana, gym.id, %{"visibility" => "public"})
      assert_push "checkin.created", %{checkin: %{user: %{username: "ana"}}}
    end
  end

  describe "chat" do
    test "sends, types, reads and catches up on what was missed", %{ana: ana, bia: bia} do
      conversation = conversation(ana, [bia])
      {:ok, m1} = Chat.send_message(bia, conversation.id, %{"body" => "1"})
      {:ok, m2} = Chat.send_message(bia, conversation.id, %{"body" => "2"})

      {reply, socket} = join!(ana, "chat:" <> conversation.id, %{"after_id" => m1.id})
      assert [%{body: "2"}] = reply.messages
      refute reply.has_more
      assert_push "presence_state", _

      ref = push(socket, "message.send", %{"body" => "see you at 6pm"})
      assert_reply ref, :ok, %{body: "see you at 6pm"}
      assert_push "message.created", %{message: %{body: "see you at 6pm"}}

      ref = push(socket, "message.read", %{"message_id" => m2.id})
      assert_reply ref, :ok
      assert_push "message.read", _

      push(socket, "typing", %{})
      assert_broadcast "typing", %{typing: true}
    end

    test "outsiders can't join; leaving the group disconnects", ctx do
      caio = user("caio")
      group = conversation(ctx.ana, [ctx.bia, caio], %{"title" => "Leg day"})

      assert {:error, _} =
               subscribe_and_join(socket_for(user("duda")), "chat:" <> group.id, %{})

      join!(caio, "chat:" <> group.id)
      :ok = Chat.leave(caio, group.id)
      assert_push "access.revoked", _
    end
  end

  test "following someone brings their live workout at once", %{ana: ana, bia: bia} do
    {:ok, workout} = Swooll.Training.start_workout(ana, %{"title" => "Push"})
    {reply, _} = join!(bia, "me")
    assert reply.live_workouts == []

    :ok = Swooll.Social.follow(bia, ana)
    id = workout.id
    assert_push "relations.updated", %{live_workouts: [%{id: ^id}]}

    :ok = Swooll.Social.block(ana, bia)
    assert_push "relations.updated", %{live_workouts: []}
  end

  test "moderators get reports live and lose access with the role", %{ana: ana, bia: bia} do
    assert {:error, %{error: %{code: "forbidden"}}} =
             subscribe_and_join(socket_for(bia), "moderation", %{})

    {:ok, bia} = Swooll.Accounts.set_role("bia", :moderator)
    {reply, _} = join!(bia, "moderation")
    assert reply.reports == []

    attrs = %{"target_kind" => "user", "target_id" => ana.id, "reason" => "spam"}
    {:ok, report} = Swooll.Moderation.report(user("caio"), attrs)
    assert_push "report.created", %{report: %{target_user: %{username: "ana"}}}
    {:ok, _, _} = Swooll.Moderation.resolve(bia, report.id, %{"action" => "dismiss"})
    assert_push "report.resolved", %{resolution: :dismiss}

    {:ok, _} = Swooll.Accounts.set_role("bia", :member)
    assert_push "access.revoked", _
  end

  test "the socket requires a valid token and accepts the session's", %{ana: ana} do
    info = fn token -> [connect_info: %{auth_token: token}] end
    assert :error = connect(SwoollWeb.UserSocket, %{}, info.(nil))
    assert :error = connect(SwoollWeb.UserSocket, %{}, info.("fake"))
    {:ok, {_, token}} = Swooll.Accounts.login(ana.username, password())
    assert {:ok, _} = connect(SwoollWeb.UserSocket, %{}, info.(token))
  end

  test "the endpoint reads the token from the handshake" do
    assert {_, _, opts} = List.keyfind(SwoollWeb.Endpoint.__sockets__(), "/socket", 0)
    assert opts[:auth_token]
  end
end
