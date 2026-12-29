defmodule Swooll.Exports do
  import Ecto.Query
  alias Swooll.{Accounts, Events, RateLimiter, Repo, Storage}
  alias Swooll.Exports.{Archive, BuildWorker, Export}

  @days 7

  def request(user, password) do
    with :ok <- RateLimiter.hit({:export, user.id}, 10, :timer.hours(1)),
         :ok <- Accounts.verify_password(user, password) do
      Repo.transact(fn -> {:ok, current(user) || start(user)} end)
    end
  end

  def fetch(user) do
    case Repo.one(active(user)) do
      nil -> {:error, :not_found}
      export -> {:ok, export}
    end
  end

  def url(%Export{status: :ready} = export), do: Storage.presign_get(key(export.id))
  def url(%Export{}), do: nil

  def build(id) do
    case Repo.get(Export, id) do
      %Export{status: :processing} = export -> write(Repo.preload(export, :user))
      _ -> :ok
    end
  end

  def fail(id) do
    close(id, :failed, "export.failed")
    :ok
  end

  def purge(user) do
    ids = Repo.all(from e in Export, where: e.user_id == ^user.id, select: e.id)
    delete_files(ids)
  end

  def delete_expired do
    {:ok, count} =
      Repo.transact(fn ->
        {count, ids} =
          Repo.delete_all(
            from e in Export, where: e.expires_at <= ^DateTime.utc_now(), select: e.id
          )

        delete_files(ids)
        {:ok, count}
      end)

    count
  end

  defp current(user) do
    stale = DateTime.add(DateTime.utc_now(), -1, :hour)

    Repo.one(
      from e in active(user),
        where: e.status == :ready or (e.status == :processing and e.created_at > ^stale)
    )
  end

  defp active(user) do
    from e in Export, where: e.user_id == ^user.id and e.expires_at > ^DateTime.utc_now()
  end

  defp start(user) do
    purge(user)
    Repo.delete_all(from e in Export, where: e.user_id == ^user.id)

    export =
      Repo.insert!(%Export{
        user_id: user.id,
        expires_at: DateTime.add(DateTime.utc_now(), @days, :day)
      })

    Oban.insert!(BuildWorker.new(%{export_id: export.id}))
    export
  end

  defp write(export) do
    path = Path.join(System.tmp_dir!(), "swooll-export-" <> Ecto.UUID.generate())
    data = Archive.collect(export.user, @days * 86_400)

    try do
      File.write!(path, Jason.encode_to_iodata!(data, pretty: true))

      with :ok <- Storage.upload(key(export.id), path, "application/json") do
        if close(export.id, :ready, "export.ready") == 0, do: delete_files([export.id])
        :ok
      end
    after
      File.rm(path)
    end
  end

  defp close(id, status, event) do
    processing = from e in Export, where: e.id == ^id and e.status == :processing, select: e

    {count, exports} =
      Repo.update_all(processing, set: [status: status, updated_at: DateTime.utc_now()])

    for export <- exports,
        do: Events.broadcast("user:" <> export.user_id, event, %{export: export})

    count
  end

  defp delete_files([]), do: :ok

  defp delete_files(ids) do
    Oban.insert!(Storage.DeleteWorker.new(%{keys: Enum.map(ids, &key/1)}))
    :ok
  end

  defp key(id), do: "exports/#{id}.json"
end
