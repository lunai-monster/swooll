defmodule Swooll.FeedTest do
  use Swooll.DataCase
  import Swooll.Fixtures
  alias Swooll.{Feed, Notifications, Social}

  setup do
    %{ana: user("ana"), bia: user("bia")}
  end

  test "visibility: public, followers and private", %{ana: ana, bia: bia} do
    public = post(ana)
    followers = post(ana, %{"visibility" => "followers"})
    private = post(ana, %{"visibility" => "private"})
    ids = fn -> Feed.user_posts(bia, ana, %{}).entries |> Enum.map(& &1.id) end

    assert ids.() == [public.id]
    follow(bia, ana)
    assert ids.() == [followers.id, public.id]
    assert {:error, :not_found} = Feed.fetch_post(bia, private.id)
    assert {:ok, _} = Feed.fetch_post(ana, private.id)

    :ok = Social.block(ana, bia)
    assert ids.() == []
    refute Social.following?(bia.id, ana.id)
  end

  test "the cursor walks the feed without repeating or skipping", %{ana: ana, bia: bia} do
    follow(bia, ana)
    expected = for(_ <- 1..5, do: post(ana).id) |> Enum.reverse()

    p1 = Feed.home(bia, %{"limit" => "2"})
    p2 = Feed.home(bia, %{"limit" => "2", "cursor" => p1.next_cursor})
    p3 = Feed.home(bia, %{"limit" => "2", "cursor" => p2.next_cursor})

    assert Enum.map(p1.entries ++ p2.entries ++ p3.entries, & &1.id) == expected
    assert p3.next_cursor == nil
  end

  test "a repeated respect counts and notifies once", %{ana: ana, bia: bia} do
    post = post(ana)
    {:ok, _} = Feed.respect(bia, post.id)
    {:ok, _} = Feed.unrespect(bia, post.id)
    assert {:ok, %{respects_count: 1}} = Feed.respect(bia, post.id)
    assert {:ok, %{respects_count: 1}} = Feed.respect(bia, post.id)
    assert Notifications.unread_count(ana.id) == 1
  end

  test "only the author edits, and only a new text marks the post", %{ana: ana, bia: bia} do
    post = post(ana)
    assert {:error, :not_found} = Feed.update_post(bia, post.id, %{"body" => "x"})
    assert {:error, %Ecto.Changeset{}} = Feed.update_post(ana, post.id, %{"body" => " "})
    assert {:ok, %{edited_at: nil}} = Feed.update_post(ana, post.id, %{"visibility" => "private"})
    assert {:error, :not_found} = Feed.fetch_post(bia, post.id)

    assert {:ok, %{body: "PR", visibility: "private", edited_at: %DateTime{}}} =
             Feed.update_post(ana, post.id, %{"body" => "PR", "user_id" => bia.id})
  end

  test "only a finished workout can be posted, by whoever did it", %{ana: ana, bia: bia} do
    workout = workout(ana)
    attrs = %{"workout_id" => workout.id}
    assert {:error, :workout_not_finished} = Feed.create_post(ana, attrs)
    {:ok, _} = Swooll.Training.finish_workout(ana, workout.id)
    assert {:error, :not_found} = Feed.create_post(bia, attrs)
    assert {:ok, %{workout: %{title: "Treino A"}}} = Feed.create_post(ana, attrs)
  end
end
