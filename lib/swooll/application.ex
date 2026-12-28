defmodule Swooll.Application do
  use Application

  @impl true
  def start(_type, _args) do
    children = [
      SwoollWeb.Telemetry,
      Swooll.Repo,
      {DNSCluster, query: Application.get_env(:swooll, :dns_cluster_query) || :ignore},
      {Phoenix.PubSub, name: Swooll.PubSub},
      {Oban, Application.fetch_env!(:swooll, Oban)},
      SwoollWeb.Presence,
      Swooll.RateLimiter,
      Swooll.Sweeper,
      SwoollWeb.Endpoint
    ]

    opts = [strategy: :one_for_one, name: Swooll.Supervisor]
    Supervisor.start_link(children, opts)
  end

  @impl true
  def config_change(changed, _new, removed) do
    SwoollWeb.Endpoint.config_change(changed, removed)
    :ok
  end
end
