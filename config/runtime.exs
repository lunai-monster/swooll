import Config

if System.get_env("PHX_SERVER") do
  config :swooll, SwoollWeb.Endpoint, server: true
end

config :swooll, SwoollWeb.Endpoint,
  http: [port: String.to_integer(System.get_env("PORT", "4000"))]

if config_env() == :prod do
  database_url =
    System.get_env("DATABASE_URL") ||
      raise """
      environment variable DATABASE_URL is missing.
      For example: ecto://USER:PASS@HOST/DATABASE
      """

  maybe_ipv6 = if System.get_env("ECTO_IPV6") in ~w(true 1), do: [:inet6], else: []

  config :swooll, Swooll.Repo,
    url: database_url,
    pool_size: String.to_integer(System.get_env("POOL_SIZE") || "10"),
    socket_options: maybe_ipv6

  secret_key_base =
    System.get_env("SECRET_KEY_BASE") ||
      raise """
      environment variable SECRET_KEY_BASE is missing.
      You can generate one by calling: mix phx.gen.secret
      """

  config :swooll, Swooll.Storage, bucket: System.fetch_env!("S3_BUCKET")
  config :ex_aws, region: System.get_env("AWS_REGION", "us-east-1")

  if s3_host = System.get_env("S3_HOST") do
    config :ex_aws, :s3, scheme: "https://", host: s3_host
  end

  config :swooll, :legal,
    terms_url: System.fetch_env!("TERMS_URL"),
    privacy_url: System.fetch_env!("PRIVACY_URL")

  smtp_host = System.fetch_env!("SMTP_HOST")

  config :swooll, :mail_from, {"Swooll", System.fetch_env!("MAIL_FROM")}

  config :swooll, Swooll.Mailer,
    adapter: Swoosh.Adapters.SMTP,
    relay: smtp_host,
    port: String.to_integer(System.get_env("SMTP_PORT", "587")),
    username: System.fetch_env!("SMTP_USERNAME"),
    password: System.fetch_env!("SMTP_PASSWORD"),
    auth: :always,
    tls: :always,
    tls_options: [
      verify: :verify_peer,
      cacerts: :public_key.cacerts_get(),
      server_name_indication: String.to_charlist(smtp_host),
      customize_hostname_check: [match_fun: :public_key.pkix_verify_hostname_match_fun(:https)],
      depth: 5
    ]

  host = System.get_env("PHX_HOST") || "example.com"

  config :swooll, :dns_cluster_query, System.get_env("DNS_CLUSTER_QUERY")

  config :swooll, SwoollWeb.Endpoint,
    url: [host: host, port: 443, scheme: "https"],
    http: [
      ip: {0, 0, 0, 0, 0, 0, 0, 0}
    ],
    secret_key_base: secret_key_base
end
