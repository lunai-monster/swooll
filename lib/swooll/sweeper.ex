defmodule Swooll.Sweeper do
  @moduledoc """
  Ends expired check-ins and forgotten workouts. Safe to run on several nodes: only the
  one that manages to update a record announces it.
  """

  use GenServer

  @interval_ms 60_000

  def start_link(_), do: GenServer.start_link(__MODULE__, nil, name: __MODULE__)

  def sweep do
    Swooll.Gyms.expire_checkins()
    Swooll.Training.finish_stale_workouts()
    :ok
  end

  @impl true
  def init(_) do
    config = Application.get_env(:swooll, __MODULE__, [])

    if Keyword.get(config, :enabled, true) do
      schedule()
      {:ok, nil}
    else
      :ignore
    end
  end

  @impl true
  def handle_info(:sweep, state) do
    sweep()
    schedule()
    {:noreply, state}
  end

  defp schedule, do: Process.send_after(self(), :sweep, @interval_ms)
end
