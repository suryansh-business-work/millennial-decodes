#!/bin/bash
# Runs on the server. Starts an image that GitHub Actions built, without a pause for anyone.
# 1. The new version starts as "spare" on port 4331. If it is not healthy, the live version is never touched.
# 2. nginx sends new requests to the spare. What is still running on the live one, such as an upload, may finish.
# 3. The live container is replaced, nginx goes back to it and the spare is removed.
# It is the only thing the deploy key may do. In /root/.ssh/authorized_keys:
#   command="/opt/millennialdecodes/release.sh",restrict ssh-ed25519 AAAA... github-actions
# Called as: ssh ... "release <image digest>"
set -euo pipefail
repo=docker.io/suryanshbusiness/millennial-decodes app=millennialdecodes-web target=/etc/nginx/snippets/millennialdecodes-live.conf
[[ "${SSH_ORIGINAL_COMMAND:-$*}" =~ ^release\ (sha256:[a-f0-9]{64})$ ]] || { echo "Usage: release sha256:<digest>" >&2; exit 2; }
image="$repo@${BASH_REMATCH[1]}"
cd /opt/millennialdecodes
exec 9>/run/millennialdecodes-release.lock; flock -w 300 9
start() { docker compose --profile release --progress quiet up -d --wait --wait-timeout 120 "$1"; }
logs() { docker compose --profile release logs --tail 40 --no-log-prefix "$1" >&2 || true; }
remove_spare() { docker compose --profile release --progress quiet rm --stop --force spare >/dev/null 2>&1 || true; }
# Sends new requests to another port. Every open connection of every site on this server stays as it is.
send_to() {
  local before; before=$(cat "$target")
  echo "server 127.0.0.1:$1;" >"$target"
  if nginx -t >/dev/null 2>&1; then nginx -s reload; else echo "$before" >"$target"; echo "nginx does not accept its settings." >&2; return 1; fi
}
# Waits until nobody uses a port any more, for two minutes at most.
finish() { sleep 2; for _ in $(seq 120); do [ -n "$(ss -Htn state established "sport = :$1")" ] || return 0; sleep 1; done; }

docker pull --quiet "$image"
docker tag "$image" "$app:next"
start spare || { logs spare; remove_spare; echo "The new version did not start. The live one was not touched." >&2; exit 1; }
send_to 4331 || { remove_spare; exit 1; }
finish 4330

if docker image inspect "$app:live" >/dev/null 2>&1; then docker tag "$app:live" "$app:previous"; fi
docker tag "$app:next" "$app:live"
failed=0
start web || {
  failed=1; logs web
  docker tag "$app:previous" "$app:live"
  start web || { echo "Neither version starts as the main one. The spare keeps the site running." >&2; exit 1; }
  echo "The new version did not start as the main one. The one before is running again." >&2
}
send_to 4330
finish 4331
remove_spare
[ $failed = 0 ] || exit 1
echo "Live: $image"
# Drops the pull name and versions older than the previous one. Only images of this blog carry the label.
docker rmi "$image" >/dev/null 2>&1 || true
docker image prune --force --filter label=app=millennialdecodes >/dev/null
