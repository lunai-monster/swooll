defmodule SwoollWeb.UserController do
  use SwoollWeb, :controller
  alias Swooll.{Accounts, Feed, Social, Training}

  def index(conn, params), do: ok(conn, Accounts.search_users(me(conn), params))

  def show(conn, params) do
    with_user(conn, params, fn user ->
      ok(conn, Serializer.profile(user, Social.profile_stats(me(conn), user)))
    end)
  end

  def posts(conn, params),
    do: with_user(conn, params, &ok(conn, Feed.user_posts(me(conn), &1, params)))

  def workouts(conn, params),
    do: with_user(conn, params, &ok(conn, Training.list_workouts(me(conn), &1, params)))

  def records(conn, params),
    do: with_user(conn, params, &ok(conn, Training.personal_records(me(conn), &1)))

  def followers(conn, params),
    do: with_user(conn, params, &ok(conn, Social.list_followers(me(conn), &1, params)))

  def following(conn, params),
    do: with_user(conn, params, &ok(conn, Social.list_following(me(conn), &1, params)))

  def follow(conn, params), do: relate(conn, params, &Social.follow/2)
  def unfollow(conn, params), do: relate(conn, params, &Social.unfollow/2)
  def block(conn, params), do: relate(conn, params, &Social.block/2)

  def unblock(conn, %{"username" => username}) do
    :ok = Social.unblock(me(conn), username)
    no_content(conn)
  end

  defp relate(conn, params, action) do
    with_user(conn, params, fn user ->
      with :ok <- action.(me(conn), user), do: no_content(conn)
    end)
  end

  defp with_user(conn, %{"username" => username}, fun) do
    with {:ok, user} <- Accounts.fetch_user(me(conn), username), do: fun.(user)
  end
end
