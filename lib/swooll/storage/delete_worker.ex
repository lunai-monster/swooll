defmodule Swooll.Storage.DeleteWorker do
  use Oban.Worker, queue: :maintenance, max_attempts: 10

  @impl true
  def perform(%{args: %{"keys" => keys}}), do: Swooll.Storage.delete(keys)
end
