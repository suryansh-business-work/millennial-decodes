#!/bin/bash
# Runs on the server. Starts an image that GitHub Actions built, without a pause for visitors.
# 1. The new version starts as "spare" on port 4331. If it is not healthy, the live version is never touched.
# 2. The live container is replaced. In these seconds nginx sends everyone to the spare.
# 3. The spare is removed.
# It is the only thing the deploy key may do. In /root/.ssh/authorized_keys:
#   command="/opt/millennialdecodes/release.sh",restrict ssh-ed25519 AAAA... github-actions
# Called as: ssh ... "release <image digest>"
set -euo pipefail
repo=docker.io/suryanshbusiness/millennial-decodes app=millennialdecodes-web
[[ "${SSH_ORIGINAL_COMMAND:-$*}" =~ ^release\ (sha256:[a-f0-9]{64})$ ]] || { echo "Usage: release sha256:<digest>" >&2; exit 2; }
image="$repo@${BASH_REMATCH[1]}"
cd /opt/millennialdecodes
exec 9>/run/millennialdecodes-release.lock; flock -w 300 9
start() { docker compose --profile release --progress quiet up -d --wait --wait-timeout 120 "$1"; }
logs() { docker compose --profile release logs --tail 40 --no-log-prefix "$1" >&2 || true; }
trap 'docker compose --profile release --progress quiet rm --stop --force spare >/dev/null 2>&1 || true' EXIT

docker pull --quiet "$image"
docker tag "$image" "$app:next"
start spare || { logs spare; echo "The new version did not start. The live one was not touched." >&2; exit 1; }

if docker image inspect "$app:live" >/dev/null 2>&1; then docker tag "$app:live" "$app:previous"; fi
docker tag "$app:next" "$app:live"
if start web; then
  echo "Live: $image"
else
  logs web
  if docker image inspect "$app:previous" >/dev/null 2>&1; then docker tag "$app:previous" "$app:live"; start web && echo "The new version did not start. The one before is running again." >&2; fi
  exit 1
fi
# Drops the pull name and versions older than the previous one. Only images of this blog carry the label.
docker rmi "$image" >/dev/null 2>&1 || true
docker image prune --force --filter label=app=millennialdecodes >/dev/null
