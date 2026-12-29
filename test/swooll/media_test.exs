defmodule Swooll.MediaTest do
  use Swooll.DataCase
  use Oban.Testing, repo: Swooll.Repo
  import Swooll.Fixtures
  alias Swooll.{Accounts, Chat, Events, FakeStorage, Feed, Floor, Media}
  alias Swooll.Media.{ProcessWorker, PurgeWorker}

  @gps_marker "SECRET-GPS-POSITION"

  setup do
    FakeStorage.reset()
    %{ana: user("ana")}
  end

  defp generate(name, args) do
    dir = Path.join(System.tmp_dir!(), "swooll-test-#{System.unique_integer([:positive])}")
    File.mkdir_p!(dir)
    on_exit(fn -> File.rm_rf!(dir) end)
    path = Path.join(dir, name)
    {_, 0} = System.cmd("ffmpeg", ~w(-v error -f lavfi -i) ++ args ++ [path])
    File.read!(path)
  end

  defp phone_photo do
    <<0xFF, 0xD8, rest::binary>> = generate("photo.jpg", ~w(testsrc=s=400x200 -frames:v 1))

    exif =
      <<"Exif", 0, 0, "MM", 42::16, 8::32, 1::16, 0x0112::16, 3::16, 1::32, 6::16, 0::16, 0::32>> <>
        @gps_marker

    <<0xFF, 0xD8, 0xFF, 0xE1, byte_size(exif) + 2::16, exif::binary, rest::binary>>
  end

  defp upload(user, data, content_type) do
    attrs = %{"content_type" => content_type, "byte_size" => byte_size(data), "alt" => "Gym"}
    {:ok, %{media: media}} = Media.create_upload(user, attrs)
    FakeStorage.put("uploads/#{media.id}", data)
    {:ok, media} = Media.complete_upload(user, media.id)
    media
  end

  defp process(user, data, content_type) do
    media = upload(user, data, content_type)
    :ok = perform_job(ProcessWorker, %{media_id: media.id})
    {:ok, media} = Media.fetch(user, media.id)
    media
  end

  defp photo(user), do: process(user, phone_photo(), "image/jpeg")

  test "a photo is turned upright, loses its metadata and is announced", %{ana: ana} do
    Events.subscribe("user:" <> ana.id)
    data = phone_photo()
    assert data =~ @gps_marker
    media = process(ana, data, "image/jpeg")

    assert %{status: :ready, width: 200, height: 400, duration_ms: nil} = media
    assert_received {:event, "media.ready", %{media: %{status: :ready}}}

    assert FakeStorage.keys() == [
             "media/#{media.id}/image.webp",
             "media/#{media.id}/thumbnail.webp"
           ]

    refute Enum.any?(FakeStorage.keys(), &(FakeStorage.get(&1) =~ @gps_marker))
  end

  test "a video becomes mp4 with a thumbnail and its duration", %{ana: ana} do
    data = generate("clip.mov", ~w(testsrc=s=321x241:d=1 -c:v mjpeg))
    media = process(ana, data, "video/quicktime")
    assert %{status: :ready, kind: :video, width: 320, height: 240} = media
    assert_in_delta media.duration_ms, 1000, 100
    assert "media/#{media.id}/thumbnail.webp" in FakeStorage.keys()
  end

  test "bad files fail for good, with a reason", %{ana: ana} do
    playlist = "#EXTM3U\n#EXTINF:1,\nfile:///etc/passwd\n"
    assert %{status: :failed, failure: "unsupported_format"} = process(ana, playlist, "video/mp4")
    broken = <<0xFF, 0xD8, 0xFF, "not really a photo">>
    assert %{status: :failed, failure: "unreadable_file"} = process(ana, broken, "image/jpeg")
    long = generate("long.mp4", ~w(color=s=32x32:d=70:r=1 -c:v mjpeg))
    assert %{status: :failed, failure: "video_too_long"} = process(ana, long, "video/mp4")
    assert FakeStorage.keys() == []
  end

  test "a storage outage is retried, then reported", %{ana: ana} do
    media = upload(ana, "x", "image/png")
    FakeStorage.reset()
    assert {:error, _} = perform_job(ProcessWorker, %{media_id: media.id})
    assert {:ok, %{status: :processing}} = Media.fetch(ana, media.id)
    assert :ok = perform_job(ProcessWorker, %{media_id: media.id}, attempt: 5)
    assert {:ok, %{failure: "processing_failed"}} = Media.fetch(ana, media.id)
  end

  test "completing requires the whole file and queues a single job", %{ana: ana} do
    attrs = %{"content_type" => "image/png", "byte_size" => 10}
    {:ok, %{media: %{id: id}}} = Media.create_upload(ana, attrs)
    assert {:error, :upload_incomplete} = Media.complete_upload(ana, id)
    FakeStorage.put("uploads/#{id}", "short")
    assert {:error, :upload_incomplete} = Media.complete_upload(ana, id)
    FakeStorage.put("uploads/#{id}", "0123456789")
    assert {:ok, %{status: :processing}} = Media.complete_upload(ana, id)
    assert {:ok, %{status: :processing}} = Media.complete_upload(ana, id)
    assert [_] = all_enqueued(worker: ProcessWorker)
    assert {:error, :not_found} = Media.complete_upload(user("bia"), id)
  end

  test "size, type and number of open uploads are limited", %{ana: ana} do
    create = &Media.create_upload(ana, %{"content_type" => &1, "byte_size" => &2})
    assert {:error, %Ecto.Changeset{}} = create.("image/svg+xml", 10)
    assert {:error, %Ecto.Changeset{}} = create.("image/png", 16 * 1024 * 1024)
    for _ <- 1..20, do: assert({:ok, _} = create.("image/png", 10))
    assert {:error, :too_many_uploads} = create.("image/png", 10)
  end

  test "a post keeps the media order, and each file belongs to one post", %{ana: ana} do
    [a, b] = [photo(ana), photo(ana)]
    {:ok, post} = Feed.create_post(ana, %{"media_ids" => [b.id, a.id]})
    {:ok, post} = Feed.fetch_post(ana, post.id)
    assert Enum.map(post.media, & &1.id) == [b.id, a.id]

    assert {:error, :media_unavailable} =
             Feed.create_post(ana, %{"body" => "again", "media_ids" => [a.id]})

    assert [_] = Feed.home(ana, %{}).entries
    assert {:error, :media_in_use} = Media.delete(ana, a.id)

    other = photo(user("bia"))

    assert {:error, :media_unavailable} =
             Feed.create_post(ana, %{"body" => "not mine", "media_ids" => [other.id]})
  end

  test "deleting the post or the account removes the files", %{ana: ana} do
    media = photo(ana)
    {:ok, post} = Feed.create_post(ana, %{"media_ids" => [media.id]})
    :ok = Feed.delete_post(ana, post.id)
    assert_enqueued(worker: PurgeWorker, args: %{media_id: media.id})
    :ok = perform_job(PurgeWorker, %{media_id: media.id})
    assert FakeStorage.keys() == []

    another = photo(ana)
    {:ok, _} = Accounts.delete_account(ana, password())
    assert_enqueued(worker: PurgeWorker, args: %{media_id: another.id})
  end

  test "orphans are removed after a day, but not the avatar", %{ana: ana} do
    avatar = photo(ana)
    orphan = photo(ana)
    recent = photo(ana)
    {:ok, ana} = Accounts.update_profile(ana, %{"avatar_media_id" => avatar.id})

    from(m in Media.Media, where: m.id != ^recent.id)
    |> Repo.update_all(set: [updated_at: DateTime.add(DateTime.utc_now(), -25, :hour)])

    assert Media.delete_orphans() == 1
    assert {:error, :not_found} = Media.fetch(ana, orphan.id)
    assert {:ok, _} = Media.fetch(ana, avatar.id)
    assert {:ok, _} = Media.fetch(ana, recent.id)
  end

  test "an avatar must be the person's own processed image", %{ana: ana} do
    bia = user("bia")
    media = photo(bia)
    assert {:error, _} = Accounts.update_profile(ana, %{"avatar_media_id" => media.id})
    assert {:ok, bia} = Accounts.update_profile(bia, %{"avatar_media_id" => media.id})
    assert SwoollWeb.Serializer.render(bia).avatar_url =~ "thumbnail.webp"
    assert {:error, :media_in_use} = Media.delete(bia, media.id)

    assert {:ok, %{avatar_media_id: nil}} =
             Accounts.update_profile(bia, %{"avatar_media_id" => nil})
  end

  test "media stays with a remark until its circle is gone", %{ana: ana} do
    {:ok, circle} = Floor.open_circle(ana, %{"title" => "Fotos"})
    photo = photo(ana)
    attrs = %{"media_ids" => [photo.id], "client_id" => Ecto.UUID.generate()}
    {:ok, %{body: nil, media: [_]}} = Floor.speak(ana, circle.id, attrs)
    {:ok, %{media: [%{id: id}]}} = Floor.speak(ana, circle.id, attrs)
    assert id == photo.id
    assert {:error, :media_in_use} = Media.delete(ana, photo.id)

    assert {:error, :media_unavailable} =
             Floor.speak(ana, circle.id, %{"media_ids" => [photo.id]})

    Repo.update_all(Media.Media, set: [updated_at: ~U[2020-01-01 00:00:00.000000Z]])
    assert Media.delete_orphans() == 0
    :ok = Floor.close_circle(ana, circle.id)
    assert_enqueued(worker: PurgeWorker, args: %{media_id: photo.id})
  end

  test "media travels in a message, once, and leaves with it", %{ana: ana} do
    bia = user("bia")
    chat = conversation(ana, [bia])
    photo = photo(ana)
    attrs = %{"media_ids" => [photo.id], "client_id" => Ecto.UUID.generate()}

    {:ok, message} = Chat.send_message(ana, chat.id, attrs)
    assert {nil, [%{id: id}]} = {message.body, message.media}
    assert id == photo.id
    {:ok, again} = Chat.send_message(ana, chat.id, attrs)
    assert {again.id, hd(again.media).id} == {message.id, photo.id}

    assert {:error, :media_unavailable} = Feed.create_post(ana, %{"media_ids" => [photo.id]})
    assert {:error, :media_in_use} = Media.delete(ana, photo.id)

    assert {:error, :media_unavailable} =
             Chat.send_message(ana, chat.id, %{"media_ids" => [photo.id]})

    assert {:error, %{errors: [body: _]}} = Chat.send_message(ana, chat.id, %{})
    assert [%{last_message: %{media: [_]}}] = Chat.list_conversations(bia, %{}).entries

    Repo.update_all(Media.Media, set: [updated_at: ~U[2020-01-01 00:00:00.000000Z]])
    assert Media.delete_orphans() == 0

    assert {:error, :not_found} = Chat.delete_message(bia, message.id)
    :ok = Chat.delete_message(ana, message.id)
    assert_enqueued(worker: PurgeWorker, args: %{media_id: photo.id})
    assert {:error, :not_found} = Media.fetch(ana, photo.id)
  end

  test "someone else's media can't be sent", %{ana: ana} do
    bia = user("bia")
    chat = conversation(ana, [bia])
    attrs = %{"body" => "x", "media_ids" => [photo(ana).id]}
    assert {:error, :media_unavailable} = Chat.send_message(bia, chat.id, attrs)
    assert Chat.list_messages(bia, chat.id, %{}) |> elem(1) |> Map.fetch!(:entries) == []
  end
end
