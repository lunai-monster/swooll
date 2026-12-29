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

TAG="$(git rev-parse --short=12 HEAD)"
IMAGE="$IMAGE_REPOSITORY:$TAG"
WEB_IMAGE="$IMAGE_REPOSITORY-web:$TAG"
CADDYFILE_HASH="$(sha256sum Caddyfile | cut -c1-12)"
export IMAGE WEB_IMAGE CADDYFILE_HASH

docker build --tag "$IMAGE" ..
docker build --tag "$WEB_IMAGE" ../web
docker push "$IMAGE"
docker push "$WEB_IMAGE"
docker stack deploy --compose-file stack.yml --with-registry-auth --prune --detach=false swooll
