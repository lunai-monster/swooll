defmodule Swooll.FakeStorage do
  @behaviour Swooll.Storage
  @table __MODULE__

  def setup, do: :ets.new(@table, [:named_table, :public])
  def reset, do: :ets.delete_all_objects(@table)
  def put(key, data), do: :ets.insert(@table, {key, data})
  def get(key), do: with([{_, data}] <- :ets.lookup(@table, key), do: data)
  def keys, do: @table |> :ets.tab2list() |> Enum.map(&elem(&1, 0)) |> Enum.sort()

  @impl true
  def presign_put(key, content_type, _size, ttl) do
    %{
      method: "PUT",
      url: "https://storage.test/#{key}",
      headers: %{"content-type" => content_type},
      expires_at: DateTime.add(DateTime.utc_now(:second), ttl)
    }
  end

  @impl true
  def presign_get(key), do: "https://storage.test/#{key}?signed"

  @impl true
  def presign_get(key, ttl), do: "https://storage.test/#{key}?signed=#{ttl}"

  @impl true
  def size(key) do
    case get(key) do
      [] -> {:error, :not_found}
      data -> {:ok, byte_size(data)}
    end
  end

  @impl true
  def download(key, path) do
    case get(key) do
      [] -> {:error, :not_found}
      data -> File.write(path, data)
    end
  end

  @impl true
  def upload(key, path, _content_type) do
    put(key, File.read!(path))
    :ok
  end

  @impl true
  def delete(keys) do
    Enum.each(keys, &:ets.delete(@table, &1))
  end
end
