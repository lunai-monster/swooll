defmodule Swooll.ExportsTest do
  use Swooll.DataCase
  use Oban.Testing, repo: Swooll.Repo
  import Swooll.Fixtures
  alias Swooll.{Accounts, Chat, Events, Exports, FakeStorage, Feed, Media, Social}
  alias Swooll.Exports.{BuildWorker, Export}
  alias Swooll.Storage.DeleteWorker

  setup do
    FakeStorage.reset()
    %{ana: user("ana"), bia: user("bia")}
  end

  defp build(user) do
    {:ok, export} = Exports.request(user, password())
    :ok = perform_job(BuildWorker, %{export_id: export.id})
    export
  end

  defp file(export), do: FakeStorage.get("exports/#{export.id}.json")

  test "holds everything of the person and nothing private of others", %{ana: ana, bia: bia} do
    follow(ana, bia)
    post = post(ana, %{"body" => "mine"})
    workout = workout(ana)
    set(ana, workout, exercise(), "100.5")
    {:ok, _} = Feed.create_comment(bia, post.id, %{"body" => "from bia"})
    chat = conversation(ana, [bia])
    {:ok, _} = Chat.send_message(ana, chat.id, %{"body" => "hello"})
    {:ok, _} = Chat.send_message(bia, chat.id, %{"body" => "secret of bia"})

    media =
      Repo.insert!(%Media.Media{
        user_id: ana.id,
        kind: :image,
        status: :ready,
        content_type: "image/jpeg",
        byte_size: 1
      })

    Events.subscribe("user:" <> ana.id)
    export = build(ana)
    assert_received {:event, "export.ready", %{export: %{status: :ready}}}
    {:ok, ready} = Exports.fetch(ana)
    assert Exports.url(ready) =~ "exports/#{export.id}.json"

    json = file(export)
    data = Jason.decode!(json)
    assert %{"email" => "ana@example.com", "birth_date" => "1995-03-15"} = data["account"]
    assert data["following"] == ["bia"]
    assert [%{"body" => "mine"}] = data["posts"]
    assert [%{"body" => "hello"}] = data["messages"]

    assert [%{"sets" => [%{"exercise" => "bench-press", "weight_kg" => "100.5" <> _}]}] =
             data["workouts"]

    assert hd(data["media"])["url"] =~ "media/#{media.id}/image.webp?signed=604800"

    for leak <- ["secret of bia", "from bia", "bia@example.com", "password", "token"],
        do: refute(json =~ leak)
  end

  test "asking again returns the same export until it expires", %{ana: ana} do
    assert {:error, :invalid_credentials} = Exports.request(ana, "wrong")
    export = build(ana)
    assert {:ok, %{id: id, status: :ready}} = Exports.request(ana, password())
    assert id == export.id

    Repo.update_all(Export, set: [expires_at: DateTime.add(DateTime.utc_now(), -1)])
    assert {:error, :not_found} = Exports.fetch(ana)
    assert Exports.delete_expired() == 1
    key = "exports/#{export.id}.json"
    assert_enqueued(worker: DeleteWorker, args: %{keys: [key]})
    :ok = perform_job(DeleteWorker, %{keys: [key]})
    assert file(export) == []
  end

  test "a failed export can be asked for again", %{ana: ana} do
    {:ok, export} = Exports.request(ana, password())
    :ok = Exports.fail(export.id)
    {:ok, retry} = Exports.request(ana, password())
    assert retry.id != export.id
  end

  test "deleting the account deletes the export, even one in progress", %{ana: ana, bia: bia} do
    :ok = Social.block(bia, ana)
    export = build(ana)
    {:ok, _} = Accounts.delete_account(ana, password())
    assert_enqueued(worker: DeleteWorker, args: %{keys: ["exports/#{export.id}.json"]})
    assert :ok = perform_job(BuildWorker, %{export_id: export.id})
  end
end
