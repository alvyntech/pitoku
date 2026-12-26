#!/usr/bin/env bash
# Publica site/ em pitoku.alvyntech.com. Exige `gcloud auth login`. Uso: bash scripts/publicar-site.sh
# O servidor é configurado em deploy/, no repositório alvyntech/site.
set -euo pipefail
cd "$(dirname "$0")/.."

if [ -n "$(git status --porcelain -- site)" ]; then
  echo "Há mudanças em site/ sem commit. Faça o commit antes de publicar." >&2
  exit 1
fi

node scripts/conferir-site.mjs
SHA=$(git rev-parse HEAD)
# As instruções são para quem mexe no código, não para quem visita.
tar -cz -C site --exclude=./README.md . |
  gcloud --project "${GCP_PROJECT:-dermagenix}" --quiet compute ssh alvyntech-web \
    --zone southamerica-east1-a --tunnel-through-iap \
    --command "sudo -u site /usr/local/bin/publish-site pitoku $SHA"

resposta=$(curl -fsS -i https://pitoku.alvyntech.com/)
grep -qi "^content-security-policy: default-src 'none'" <<<"$resposta" || { echo "A página está sem a CSP." >&2; exit 1; }
if grep -qiE '<script|^set-cookie:' <<<"$resposta"; then
  echo "A página tem script ou cookie, e o rodapé diz que não." >&2
  exit 1
fi
echo "Publicado: $SHA"
