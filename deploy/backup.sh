#!/bin/bash
# Nightly database dump, kept for 14 days. Installed as /etc/cron.d/millennialdecodes.
set -euo pipefail
umask 077
dir=/srv/millennialdecodes/backups
mkdir -p "$dir"
out="$dir/db-$(date +%F).gz"
docker exec millennialdecodes-mongo-1 sh -c 'mongodump --quiet --archive --gzip -u "$MONGO_INITDB_ROOT_USERNAME" -p "$MONGO_INITDB_ROOT_PASSWORD" --authenticationDatabase admin' > "$out.part"
mv "$out.part" "$out"
find "$dir" -name 'db-*.gz' -mtime +14 -delete
