defmodule Swooll.Exports.BuildWorker do
  use Oban.Worker, queue: :maintenance, max_attempts: 5

  @impl true
  def perform(%{args: %{"export_id" => id}, attempt: attempt, max_attempts: max}) do
    case Swooll.Exports.build(id) do
      {:error, _} when attempt >= max -> Swooll.Exports.fail(id)
      result -> result
    end
  end

  @impl true
  def timeout(_job), do: :timer.minutes(5)
end
