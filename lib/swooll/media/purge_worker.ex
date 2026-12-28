defmodule Swooll.Media.PurgeWorker do
  @moduledoc "Deletes the stored files of media whose row is already gone."

  use Oban.Worker, queue: :maintenance, max_attempts: 10

  @impl true
  def perform(%{args: %{"media_id" => id}}), do: Swooll.Media.delete_files(id)
end
