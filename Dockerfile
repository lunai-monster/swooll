FROM hexpm/elixir:1.18.4-erlang-27.3.4.16-debian-trixie-20260824-slim AS build

RUN apt-get update && apt-get install -y --no-install-recommends build-essential git ca-certificates && rm -rf /var/lib/apt/lists/*
WORKDIR /app
ARG ERL_FLAGS=""
ENV MIX_ENV=prod
RUN mix local.hex --force && mix local.rebar --force

COPY mix.exs mix.lock ./
RUN mix deps.get --only prod
COPY config/config.exs config/prod.exs config/
RUN mix deps.compile

COPY priv priv
COPY lib lib
RUN mix compile
COPY config/runtime.exs config/
COPY rel rel
RUN mix release

FROM debian:trixie-20260824-slim

RUN apt-get update && apt-get install -y --no-install-recommends ca-certificates curl ffmpeg libncurses6 libstdc++6 openssl tini && rm -rf /var/lib/apt/lists/* && useradd --uid 1000 --create-home swooll
WORKDIR /app
ENV LANG=C.UTF-8 PHX_SERVER=true
COPY --from=build --chown=swooll:swooll /app/_build/prod/rel/swooll ./
USER swooll
EXPOSE 4000
HEALTHCHECK --interval=15s --timeout=5s --start-period=60s --retries=3 CMD curl -fsS http://localhost:4000/api/v1/health || exit 1
ENTRYPOINT ["tini", "--"]
CMD ["sh", "-c", "bin/swooll eval Swooll.Release.migrate && exec bin/swooll start"]
