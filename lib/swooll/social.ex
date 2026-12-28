defmodule Swooll.Social do
  @moduledoc """
  The social graph and the app's single visibility rule.

  Blocks work both ways: neither person sees the other.
  """

  import Ecto.Query
  alias Swooll.{Events, Notifications, Page, Repo}
  alias Swooll.Accounts.User
  alias Swooll.Social.{Block, Follow}

  ## Visibility

  @doc "Narrows a query of resources with `user_id` and `visibility` to what `viewer` may see."
  def visible(query, viewer) do
    from q in query,
      where:
        q.user_id == ^viewer.id or
          (q.user_id not in subquery(hidden_ids(viewer.id)) and
             (q.visibility == "public" or
                (q.visibility == "followers" and
                   q.user_id in subquery(following_ids(viewer.id)))))
  end

  @doc "Query for the ids of everyone who blocked or was blocked by `user_id`."
  def hidden_ids(user_id) do
    from b in Block,
      where: b.blocker_id == ^user_id or b.blocked_id == ^user_id,
      select:
        fragment(
          "CASE WHEN ? = ? THEN ? ELSE ? END",
          b.blocker_id,
          type(^user_id, Ecto.UUID),
          b.blocked_id,
          b.blocker_id
        )
  end

  def following_ids(user_id) do
    from f in Follow, where: f.follower_id == ^user_id, select: f.followed_id
  end

  @doc "Snapshot of the relations, kept in memory by channels to filter events."
  def relations(user_id) do
    hidden =
      Repo.all(
        from b in Block,
          where: b.blocker_id == ^user_id or b.blocked_id == ^user_id,
          select: {b.blocker_id, b.blocked_id}
      )

    %{
      following: user_id |> following_ids() |> Repo.all() |> MapSet.new(),
      hidden: MapSet.new(hidden, fn {a, b} -> if a == user_id, do: b, else: a end)
    }
  end

  def blocked_between?(a, b) do
    Repo.exists?(
      from x in Block,
        where:
          (x.blocker_id == ^a and x.blocked_id == ^b) or
            (x.blocker_id == ^b and x.blocked_id == ^a)
    )
  end

  ## Follow

  def follow(%User{id: id}, %User{id: id}), do: {:error, :cannot_target_self}

  def follow(user, target) do
    follow = %Follow{follower_id: user.id, followed_id: target.id}

    # On conflict (already following) no row comes back: don't announce it twice.
    {inserted, _} =
      Repo.insert_all(Follow, [row(follow)], on_conflict: :nothing)

    if inserted == 1 do
      Events.relations_changed([user.id])
      Notifications.notify(target.id, user, "follow")
    end

    :ok
  end

  def unfollow(user, target) do
    delete_follows(
      from f in Follow, where: f.follower_id == ^user.id and f.followed_id == ^target.id
    )

    Events.relations_changed([user.id])
    :ok
  end

  def list_followers(viewer, user, params) do
    from(f in Follow,
      where: f.followed_id == ^user.id,
      where: f.follower_id not in subquery(hidden_ids(viewer.id)),
      preload: :follower
    )
    |> Page.paginate(params)
    |> Page.map(& &1.follower)
  end

  def list_following(viewer, user, params) do
    from(f in Follow,
      where: f.follower_id == ^user.id,
      where: f.followed_id not in subquery(hidden_ids(viewer.id)),
      preload: :followed
    )
    |> Page.paginate(params)
    |> Page.map(& &1.followed)
  end

  def profile_stats(viewer, user) do
    %{
      followers_count:
        Repo.aggregate(from(f in Follow, where: f.followed_id == ^user.id), :count),
      following_count:
        Repo.aggregate(from(f in Follow, where: f.follower_id == ^user.id), :count),
      followed_by_me: following?(viewer.id, user.id),
      follows_me: following?(user.id, viewer.id)
    }
  end

  def following?(follower_id, followed_id) do
    Repo.exists?(
      from f in Follow, where: f.follower_id == ^follower_id and f.followed_id == ^followed_id
    )
  end

  ## Block

  def block(%User{id: id}, %User{id: id}), do: {:error, :cannot_target_self}

  def block(user, target) do
    {:ok, _} =
      Repo.transact(fn ->
        block = %Block{blocker_id: user.id, blocked_id: target.id}
        Repo.insert_all(Block, [row(block)], on_conflict: :nothing)

        delete_follows(
          from f in Follow,
            where:
              (f.follower_id == ^user.id and f.followed_id == ^target.id) or
                (f.follower_id == ^target.id and f.followed_id == ^user.id)
        )

        {:ok, :blocked}
      end)

    Events.relations_changed([user.id, target.id])
    :ok
  end

  @doc "Takes a username because the blocked profile is no longer visible."
  def unblock(user, username) do
    case Repo.get_by(User, username: username) do
      nil ->
        :ok

      target ->
        Repo.delete_all(
          from b in Block, where: b.blocker_id == ^user.id and b.blocked_id == ^target.id
        )

        Events.relations_changed([user.id, target.id])
    end

    :ok
  end

  def list_blocked(user, params) do
    from(b in Block, where: b.blocker_id == ^user.id, preload: :blocked)
    |> Page.paginate(params)
    |> Page.map(& &1.blocked)
  end

  defp delete_follows(query), do: Repo.delete_all(query)

  defp row(struct) do
    struct
    |> Map.from_struct()
    |> Map.filter(fn {_, value} -> is_binary(value) end)
    |> Map.merge(%{
      id: Ecto.UUID.generate(version: 7, precision: :monotonic),
      created_at: DateTime.utc_now()
    })
  end
end
