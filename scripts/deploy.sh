#!/usr/bin/env bash
# Puts the latest code from GitHub live. Run on the server:
#   bash /www/wwwroot/printoutly-app/scripts/deploy.sh
# or from your computer:  npm run deploy
#
# The first run sets everything up (scripts/server/setup.sh). After that: pull, install, build next to the live site,
# swap the finished build in, restart, check. A version that does not come up is rolled back by itself.
# The data folder (artwork, wallet balances) and .env.local are never touched.
set -euo pipefail

main() {
cd "$(dirname "$0")/.."
APP=printoutly-app

# "npm run deploy" passes your computer's .env.local in this file.
if [ -n "${ENV_FROM_PC:-}" ] && [ -s "$ENV_FROM_PC" ]; then
  echo "==> Settings from your computer"
  node scripts/server/env.mjs merge < "$ENV_FROM_PC"
fi

if [ -z "${IN_SETUP:-}" ] && [ ! -f data/.setup-done ]; then
  echo "==> First run: setting up the site"
  exec bash scripts/server/setup.sh
fi
PORT=$(node scripts/server/env.mjs get PORT)
[ -n "$PORT" ] || { echo "!! PORT is missing in .env.local. Run: bash scripts/server/setup.sh"; exit 1; }
PREV=$(git rev-parse HEAD)

echo "==> Pulling latest code"
git pull --ff-only

echo "==> Installing packages"
npm ci --no-audit --no-fund

echo "==> Building (the live site keeps running meanwhile)"
rm -rf .next-build
if ! NEXT_DIST_DIR=.next-build npm run build || [ ! -s .next-build/BUILD_ID ]; then
  rm -rf .next-build
  echo "!! The build failed. The live site still runs the old version."
  exit 1
fi

echo "==> Swapping in the new build"
rm -rf .next-old
if [ -d .next ]; then mv -T .next .next-old; fi
rm -rf .next # in case the running app made the folder again
mv -T .next-build .next

start() {
  if pm2 describe "$APP" >/dev/null 2>&1; then pm2 restart "$APP" --update-env >/dev/null; else pm2 start ecosystem.config.cjs >/dev/null; fi
}
status() { curl -s -o /dev/null -m 10 -w '%{http_code}' "http://127.0.0.1:$PORT$1" || true; }
# /api/catalog reads from the database, so 200 means the app and the database both work.
healthy() {
  local i
  for i in $(seq 1 40); do
    sleep 1
    if [ "$(status /)" = 200 ] && [ "$(status /api/catalog)" = 200 ]; then return 0; fi
  done
  return 1
}

echo "==> Restarting and checking"
start
if healthy; then
  pm2 save >/dev/null
  echo "OK   $APP is running version $(git rev-parse --short HEAD) on port $PORT"
  return 0
fi

echo "!! The new version did not come up:"
pm2 logs "$APP" --err --lines 20 --nostream 2>/dev/null | tail -20 || true
if [ -d .next-old ]; then
  echo "!! Rolling back to $(git rev-parse --short "$PREV")"
  git reset -q --hard "$PREV" # code only: .env.local and data are not in git
  npm ci --no-audit --no-fund >/dev/null
  rm -rf .next
  mv -T .next-old .next
  start
  if healthy; then echo "!! Rolled back. The previous version is live again."; else echo "!! The previous version does not answer either. See: pm2 logs $APP"; fi
fi
exit 1
}

main "$@"
