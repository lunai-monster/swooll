defmodule Swooll.Exports.ExpireWorker do
  use Oban.Worker, queue: :maintenance, max_attempts: 3

  @impl true
  def perform(_job), do: {:ok, Swooll.Exports.delete_expired()}
end
