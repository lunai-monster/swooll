# Swooll

A real-time social network for people who train. This is the backend, written in Elixir with Phoenix.

- **Live workouts:** followers watch each set come in, see the rest timer and cheer.
- **Personal records:** detected on the spot and announced to followers.
- **Feed:** posts with photos and videos, comments and respects that arrive without a refresh.
- **Gyms:** live occupancy and check-ins that expire on their own.
- **Chat:** direct and group, with read receipts, typing, presence and catch-up after a dropped connection.
- **International:** English, Portuguese and Spanish, kg and lb, gyms in any country.

## Running it

You need Elixir 1.18 and Erlang 27 (see `.tool-versions`), Docker, and ffmpeg with WebP and H.264 support.

```sh
docker compose up -d --wait   # Postgres on port 5440, S3 (LocalStack) on 4570
mix setup
mix phx.server                # http://localhost:4000/api/v1/health
```

Run the checks and tests with `mix precommit`.

## How it works

Routes and events are documented in [docs/api.md](docs/api.md).

```
REST ─────┐                                      ┌─> MeChannel, PostChannel, ...
          ├─> context ──> Postgres ─> Events ────┤   (each filters by what its
WebSocket ┘   (Feed, Chat...)  commit   PubSub   └─>  viewer may see)
```

- Contexts in `lib/swooll` know nothing about the web layer. They publish events after the commit.
- The live feed uses one topic per author. A post costs one broadcast, with 10 or 100,000 followers.
- Visibility and blocks follow a single rule: `Social.visible/2` in queries and `Viewer.sees?/2` in
  events. If you change one, change the other.
- Uploads go straight to object storage. An Oban job re-encodes them with ffmpeg and announces the result.
- Each channel translates events into its viewer's language. To add a language, see `Swooll.Locale`.
- `Swooll.Sweeper` ends expired check-ins and forgotten workouts.

## Production

| Variable | Purpose |
|---|---|
| `DATABASE_URL`, `SECRET_KEY_BASE`, `PHX_HOST` | Required |
| `PHX_SERVER=true` | Starts the HTTP server in a release |
| `S3_BUCKET` | Required. Private bucket for photos and videos |
| `AWS_REGION`, `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY` | Storage credentials |
| `S3_HOST` | Only for S3-compatible services outside AWS |
| `DNS_CLUSTER_QUERY` | Connects nodes, so events and presence reach every one |

- The bucket needs CORS allowing `PUT` and `GET` from your web app.
- Add a lifecycle rule that expires `uploads/` after one day, as a safety net for abandoned files.
- Rate limits are per node and use the connection's IP. Behind a proxy, set the real client IP first.
