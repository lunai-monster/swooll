defmodule SwoollWeb.I18nTest do
  use SwoollWeb.ConnCase
  import Swooll.Fixtures, except: [post: 1, post: 2]
  alias Swooll.{Gyms, Locale, Training}

  defp login_error(conn, language) do
    conn = conn |> put_req_header("accept-language", language) |> post("/api/v1/auth/login", %{})
    {json_response(conn, 401)["error"], get_resp_header(conn, "content-language")}
  end

  test "Accept-Language: preference, variants and default" do
    assert Locale.from_accept_language("fr-FR, es-MX;q=0.8, en;q=0.5") == "es"
    assert Locale.from_accept_language("en;q=0.3, pt;q=0.9") == "pt-BR"
    assert Locale.from_accept_language("pt;q=0, en-GB") == "en"
    assert Locale.from_accept_language("ja, *;q=junk") == nil
  end

  test "the message changes with the language; the code doesn't", %{conn: conn} do
    code = "invalid_credentials"

    assert {%{"code" => ^code, "message" => "Usuário ou senha incorretos."}, ["pt-BR"]} =
             login_error(conn, "pt-BR,pt;q=0.9")

    assert {%{"code" => ^code, "message" => "Usuario o contraseña incorrectos."}, ["es"]} =
             login_error(conn, "es-AR")

    assert {%{"code" => ^code, "message" => "Wrong username or password."}, ["en"]} =
             login_error(conn, "ja")
  end

  test "the account's preference beats the header", %{conn: conn} do
    {_, token} = user_with_token("ana")

    conn =
      conn
      |> put_req_header("authorization", "Bearer " <> token)
      |> put_req_header("accept-language", "en")

    conn |> patch("/api/v1/me", %{locale: "es"}) |> json_response(200)
    error = conn |> get("/api/v1/posts/x") |> json_response(404)
    assert error["error"]["message"] == "No encontrado."

    error = conn |> patch("/api/v1/me", %{locale: "xx"}) |> json_response(422)

    assert [%{"code" => "not_allowed", "params" => %{"allowed" => ["en", "pt-BR", "es"]}}] =
             error["error"]["fields"]["locale"]
  end

  test "lb round-trips exactly, PRs compare units, and sending both is refused" do
    ana = user("ana")
    supino = exercise()
    workout = workout(ana)

    add =
      &Training.add_set(
        ana,
        workout.id,
        Map.merge(%{"exercise_id" => supino.id, "reps" => 1}, &1)
      )

    for lb <- [2.5, 45, 135, 225, 317.5, 1000] do
      {:ok, set} = add.(%{"weight_lb" => lb})
      assert SwoollWeb.Serializer.render(set).weight_lb == lb * 1.0
    end

    assert {:ok, %{is_pr: false}} = add.(%{"weight_kg" => 453})
    assert {:ok, %{is_pr: true}} = add.(%{"weight_kg" => 454})
    assert {:error, %{valid?: false}} = add.(%{"weight_kg" => 1, "weight_lb" => 1})
    assert {:error, %{valid?: false}} = add.(%{"weight_lb" => "1e1000000000"})
  end

  test "exercises are found in any language, without accents" do
    exercise()
    for q <- ["bench", "SUPÍNO", "banca"], do: assert([_] = Training.list_exercises(%{"q" => q}))
    assert [] = Training.list_exercises(%{"q" => "%"})
  end

  test "gyms: country validation, country filter and accent-insensitive search" do
    ana = user("ana")
    gym(ana)
    berlin = %{"name" => "Kraftwerk", "city" => "Berlin", "country" => "DE"}
    {:ok, _} = Gyms.create_gym(ana, berlin)

    assert {:error, _} = Gyms.create_gym(ana, %{berlin | "country" => "XX"})
    assert [%{country: "BR"}] = Gyms.list_gyms(%{"q" => "sao paulo"}).entries
    assert [%{city: "Berlin"}] = Gyms.list_gyms(%{"country" => "de"}).entries
  end

  test "no translation is missing from the messages or the catalog" do
    ids = fn po -> MapSet.new(po.messages, &IO.iodata_to_binary(&1.msgid)) end

    for domain <- ["errors", "emails"], locale <- Locale.supported() -- ["en"] do
      {:ok, pot} = Expo.PO.parse_file("priv/gettext/#{domain}.pot")
      path = "priv/gettext/#{String.replace(locale, "-", "_")}/LC_MESSAGES/#{domain}.po"
      {:ok, po} = Expo.PO.parse_file(path)
      assert ids.(po) == ids.(pot)
      assert Enum.all?(po.messages, &(IO.iodata_to_binary(&1.msgstr) != ""))
    end

    Code.eval_file("priv/repo/seeds.exs")

    for exercise <- Swooll.Repo.all(Training.Exercise), locale <- Locale.supported() do
      assert exercise.names[locale] not in [nil, ""], "#{exercise.slug} lacks #{locale}"
    end
  end
end
