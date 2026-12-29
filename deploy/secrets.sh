#!/bin/sh
set -eu

exists() { docker secret inspect "swooll_$1" >/dev/null 2>&1; }

generate() {
  exists "$1" && return
  openssl rand -hex "$2" | tr -d '\n' | docker secret create "swooll_$1" - >/dev/null
  echo "swooll_$1"
}

ask() {
  exists "$1" && return
  printf 'swooll_%s: ' "$1"
  stty -echo
  read -r value
  stty echo
  echo
  printf '%s' "$value" | docker secret create "swooll_$1" - >/dev/null
}

trap 'stty echo 2>/dev/null || true' EXIT

generate db_password 24
generate secret_key_base 48
generate release_cookie 32
ask aws_access_key_id
ask aws_secret_access_key
ask smtp_password
