#!/usr/bin/env bash
# Publishes site/ to pitoku.alvyntech.com. Needs `gcloud auth login`. Usage: bash scripts/publish-site.sh
# The server is configured in deploy/, in the alvyntech/site repository.
set -euo pipefail
cd "$(dirname "$0")/.."

if [ -n "$(git status --porcelain -- site)" ]; then
  echo "There are uncommitted changes in site/. Commit them before publishing." >&2
  exit 1
fi

node scripts/check-site.mjs
SHA=$(git rev-parse HEAD)
# The instructions are for people who work on the code, not for visitors.
tar -cz -C site --exclude=./README.md . |
  gcloud --project "${GCP_PROJECT:-dermagenix}" --quiet compute ssh alvyntech-web \
    --zone southamerica-east1-a --tunnel-through-iap \
    --command "sudo -u site /usr/local/bin/publish-site pitoku $SHA"

for page in "" privacidade/; do
  response=$(curl -fsS -i "https://pitoku.alvyntech.com/$page")
  grep -qi "^content-security-policy: default-src 'none'" <<<"$response" || { echo "/$page is missing the CSP." >&2; exit 1; }
  if grep -qiE '<script|^set-cookie:' <<<"$response"; then
    echo "/$page has a script or a cookie, and the site says it has none." >&2
    exit 1
  fi
done
echo "Published: $SHA"
