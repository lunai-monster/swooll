#!/bin/sh
set -eu
cd "$(dirname "$0")"

set -a
. ./.env
set +a

if [ -n "$(git status --porcelain -- ..)" ]; then
  echo "Commit your changes before deploying." >&2
  exit 1
fi

IMAGE="$IMAGE_REPOSITORY:$(git rev-parse --short=12 HEAD)"
CADDYFILE_HASH="$(sha256sum Caddyfile | cut -c1-12)"
export IMAGE CADDYFILE_HASH

docker build --tag "$IMAGE" ..
docker push "$IMAGE"
docker stack deploy --compose-file stack.yml --with-registry-auth --prune --detach=false swooll
