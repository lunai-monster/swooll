# This file is responsible for configuring your application
# and its dependencies with the aid of the Config module.
#
# This configuration file is loaded before any dependency and
# is restricted to this project.

# General application configuration
import Config

config :swooll,
  ecto_repos: [Swooll.Repo],
  generators: [timestamp_type: :utc_datetime_usec, binary_id: true]

config :swooll, Swooll.Repo,
  migration_primary_key: [type: :uuid],
  migration_foreign_key: [type: :uuid],
  migration_timestamps: [type: :utc_datetime_usec, inserted_at: :created_at]

config :swooll, Oban,
  repo: Swooll.Repo,
  queues: [media: 2, maintenance: 5],
  plugins: [
    {Oban.Plugins.Pruner, max_age: 86_400},
    # Rescues jobs whose node died halfway. Longer than any job is allowed to run.
    {Oban.Plugins.Lifeline, rescue_after: :timer.minutes(15)},
    {Oban.Plugins.Cron, crontab: [{"@hourly", Swooll.Media.OrphanWorker}]}
  ]

config :swooll, Swooll.Storage, adapter: Swooll.Storage.S3

config :ex_aws, http_client: ExAws.Request.Req, json_codec: Jason

config :swooll, SwoollWeb.Gettext, default_locale: "en"

# Configure the endpoint
config :swooll, SwoollWeb.Endpoint,
  url: [host: "localhost"],
  adapter: Bandit.PhoenixAdapter,
  render_errors: [
    formats: [json: SwoollWeb.ErrorJSON],
    layout: false
  ],
  pubsub_server: Swooll.PubSub

# Configure Elixir's Logger
config :logger, :default_formatter,
  format: "$time $metadata[$level] $message\n",
  metadata: [:request_id]

# Use Jason for JSON parsing in Phoenix
config :phoenix, :json_library, Jason

# Import environment specific config. This must remain at the bottom
# of this file so it overrides the configuration defined above.
import_config "#{config_env()}.exs"
