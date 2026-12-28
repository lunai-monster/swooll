defmodule Swooll.Media.ProcessWorker do
  @moduledoc "Processes one upload, retrying storage outages before giving up."

  use Oban.Worker, queue: :media, max_attempts: 5

  @impl true
  def perform(%{args: %{"media_id" => id}, attempt: attempt, max_attempts: max}) do
    case Swooll.Media.process(id) do
      {:error, _} when attempt >= max -> Swooll.Media.fail(id, :processing_failed)
      result -> result
    end
  end

  @impl true
  def timeout(_job), do: :timer.minutes(10)
end
