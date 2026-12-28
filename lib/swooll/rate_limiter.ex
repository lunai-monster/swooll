defmodule Swooll.RateLimiter do
  @moduledoc "Fixed-window rate limiting in ETS. State is local to each node."

  use GenServer

  @table __MODULE__
  @cleanup_ms 60_000

  def start_link(_), do: GenServer.start_link(__MODULE__, nil, name: __MODULE__)

  def hit(key, limit, window_ms) do
    now = System.system_time(:millisecond)
    window = div(now, window_ms)
    expires_at = (window + 1) * window_ms
    count = :ets.update_counter(@table, {key, window}, 1, {{key, window}, 0, expires_at})
    if count <= limit, do: :ok, else: {:error, :rate_limited}
  end

  @impl true
  def init(_) do
    :ets.new(@table, [:named_table, :public, write_concurrency: true])
    Process.send_after(self(), :cleanup, @cleanup_ms)
    {:ok, nil}
  end

  @impl true
  def handle_info(:cleanup, state) do
    now = System.system_time(:millisecond)
    :ets.select_delete(@table, [{{:_, :_, :"$1"}, [{:<, :"$1", now}], [true]}])
    Process.send_after(self(), :cleanup, @cleanup_ms)
    {:noreply, state}
  end
end
