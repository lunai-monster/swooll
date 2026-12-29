defmodule SwoollWeb.APITest do
  use SwoollWeb.ConnCase
  import Swooll.Fixtures, except: [post: 1, post: 2]

  defp as(conn, token), do: put_req_header(conn, "authorization", "Bearer " <> token)

  test "sign up, log in by email, profile and log out", %{conn: conn} do
    params = %{username: "Ana", email: "Ana@Example.com", name: "Ana", password: password()}
    params = Map.merge(params, %{birth_date: "1995-03-15", accept_terms: true})
    body = conn |> post("/api/v1/auth/register", params) |> json_response(201)
    assert %{"data" => %{"token" => _, "user" => %{"username" => "ana"}}} = body

    login = %{login: "ana@example.com", password: password()}
    body = conn |> post("/api/v1/auth/login", login) |> json_response(200)
    token = body["data"]["token"]

    assert %{"data" => %{"email" => "ana@example.com"} = me} =
             conn |> as(token) |> get("/api/v1/me") |> json_response(200)

    refute Map.has_key?(me, "password_hash")
    assert conn |> as(token) |> delete("/api/v1/auth/session") |> response(204)
    assert conn |> as(token) |> get("/api/v1/me") |> json_response(401)
  end

  test "errors share one format", %{conn: conn} do
    body = conn |> post("/api/v1/auth/register", %{username: "x"}) |> json_response(422)
    assert %{"error" => %{"code" => "validation_failed", "fields" => fields}} = body
    assert [%{"code" => "required", "message" => "is required"}] = fields["email"]

    assert %{"error" => %{"code" => "invalid_credentials"}} =
             conn |> post("/api/v1/auth/login", %{login: %{}}) |> json_response(401)

    {_, token} = user_with_token("ana")

    for path <- ["/api/v1/posts/not-a-uuid", "/api/v1/users/nobody"] do
      assert %{"error" => %{"code" => "not_found"}} =
               conn |> as(token) |> get(path) |> json_response(404)
    end
  end

  test "emails are never shown to other people", %{conn: conn} do
    user("bia")
    {_, token} = user_with_token("ana")
    body = conn |> as(token) |> get("/api/v1/users/bia") |> response(200)
    refute body =~ "example.com"
  end

  test "a whole workout, up to its post in the feed", %{conn: conn} do
    exercise = exercise()
    {_, token} = user_with_token("ana")
    conn = as(conn, token)

    w = conn |> post("/api/v1/workouts", %{title: "Peito"}) |> json_response(201)
    id = w["data"]["id"]
    set = %{exercise_id: exercise.id, weight_kg: 80.5, reps: 10}
    s = conn |> post("/api/v1/workouts/#{id}/sets", set) |> json_response(201)
    assert s["data"]["weight_kg"] == 80.5

    done = conn |> post("/api/v1/workouts/#{id}/finish") |> json_response(200)
    assert %{"live" => false, "volume_kg" => 805.0, "sets_count" => 1} = done["data"]

    conn |> post("/api/v1/posts", %{workout_id: id, body: "Done!"}) |> json_response(201)
    feed = conn |> get("/api/v1/feed") |> json_response(200)
    assert [%{"workout" => %{"id" => ^id}}] = feed["data"]
    assert feed["meta"] == %{"next_cursor" => nil}
  end

  test "changing the password revokes other sessions; deleting the account needs it", %{
    conn: conn
  } do
    {ana, token} = user_with_token("ana")
    {:ok, {_, other}} = Swooll.Accounts.login("ana", password())
    params = %{current_password: password(), password: "another-good-password"}

    assert conn |> as(token) |> put("/api/v1/me/password", params) |> response(204)
    assert conn |> as(other) |> get("/api/v1/me") |> json_response(401)

    assert conn |> as(token) |> delete("/api/v1/me", %{password: "wrong"}) |> json_response(401)

    assert conn
           |> as(token)
           |> delete("/api/v1/me", %{password: "another-good-password"})
           |> response(204)

    refute Swooll.Repo.get(Swooll.Accounts.User, ana.id)
  end

  test "an unconfirmed email can't upload, create gyms or open conversations", %{conn: conn} do
    {ana, token} = user_with_token("ana")

    for path <- ["media", "gyms", "conversations"] do
      body = conn |> as(token) |> post("/api/v1/" <> path, %{}) |> json_response(403)
      assert body["error"]["code"] == "email_unconfirmed"
    end

    code = Swooll.Accounts.EmailCode.issue(ana.id, :confirm_email, ana.email)
    body = conn |> as(token) |> put("/api/v1/me/email/confirmation", %{code: code})
    assert json_response(body, 200)["data"]["email_confirmed"]
    gym = %{name: "Iron", city: "Berlin", country: "DE"}
    assert conn |> as(token) |> post("/api/v1/gyms", gym) |> json_response(201)
  end

  test "resetting the password over HTTP", %{conn: conn} do
    {ana, token} = user_with_token("ana")
    assert conn |> post("/api/v1/auth/password/code", %{email: "x@y.zz"}) |> response(202)
    code = Swooll.Accounts.EmailCode.issue(ana.id, :reset_password, ana.email)
    params = %{email: ana.email, code: code, password: "another-good-password"}
    assert conn |> put("/api/v1/auth/password", params) |> response(204)
    assert conn |> as(token) |> get("/api/v1/me") |> json_response(401)
  end

  test "only moderators pin a circle", %{conn: conn} do
    {_, token} = user_with_token("mod")
    params = %{title: "Regras da casa", topic: "start"}
    circle = conn |> as(token) |> post("/api/v1/circles", params) |> json_response(201)
    path = "/api/v1/moderation/circles/" <> circle["data"]["id"] <> "/pin"
    assert conn |> as(token) |> put(path) |> json_response(403)
    {:ok, _} = Swooll.Accounts.set_role("mod", :moderator)
    assert conn |> as(token) |> put(path) |> response(204)
    list = conn |> as(token) |> get("/api/v1/circles?topic=start") |> json_response(200)
    assert [%{"pinned" => true, "topic" => "start"}] = list["data"]
  end

  test "moderation is for moderators, and reporters stay anonymous to others", %{conn: conn} do
    {ana, _} = user_with_token("ana")
    {_, token} = user_with_token("bia")
    {_, mod} = user_with_token("mod")
    params = %{target_kind: "user", target_id: ana.id, reason: "spam"}

    receipt = conn |> as(token) |> post("/api/v1/reports", params) |> json_response(201)
    refute Map.has_key?(receipt["data"], "note")
    path = "/api/v1/moderation/reports"
    assert conn |> as(mod) |> get(path) |> json_response(403)

    {:ok, _} = Swooll.Accounts.set_role("mod", :moderator)
    assert %{"data" => [report]} = conn |> as(mod) |> get(path) |> json_response(200)
    assert report["reporter"]["username"] == "bia"

    params = %{action: "suspend_user", days: 3}
    path = path <> "/" <> report["id"] <> "/resolution"
    assert conn |> as(mod) |> put(path, params) |> json_response(200)
    login = %{login: "ana", password: password()}
    body = conn |> post("/api/v1/auth/login", login) |> json_response(403)
    assert body["error"]["code"] == "account_suspended"

    path = "/api/v1/moderation/users/ana/suspension"
    assert conn |> as(mod) |> delete(path) |> response(204)
    assert conn |> post("/api/v1/auth/login", login) |> json_response(200)
  end

  test "signing up takes the minimum age and the terms", %{conn: conn} do
    assert %{"data" => %{"min_age" => 16, "terms_version" => version}} =
             conn |> get("/api/v1/legal") |> json_response(200)

    params = %{username: "teen", email: "teen@example.com", name: "Teen", password: password()}
    today = Date.utc_today()
    signup = &post(conn, "/api/v1/auth/register", Map.merge(params, &1))
    code = &json_response(&1, 422)["error"]["fields"][&2]

    almost = today |> Date.shift(year: -16) |> Date.add(1)

    assert [%{"code" => "too_young", "params" => %{"min_age" => 16}}] =
             %{birth_date: almost, accept_terms: true} |> signup.() |> code.("birth_date")

    future = Date.add(today, 1)

    assert [%{"code" => "invalid"}] =
             %{birth_date: future, accept_terms: true} |> signup.() |> code.("birth_date")

    exact = Date.shift(today, year: -16)

    assert [%{"code" => "not_accepted"}] =
             %{birth_date: exact} |> signup.() |> code.("accept_terms")

    assert [%{"code" => "not_accepted"}] =
             %{birth_date: exact, accept_terms: false} |> signup.() |> code.("accept_terms")

    body = %{birth_date: exact, accept_terms: true} |> signup.() |> json_response(201)
    assert body["data"]["user"]["terms_accepted"]
    token = body["data"]["token"]

    Swooll.Repo.update_all(Swooll.Accounts.User, set: [terms_version: "old"])
    body = conn |> as(token) |> get("/api/v1/me") |> json_response(200)
    refute body["data"]["terms_accepted"]
    assert conn |> as(token) |> put("/api/v1/me/terms") |> json_response(200)
    assert Swooll.Repo.get_by(Swooll.Accounts.User, username: "teen").terms_version == version
  end

  test "exporting takes the password", %{conn: conn} do
    {_, token} = user_with_token("ana")
    assert conn |> as(token) |> get("/api/v1/me/export") |> json_response(404)
    assert conn |> as(token) |> post("/api/v1/me/export", %{}) |> json_response(401)
    params = %{current_password: password()}
    body = conn |> as(token) |> post("/api/v1/me/export", params) |> json_response(201)
    assert %{"status" => "processing", "url" => nil} = body["data"]
    assert conn |> as(token) |> get("/api/v1/me/export") |> json_response(200) == body
  end
end
