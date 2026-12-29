defmodule Swooll.Storage do
  @type key :: String.t()

  @callback presign_put(
              key,
              content_type :: String.t(),
              byte_size :: pos_integer,
              ttl :: pos_integer
            ) ::
              %{method: String.t(), url: String.t(), headers: map, expires_at: DateTime.t()}
  @callback presign_get(key) :: String.t()
  @callback presign_get(key, ttl :: pos_integer) :: String.t()
  @callback size(key) :: {:ok, non_neg_integer} | {:error, term}
  @callback download(key, path :: Path.t()) :: :ok | {:error, term}
  @callback upload(key, path :: Path.t(), content_type :: String.t()) :: :ok | {:error, term}
  @callback delete([key]) :: :ok | {:error, term}

  def presign_put(key, content_type, byte_size, ttl),
    do: adapter().presign_put(key, content_type, byte_size, ttl)

  def presign_get(key), do: adapter().presign_get(key)
  def presign_get(key, ttl), do: adapter().presign_get(key, ttl)
  def size(key), do: adapter().size(key)
  def download(key, path), do: adapter().download(key, path)
  def upload(key, path, content_type), do: adapter().upload(key, path, content_type)
  def delete(keys), do: adapter().delete(keys)

  defp adapter, do: Application.fetch_env!(:swooll, __MODULE__)[:adapter]
end
