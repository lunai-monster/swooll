defmodule Swooll.Media do
  @moduledoc """
  Photos and videos.

  Files never pass through the API. The client asks for an upload, sends the bytes
  straight to object storage with a signed URL and then marks the upload complete. A
  background job validates and re-encodes the file, which drops metadata such as the GPS
  position phones embed in photos. Only the re-encoded files are ever served.
  """

  import Ecto.Query
  alias Swooll.Accounts.User
  alias Swooll.{Events, Repo, Storage}
  alias Swooll.Media.{Media, ProcessWorker, PurgeWorker, Transcoder}

  @upload_ttl 15 * 60
  @max_unfinished 20
  @orphan_hours 24

  ## Upload

  def create_upload(user, attrs) do
    with :ok <- check_unfinished(user),
         {:ok, media} <- %Media{user_id: user.id} |> Media.changeset(attrs) |> Repo.insert() do
      upload =
        Storage.presign_put(
          upload_key(media.id),
          media.content_type,
          media.byte_size,
          @upload_ttl
        )

      {:ok, %{media: media, upload: upload}}
    end
  end

  def fetch(user, id), do: Repo.fetch(from(m in Media, where: m.user_id == ^user.id), id)

  @doc "Queues processing once the file is in storage. Safe to call again."
  def complete_upload(user, id) do
    with {:ok, %{status: :pending} = media} <- fetch(user, id),
         :ok <- check_uploaded(media) do
      Repo.transact(fn ->
        pending = from m in Media, where: m.id == ^media.id and m.status == :pending
        {count, _} = Repo.update_all(pending, set: [status: :processing, updated_at: now()])
        if count == 1, do: Oban.insert!(ProcessWorker.new(%{media_id: media.id}))
        {:ok, %{media | status: :processing}}
      end)
    end
  end

  def delete(user, id) do
    with {:ok, media} <- fetch(user, id),
         :ok <- check_unused(user, media) do
      unused = from m in Media, where: m.id == ^media.id and is_nil(m.post_id)

      Repo.transact(fn ->
        case Repo.delete_all(unused) do
          {1, _} -> {:ok, purge([media.id])}
          {0, _} -> {:error, :media_in_use}
        end
      end)
      |> case do
        {:ok, _} -> :ok
        error -> error
      end
    end
  end

  ## Usage by other contexts

  @doc """
  Attaches media to a post, keeping the given order. Run it inside the transaction that
  creates the post: each item is claimed once, so two posts can't share the same file.
  """
  def attach(_user, [], _post_id), do: {:ok, []}

  def attach(user, ids, post_id) do
    ids
    |> Enum.with_index()
    |> Enum.reduce_while({:ok, []}, fn {id, position}, {:ok, attached} ->
      free =
        from m in Media,
          where: m.id == ^id and m.user_id == ^user.id,
          where: m.status == :ready and is_nil(m.post_id),
          select: m

      case Repo.update_all(free, set: [post_id: post_id, position: position]) do
        {1, [media]} -> {:cont, {:ok, attached ++ [media]}}
        {0, _} -> {:halt, {:error, :media_unavailable}}
      end
    end)
  end

  @doc "Whether `id` is a processed image owned by `user`, and so usable as an avatar."
  def avatar?(user_id, id) do
    Repo.exists?(
      from m in Media,
        where: m.id == ^id and m.user_id == ^user_id,
        where: m.kind == :image and m.status == :ready
    )
  end

  def ids_of_post(post_id),
    do: Repo.all(from m in Media, where: m.post_id == ^post_id, select: m.id)

  def ids_of_user(user_id),
    do: Repo.all(from m in Media, where: m.user_id == ^user_id, select: m.id)

  @doc "Queues removal of the stored files. Call it in the transaction that deletes the rows."
  def purge(ids), do: Enum.each(ids, &Oban.insert!(PurgeWorker.new(%{media_id: &1})))

  ## URLs

  def url(%Media{status: :ready} = media), do: Storage.presign_get(main_key(media.id, media.kind))
  def url(%Media{}), do: nil

  def thumbnail_url(%Media{status: :ready, id: id}), do: thumbnail_url(id)
  def thumbnail_url(id) when is_binary(id), do: Storage.presign_get(thumbnail_key(id))
  def thumbnail_url(_), do: nil

  ## Background work

  @doc "Validates and re-encodes an upload. Returns `{:error, _}` only when worth retrying."
  def process(id) do
    case Repo.get(Media, id) do
      %Media{status: :processing} = media ->
        with_tmp_dir(fn dir -> media |> transcode(dir) |> finish(media) end)

      _ ->
        :ok
    end
  end

  def fail(id, reason) do
    processing = from m in Media, where: m.id == ^id and m.status == :processing, select: m
    set = [status: :failed, failure: to_string(reason), updated_at: now()]

    with {1, [media]} <- Repo.update_all(processing, set: set) do
      Storage.delete([upload_key(id)])
      Events.broadcast("user:" <> media.user_id, "media.failed", %{media: media})
    end

    :ok
  end

  def delete_files(id) do
    Storage.delete([
      upload_key(id),
      main_key(id, :image),
      main_key(id, :video),
      thumbnail_key(id)
    ])
  end

  @doc "Removes uploads that were abandoned or lost their post, sparing current avatars."
  def delete_orphans do
    limit = DateTime.add(now(), -@orphan_hours, :hour)
    avatars = from u in User, where: not is_nil(u.avatar_media_id), select: u.avatar_media_id

    orphans =
      from m in Media,
        where: is_nil(m.post_id) and m.updated_at < ^limit,
        where: m.id not in subquery(avatars),
        select: m.id

    {:ok, count} =
      Repo.transact(fn ->
        {count, ids} = Repo.delete_all(orphans)
        purge(ids)
        {:ok, count}
      end)

    count
  end

  defp transcode(media, dir) do
    source = Path.join(dir, "source")

    with :ok <- Storage.download(upload_key(media.id), source),
         {:ok, result} <- Transcoder.run(media.kind, source, dir),
         :ok <- Storage.upload(main_key(media.id, media.kind), result.main, result.content_type),
         :ok <- Storage.upload(thumbnail_key(media.id), result.thumbnail, "image/webp") do
      {:ok, Map.take(result, [:width, :height, :duration_ms])}
    end
  end

  defp finish({:ok, info}, media) do
    processing = from m in Media, where: m.id == ^media.id and m.status == :processing, select: m
    set = [status: :ready, updated_at: now()] ++ Map.to_list(info)

    case Repo.update_all(processing, set: set) do
      {1, [media]} ->
        Storage.delete([upload_key(media.id)])
        Events.broadcast("user:" <> media.user_id, "media.ready", %{media: media})
        :ok

      # Deleted while it was being processed: don't leave files behind.
      {0, _} ->
        delete_files(media.id)
    end
  end

  defp finish({:invalid, reason}, media), do: fail(media.id, reason)
  defp finish({:error, _} = error, _media), do: error

  defp with_tmp_dir(fun) do
    dir = Path.join(System.tmp_dir!(), "swooll-" <> Ecto.UUID.generate())
    File.mkdir_p!(dir)

    try do
      fun.(dir)
    after
      File.rm_rf!(dir)
    end
  end

  defp check_unfinished(user) do
    unfinished =
      from m in Media, where: m.user_id == ^user.id and m.status in [:pending, :processing]

    if Repo.aggregate(unfinished, :count) < @max_unfinished,
      do: :ok,
      else: {:error, :too_many_uploads}
  end

  defp check_uploaded(media) do
    case Storage.size(upload_key(media.id)) do
      {:ok, size} when size == media.byte_size -> :ok
      _ -> {:error, :upload_incomplete}
    end
  end

  defp check_unused(user, media) do
    avatar? =
      Repo.exists?(from u in User, where: u.id == ^user.id and u.avatar_media_id == ^media.id)

    if media.post_id || avatar?, do: {:error, :media_in_use}, else: :ok
  end

  defp upload_key(id), do: "uploads/#{id}"
  defp main_key(id, :image), do: "media/#{id}/image.webp"
  defp main_key(id, :video), do: "media/#{id}/video.mp4"
  defp thumbnail_key(id), do: "media/#{id}/thumbnail.webp"

  defp now, do: DateTime.utc_now()
end
