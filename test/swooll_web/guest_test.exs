defmodule SwoollWeb.GuestTest do
  use SwoollWeb.ConnCase
  import Swooll.Fixtures, except: [post: 1, post: 2]
  alias Swooll.{Accounts, Fixtures}

  test "a visitor reads only what is public", %{conn: conn} do
    ana = user("ana")
    shown = workout(ana, %{"visibility" => "public"})
    set(ana, shown, exercise(), 80)
    {:ok, _} = Swooll.Training.finish_workout(ana, shown.id)
    hidden = workout(ana)
    open = Fixtures.post(ana)
    closed = Fixtures.post(ana, %{"visibility" => "followers"})
    private = Fixtures.post(ana, %{"visibility" => "private"})

    body = conn |> get("/api/v1/users/ana") |> json_response(200)
    assert %{"username" => "ana", "followed_by_me" => false} = body["data"]
    refute Map.has_key?(body["data"], "email")

    body = conn |> get("/api/v1/users/ana/posts") |> json_response(200)
    assert Enum.map(body["data"], & &1["id"]) == [open.id]
    body = conn |> get("/api/v1/users/ana/workouts") |> json_response(200)
    assert [%{"title" => "Treino A"}] = body["data"]
    assert conn |> get("/api/v1/workouts/#{shown.id}") |> json_response(200)
    assert conn |> get("/api/v1/users/ana/records") |> json_response(200)
    assert conn |> get("/api/v1/posts/#{open.id}") |> json_response(200)
    assert conn |> get("/api/v1/posts/#{open.id}/comments") |> json_response(200)

    for path <- ["posts/#{closed.id}", "posts/#{private.id}", "workouts/#{hidden.id}"],
        do: assert(conn |> get("/api/v1/" <> path) |> json_response(404))

    for path <- ~w(me feed explore users live conversations users/ana/followers),
        do: assert(conn |> get("/api/v1/" <> path) |> json_response(401))

    assert conn |> put("/api/v1/posts/#{open.id}/respect") |> json_response(401)
    stale = put_req_header(conn, "authorization", "Bearer nope")
    assert stale |> get("/api/v1/users/ana") |> json_response(401)
  end

  test "suspended accounts disappear for visitors", %{conn: conn} do
    ana = user("ana")
    post = Fixtures.post(ana)
    Accounts.suspend(ana, nil)

    assert conn |> get("/api/v1/users/ana") |> json_response(404)
    assert conn |> get("/api/v1/posts/#{post.id}") |> json_response(404)
  end

  test "a socket pass opens the socket until the session ends", %{conn: conn} do
    {_, token} = user_with_token("ana")
    authed = put_req_header(conn, "authorization", "Bearer " <> token)

    assert %{"token" => pass, "expires_in" => 60} =
             json_response(post(authed, "/api/v1/auth/socket"), 201)["data"]

    connect = &SwoollWeb.UserSocket.connect(%{}, %Phoenix.Socket{}, %{auth_token: &1})
    assert {:ok, %{assigns: %{current_user: %{username: "ana"}}}} = connect.(pass)
    assert {:ok, _} = connect.(token)
    assert pass |> String.reverse() |> connect.() == :error

    assert authed |> delete("/api/v1/auth/session") |> response(204)
    assert connect.(pass) == :error
  end
end
