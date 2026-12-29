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
  queues: [media: 2, mail: 5, maintenance: 5],
  plugins: [
    {Oban.Plugins.Pruner, max_age: 86_400},
    {Oban.Plugins.Lifeline, rescue_after: :timer.minutes(15)},
    {Oban.Plugins.Cron,
     crontab: [{"@hourly", Swooll.Media.OrphanWorker}, {"@hourly", Swooll.Exports.ExpireWorker}]}
  ]

config :swooll, Swooll.Storage, adapter: Swooll.Storage.S3

config :ex_aws, http_client: ExAws.Request.Req, json_codec: Jason

config :swooll, :legal,
  min_age: 16,
  terms_version: "2026-12-29",
  terms_url: nil,
  privacy_url: nil

config :swooll, Swooll.Mailer, adapter: Swoosh.Adapters.Local

config :swooll, :mail_from, {"Swooll", "no-reply@localhost"}

config :swoosh, :api_client, false

config :swooll, SwoollWeb.Gettext, default_locale: "en"

config :swooll, SwoollWeb.Endpoint,
  url: [host: "localhost"],
  adapter: Bandit.PhoenixAdapter,
  render_errors: [
    formats: [json: SwoollWeb.ErrorJSON],
    layout: false
  ],
  pubsub_server: Swooll.PubSub

config :logger, :default_formatter,
  format: "$time $metadata[$level] $message\n",
  metadata: [:request_id]

config :phoenix, :json_library, Jason

import_config "#{config_env()}.exs"
