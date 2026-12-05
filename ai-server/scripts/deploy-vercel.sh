#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

if ! command -v vercel >/dev/null 2>&1; then
  echo "Using npx vercel@latest"
  VERCEL=(npx --yes vercel@latest)
else
  VERCEL=(vercel)
fi

if ! "${VERCEL[@]}" whoami >/dev/null 2>&1; then
  echo "Log in first: ${VERCEL[*]} login"
  exit 1
fi

if [[ ! -f .env ]]; then
  echo "Missing .env — copy .env.example and set DATABASE_URL."
  exit 1
fi

# shellcheck disable=SC2046
export DATABASE_URL=$(grep -E '^DATABASE_URL=' .env | head -1 | cut -d= -f2- | tr -d '\r' | tr -d '"')
if [[ -z "${DATABASE_URL}" ]]; then
  echo "DATABASE_URL is empty in .env"
  exit 1
fi

SCOPE="${VERCEL_SCOPE:-rehman810s-projects}"
SCOPE_FLAG=(--scope "$SCOPE")

if [[ ! -f .vercel/project.json ]]; then
  echo "Linking Vercel project (root = ai-server)…"
  "${VERCEL[@]}" link --yes "${SCOPE_FLAG[@]}"
fi

for env in production preview development; do
  if ! "${VERCEL[@]}" env ls "$env" "${SCOPE_FLAG[@]}" 2>/dev/null | grep -q DATABASE_URL; then
    printf '%s' "$DATABASE_URL" | "${VERCEL[@]}" env add DATABASE_URL "$env" --force "${SCOPE_FLAG[@]}"
  fi
done

echo "Deploying to production…"
"${VERCEL[@]}" deploy --prod --yes "${SCOPE_FLAG[@]}"

echo "Done. Open the production URL from the CLI output and try GET /health"