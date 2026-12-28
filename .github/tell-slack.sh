#!/bin/bash
# Tells the blog how the deployment is going. The blog posts it to the Slack channel chosen in Admin > Slack.
# Usage: tell-slack.sh started|finished|failed. A message that cannot be sent never stops a deployment.
set -uo pipefail
repo="$GITHUB_SERVER_URL/$GITHUB_REPOSITORY" seconds=null
if [ -n "${GH_TOKEN:-}" ]; then
  began=$(gh api "repos/$GITHUB_REPOSITORY/actions/runs/$GITHUB_RUN_ID" --jq .run_started_at) && seconds=$(($(date +%s) - $(date -d "$began" +%s)))
fi
jq -n --arg state "$1" --arg run "$repo/actions/runs/$GITHUB_RUN_ID" --arg commitUrl "$repo/commit/$GITHUB_SHA" --arg commit "$GITHUB_SHA" \
  --arg title "$(git log -1 --format=%s)" --argjson seconds "$seconds" \
  '{state: $state, run: $run, commitUrl: $commitUrl, commit: $commit, title: $title} + (if $seconds == null then {} else {seconds: $seconds} end)' |
  curl -sS --fail --max-time 15 -X POST https://admin.millennialdecodes.com/api/hooks/deploy \
    -H "authorization: Bearer $DEPLOY_HOOK_SECRET" -H 'content-type: application/json' --data-binary @- || echo "The message was not sent."
exit 0
