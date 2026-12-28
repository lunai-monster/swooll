defmodule Swooll.Media.PurgeWorker do
  use Oban.Worker, queue: :maintenance, max_attempts: 10

  @impl true
  def perform(%{args: %{"media_id" => id}}), do: Swooll.Media.delete_files(id)
end
