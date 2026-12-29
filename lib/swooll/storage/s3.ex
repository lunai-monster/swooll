defmodule Swooll.Storage.S3 do
  @behaviour Swooll.Storage

  @window_seconds 3600

  @impl true
  def presign_put(key, content_type, byte_size, ttl) do
    headers = [{"content-type", content_type}, {"content-length", to_string(byte_size)}]

    %{
      method: "PUT",
      url: presign(:put, key, expires_in: ttl, headers: headers),
      headers: %{"content-type" => content_type},
      expires_at: DateTime.add(DateTime.utc_now(:second), ttl, :second)
    }
  end

  @impl true
  def presign_get(key) do
    now = System.system_time(:second)
    start = DateTime.from_unix!(now - rem(now, @window_seconds))
    presign(:get, key, expires_in: 2 * @window_seconds, start_datetime: start)
  end

  @impl true
  def presign_get(key, ttl), do: presign(:get, key, expires_in: ttl)

  @impl true
  def size(key) do
    with {:ok, %{headers: headers}} <- bucket() |> ExAws.S3.head_object(key) |> ExAws.request() do
      Enum.find_value(headers, {:error, :no_content_length}, fn {name, value} ->
        if String.downcase(name) == "content-length",
          do: {:ok, value |> List.wrap() |> hd() |> String.to_integer()}
      end)
    end
  end

  @impl true
  def download(key, path) do
    :get |> presign(key, expires_in: 600) |> Req.get(into: File.stream!(path)) |> check()
  end

  @impl true
  def upload(key, path, content_type) do
    headers = [
      {"content-type", content_type},
      {"content-length", to_string(File.stat!(path).size)},
      {"cache-control", "private, max-age=31536000, immutable"}
    ]

    :put
    |> presign(key, expires_in: 600)
    |> Req.put(body: File.stream!(path, 65_536), headers: headers)
    |> check()
  end

  @impl true
  def delete(keys) do
    Enum.reduce_while(keys, :ok, fn key, :ok ->
      case bucket() |> ExAws.S3.delete_object(key) |> ExAws.request() do
        {:ok, _} -> {:cont, :ok}
        {:error, reason} -> {:halt, {:error, reason}}
      end
    end)
  end

  defp presign(method, key, opts) do
    {:ok, url} = :s3 |> ExAws.Config.new() |> ExAws.S3.presigned_url(method, bucket(), key, opts)
    url
  end

  defp check({:ok, %{status: status}}) when status in 200..299, do: :ok
  defp check({:ok, %{status: status}}), do: {:error, {:storage_status, status}}
  defp check({:error, reason}), do: {:error, reason}

  defp bucket, do: Application.fetch_env!(:swooll, Swooll.Storage)[:bucket]
end
