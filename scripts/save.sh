#!/usr/bin/env bash
# Commits a job's results and pushes them, on top of whatever was pushed meanwhile.
#   bash scripts/save.sh "<commit message>" <path>...
set -e
msg="$1"; shift
git config user.name "kittygang-bot"
git config user.email "bot@kittyparty.club"
git config merge.tracker.name "tracker.json by record"
git config merge.tracker.driver "node scripts/autopilot/merge-tracker.js %O %A %B"
git add "$@"
if git diff --cached --quiet; then echo "nothing to save"; exit 0; fi
git commit -q -m "$msg"
for i in 1 2 3 4 5; do
  if git pull --rebase -q && git push -q; then echo "saved"; exit 0; fi
  git rebase --abort 2>/dev/null || true
  sleep $((i * 3))
done
echo "::error::could not push: $msg"; exit 1
