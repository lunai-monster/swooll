import Config

# Configure your database
#
# The MIX_TEST_PARTITION environment variable can be used
# to provide built-in test partitioning in CI environment.
# Run `mix help test` for more information.
config :swooll, Swooll.Repo,
  username: "postgres",
  password: "postgres",
  hostname: "localhost",
  port: 5440,
  database: "swooll_test#{System.get_env("MIX_TEST_PARTITION")}",
  pool: Ecto.Adapters.SQL.Sandbox,
  pool_size: System.schedulers_online() * 2

# We don't run a server during test. If one is required,
# you can enable the server option below.
config :swooll, SwoollWeb.Endpoint,
  http: [ip: {127, 0, 0, 1}, port: 4002],
  secret_key_base: "XdW9C+Xoe7+o/OF5bl2IDE0xFeraI7ffIZW019nzWsEa+rTS6JmAWM/G4E6OAWca",
  server: false

# Print only warnings and errors during test
config :logger, level: :warning

# Initialize plugs at runtime for faster test compilation
config :phoenix, :plug_init_mode, :runtime

# Sort query params output of verified routes for robust url comparisons
config :phoenix,
  sort_verified_routes_query_params: true

# Cheap hashing, for tests only
config :bcrypt_elixir, log_rounds: 4

# Tests call the sweeper explicitly
config :swooll, Swooll.Sweeper, enabled: false

# Jobs only run when a test asks for it
config :swooll, Oban, testing: :manual

config :swooll, Swooll.Storage, adapter: Swooll.FakeStorage
