import Config

config :swooll, Swooll.Repo,
  username: "postgres",
  password: "postgres",
  hostname: "localhost",
  port: 5440,
  database: "swooll_test#{System.get_env("MIX_TEST_PARTITION")}",
  pool: Ecto.Adapters.SQL.Sandbox,
  pool_size: System.schedulers_online() * 2

config :swooll, SwoollWeb.Endpoint,
  http: [ip: {127, 0, 0, 1}, port: 4002],
  secret_key_base: "XdW9C+Xoe7+o/OF5bl2IDE0xFeraI7ffIZW019nzWsEa+rTS6JmAWM/G4E6OAWca",
  server: false

config :logger, level: :warning

config :phoenix, :plug_init_mode, :runtime

config :phoenix,
  sort_verified_routes_query_params: true

config :bcrypt_elixir, log_rounds: 4

config :swooll, Swooll.Sweeper, enabled: false

config :swooll, Oban, testing: :manual

config :swooll, Swooll.Storage, adapter: Swooll.FakeStorage

config :swooll, Swooll.Mailer, adapter: Swoosh.Adapters.Test
