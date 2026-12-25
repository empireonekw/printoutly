#!/usr/bin/env bash
# First-time setup of printoutly.com on the server. scripts/deploy.sh runs it by itself the first time. Run as root.
# Safe to run again: settings are kept and the database is filled only once.
#
# 1. Checks the tools, makes the settings file (.env.local) with random secrets, and finds which nginx file serves the
#    domain now. Settings that are already there are kept.
# 2. Database 'printoutly_app' on this server's MongoDB, with its own login. The site uses only this one: a MONGODB_URI
#    that came with your .env.local is replaced and never contacted.
# 3. Builds and starts the site as PM2 app 'printoutly-app' on 127.0.0.1, then adds the catalog and the first accounts
#    to the new database (scripts/seed.mjs).
# 4. Points printoutly.com to it in nginx. If it does not answer, the old site is put back.
# The old site keeps running, unseen, until you run scripts/server/remove-old-site.sh.
set -euo pipefail

main() {

APP=printoutly-app # new names on purpose: the old site on this server may use 'printoutly'
ID=printoutly_app
DOMAIN=printoutly.com
APP_DIR="$(cd "$(dirname "$0")/../.." && pwd)"
CREDS=/root/.mongodb-$APP
OLD=/root/old-printoutly # what the old site used, kept for putting it back

say()  { printf '\n\033[1;32m==> %s\033[0m\n' "$*"; }
warn() { printf '\n\033[1;33m!!  %s\033[0m\n' "$*"; }
die()  { printf '\n\033[1;31mXX  %s\033[0m\n' "$*"; exit 1; }

[ "$(id -u)" = 0 ] || die "Please run this as root."
cd "$APP_DIR"
env_get() { node scripts/server/env.mjs get "$1"; }
env_set() { node scripts/server/env.mjs set "$1" "$2"; }

# ------------------------------------------------------------------ 1. checks
say "1/4 Checks"
node -e 'const [a,b]=process.versions.node.split(".").map(Number);process.exit(a>22||(a===22&&b>=12)?0:1)' 2>/dev/null ||
  die "Node.js 22.12 or newer is required (found $(node -v 2>/dev/null || echo none))."
for tool in pm2 mongosh openssl curl; do command -v "$tool" >/dev/null 2>&1 || die "$tool is missing."; done
[ "$(df -Pk . | awk 'NR==2 { print int($4 / 1048576) }')" -ge 5 ] || die "Less than 5 GB of disk space is free. Make room first."
default() { [ -n "$(env_get "$1")" ] || env_set "$1" "$2"; } # fills a setting only when it is missing or empty
default SESSION_SECRET "$(openssl rand -hex 32)"
default ENCRYPTION_KEY "$(openssl rand -base64 32 | tr '+/' '-_' | tr -d '=\n')" # 32 bytes, base64url (lib/crypto.js)
default DEMO_PASSWORD "$(openssl rand -hex 12)" # for the first admin and merchant accounts
default PAYMENTS_SNAPSHOT true
chmod 600 .env.local

if [ -x /www/server/nginx/sbin/nginx ]; then
  NGINX=/www/server/nginx/sbin/nginx; CONF_DIR=/www/server/panel/vhost/nginx
else
  NGINX=$(command -v nginx) || die "nginx is not installed."
  CONF_DIR=/etc/nginx/conf.d
fi
CONF="$CONF_DIR/$DOMAIN.conf"
MARK="# $APP: written by scripts/server/setup.sh"
# nginx files that serve the domain now and are not ours.
OLD_CONFS=()
while IFS= read -r file; do
  if [ -n "$file" ] && ! grep -qF "$MARK" "$file"; then OLD_CONFS+=("$file"); fi
done < <(grep -lsE '^[^#]*server_name[^;]*printoutly\.com' "$CONF_DIR"/*.conf /etc/nginx/sites-enabled/* 2>/dev/null | sort -u || true)
for file in "${OLD_CONFS[@]}"; do
  others=$(grep -vE '^[[:space:]]*#' "$file" | grep -oE 'server_name[^;]+' | tr -s ' \t' '\n' | grep -vE '^(server_name|_|([A-Za-z0-9*-]+\.)*printoutly\.com)$' | sort -u | tr '\n' ' ' || true)
  [ -z "$others" ] || die "$file also serves $others. Move those sites to a file of their own first. Nothing was changed."
  echo "The old site is in $file: $(grep -vE '^[[:space:]]*#' "$file" | grep -oE 'server_name[^;]+' | sort -u | tr '\n' ';')"
done
echo "OK   Node.js $(node -v), PM2 $(pm2 -v)"

# ------------------------------------------------------------------ 2. database
say "2/4 Database '$ID'"
# The admin login of this server's MongoDB, saved for root when MongoDB was installed.
ADMIN_FILE=${MONGO_ADMIN_FILE:-$(grep -ls '^ADMIN_PW=' /root/.mongodb-* 2>/dev/null | head -1 || true)}
[ -n "$ADMIN_FILE" ] || die "No MongoDB admin login found in /root/.mongodb-*."
ADMIN_PW=$(. "$ADMIN_FILE" && printf '%s' "$ADMIN_PW")
ADMIN_URI="mongodb://admin:$ADMIN_PW@127.0.0.1:27017/?authSource=admin&directConnection=true"
ping_db() { mongosh --quiet "$1" --eval 'db.runCommand({ ping: 1 }).ok' 2>/dev/null | grep -q 1; }
ping_db "$ADMIN_URI" || die "Can't log in to MongoDB with $ADMIN_FILE. Is it running? (systemctl status mongod)"
[ -s "$CREDS" ] || (umask 077; printf 'APP_PW=%s\n' "$(openssl rand -hex 24)" > "$CREDS")
APP_PW=$(. "$CREDS" && printf '%s' "$APP_PW")
APP_PW="$APP_PW" ID="$ID" mongosh --quiet "$ADMIN_URI" --eval '
  const { ID, APP_PW } = process.env;
  const d = db.getSiblingDB(ID);
  const roles = [{ role: "readWrite", db: ID }];
  if (d.getUser(ID)) d.updateUser(ID, { pwd: APP_PW, roles });
  else d.createUser({ user: ID, pwd: APP_PW, roles });' >/dev/null
LOCAL_URI="mongodb://$ID:$APP_PW@127.0.0.1:27017/$ID?authSource=$ID&directConnection=true"
ping_db "$LOCAL_URI" || die "The new database login does not work."
echo "OK   login '$ID' can use only the database '$ID'"

env_set MONGODB_URI "$LOCAL_URI"

# ------------------------------------------------------------------ 3. start
say "3/4 Building and starting"
env_set APP_URL "https://$DOMAIN"
PORT=$(env_get PORT)
if [ -z "$PORT" ]; then
  for candidate in $(seq 4870 10 4990); do
    if [ -z "$(ss -ltnH "sport = :$candidate")" ]; then PORT=$candidate; break; fi
  done
  [ -n "$PORT" ] || die "No free port between 4870 and 4990."
  env_set PORT "$PORT"
fi
if [ -n "$(ss -ltnH "sport = :$PORT")" ] && ! pm2 describe "$APP" >/dev/null 2>&1; then die "Port $PORT is used by another program."; fi
mkdir -p data/uploads
IN_SETUP=1 ENV_FROM_PC= bash scripts/deploy.sh
if [ ! -f data/.seeded ]; then # once only: it would set the first accounts' passwords again
  node --env-file=.env.local scripts/seed.mjs || die "Could not add the catalog to the database. The old site is still live."
  touch data/.seeded
fi
pm2 startup systemd -u root --hp /root >/dev/null 2>&1 || warn "Could not turn on start-on-boot (run: pm2 startup)."

# ------------------------------------------------------------------ 4. nginx
say "4/4 Switching $DOMAIN to the new site"
# Another web server may own port 80 on this machine. Cloudflare then reaches nginx on 443 only.
LISTEN="listen 443 ssl;"
if [ -z "$(ss -ltnpH 'sport = :80' | grep -v '"nginx"' || true)" ]; then LISTEN="listen 80; listen 443 ssl;"; fi
CERT_DIR=/etc/ssl/$APP # for the Cloudflare -> server connection; visitors see Cloudflare's certificate
if [ ! -s "$CERT_DIR/fullchain.pem" ]; then
  mkdir -p "$CERT_DIR"
  (umask 077; openssl req -x509 -nodes -newkey rsa:2048 -days 3650 -subj "/CN=$DOMAIN" \
    -addext "subjectAltName=DNS:$DOMAIN,DNS:www.$DOMAIN" \
    -keyout "$CERT_DIR/privkey.pem" -out "$CERT_DIR/fullchain.pem" 2>/dev/null) ||
    die "Could not create the certificate in $CERT_DIR. The old site is still live."
fi
# Visitors' real addresses: Cloudflare's header is trusted only when the request comes from Cloudflare.
REAL_IP=""
for range in $(curl -fsS -m 10 https://www.cloudflare.com/ips-v4; echo; curl -fsS -m 10 https://www.cloudflare.com/ips-v6); do
  REAL_IP="$REAL_IP    set_real_ip_from $range;
"
done
[ -n "$REAL_IP" ] || warn "Could not get Cloudflare's address list. Run this script again later."

# Put the old site's nginx files aside, and remember where they were.
(umask 077; mkdir -p "$OLD/nginx")
MOVED=()
for file in "${OLD_CONFS[@]}"; do
  kept="$OLD/nginx/$(date +%Y%m%d-%H%M%S)-$(basename "$file")"
  grep -vE '^[[:space:]]*#' "$file" | grep -oE '(127\.0\.0\.1|localhost|0\.0\.0\.0|\[::1\]):[0-9]+' | grep -oE '[0-9]+$' >> "$OLD/ports" || true
  mv "$file" "$kept"
  MOVED+=("$kept|$file")
done
PREVIOUS=$(mktemp)
if [ -f "$CONF" ]; then cp "$CONF" "$PREVIOUS"; fi
put_back() {
  if [ -s "$PREVIOUS" ]; then cp "$PREVIOUS" "$CONF"; else rm -f "$CONF"; fi
  local pair
  for pair in "${MOVED[@]}"; do mv "${pair%%|*}" "${pair#*|}"; done
  "$NGINX" -t >/dev/null 2>&1 && "$NGINX" -s reload
}

PROXY="proxy_pass http://127.0.0.1:$PORT;
        proxy_http_version 1.1;
        proxy_set_header Host \$host;
        proxy_set_header X-Forwarded-For \$remote_addr;
        proxy_set_header X-Forwarded-Proto \$scheme;
        proxy_read_timeout 120s;"
cat > "$CONF" <<EOF
$MARK
# $DOMAIN -> 127.0.0.1:$PORT
limit_req_zone \$binary_remote_addr zone=${ID}_req:10m rate=15r/s;

server {
    $LISTEN
    server_name www.$DOMAIN;
    ssl_certificate     $CERT_DIR/fullchain.pem;
    ssl_certificate_key $CERT_DIR/privkey.pem;
    return 301 https://$DOMAIN\$request_uri;
}

server {
    $LISTEN
    server_name $DOMAIN;
    ssl_certificate     $CERT_DIR/fullchain.pem;
    ssl_certificate_key $CERT_DIR/privkey.pem;
    ssl_protocols TLSv1.2 TLSv1.3;
    server_tokens off;

$REAL_IP    real_ip_header CF-Connecting-IP;

    client_max_body_size 9m; # artwork is up to 8 MB
    limit_req_status 429;

    # Many files per page, so not limited.
    location ~ ^/(_next|api/uploads)/ {
        $PROXY
    }

    location / {
        limit_req zone=${ID}_req burst=120 nodelay;
        $PROXY
    }
}
EOF
if ! "$NGINX" -t; then put_back; die "nginx refused the new site, so the old one was put back."; fi
"$NGINX" -s reload

# The reload finishes in the background: until then the old settings answer. The build id proves it is the new site.
BUILD=$(cat .next/BUILD_ID)
ok=0
for i in $(seq 1 15); do
  code=$(curl -sk -o /dev/null -m 10 -w '%{http_code}' --resolve "$DOMAIN:443:127.0.0.1" "https://$DOMAIN/_next/static/$BUILD/_buildManifest.js" || true)
  page=$(curl -sk -o /dev/null -m 10 -w '%{http_code}' --resolve "$DOMAIN:443:127.0.0.1" "https://$DOMAIN/" || true)
  if [ "$code" = 200 ] && [ "$page" = 200 ]; then ok=1; break; fi
  sleep 1
done
if [ "$ok" != 1 ]; then put_back; die "The new site answered $page through nginx, so the old one was put back. See: pm2 logs $APP"; fi
rm -f "$PREVIOUS"
touch data/.setup-done

say "Done: $DOMAIN shows the new site"
echo "Updates:   bash $APP_DIR/scripts/deploy.sh"
echo "Settings:  $APP_DIR/.env.local  (then: pm2 restart $APP)"
echo "Admin:     admin@printoutly.test, password: DEMO_PASSWORD in the settings file"
[ -n "$(env_get ETSY_API_KEY)" ] || echo "Etsy:      off until ETSY_API_KEY and ETSY_SHARED_SECRET are in the settings file"
echo "           The callback address in your Etsy app must be https://$DOMAIN/api/etsy/callback"
echo "Old site:  still on the server, not visible. After checking the new one, remove it with:"
echo "           bash $APP_DIR/scripts/server/remove-old-site.sh"
}

main "$@"
