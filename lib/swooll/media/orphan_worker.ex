defmodule Swooll.Media.OrphanWorker do
  use Oban.Worker, queue: :maintenance, max_attempts: 3

  @impl true
  def perform(_job), do: {:ok, Swooll.Media.delete_orphans()}
end
