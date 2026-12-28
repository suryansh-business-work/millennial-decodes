#!/bin/bash
# Runs on the server. Starts an image that GitHub Actions built, and goes back to the one before when the new one is not healthy.
# It is the only thing the deploy key may do. In /root/.ssh/authorized_keys:
#   command="/opt/millennialdecodes/release.sh",restrict ssh-ed25519 AAAA... github-actions
# Called as: ssh ... "release <image digest>"
set -euo pipefail
repo=docker.io/suryanshbusiness/millennial-decodes app=millennialdecodes-web
[[ "${SSH_ORIGINAL_COMMAND:-$*}" =~ ^release\ (sha256:[a-f0-9]{64})$ ]] || { echo "Usage: release sha256:<digest>" >&2; exit 2; }
image="$repo@${BASH_REMATCH[1]}"
cd /opt/millennialdecodes
exec 9>/run/millennialdecodes-release.lock; flock -w 300 9
start() { docker compose --progress quiet up -d --wait --wait-timeout 120; }

docker pull --quiet "$image"
if docker image inspect "$app:live" >/dev/null 2>&1; then docker tag "$app:live" "$app:previous"; fi
docker tag "$image" "$app:live"
if start; then
  echo "Live: $image"
else
  docker compose logs --tail 40 --no-log-prefix web >&2 || true
  if docker image inspect "$app:previous" >/dev/null 2>&1; then docker tag "$app:previous" "$app:live"; start && echo "The new version did not start. The one before is running again." >&2; fi
  exit 1
fi
# Drops the pull name and versions older than the previous one. Only images of this blog carry the label.
docker rmi "$image" >/dev/null 2>&1 || true
docker image prune --force --filter label=app=millennialdecodes >/dev/null
