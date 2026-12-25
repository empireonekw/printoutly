#!/usr/bin/env bash
# Removes the old Printoutly site after scripts/server/setup.sh has switched the domain to the new one. Run as root:
#   bash /www/wwwroot/printoutly-app/scripts/server/remove-old-site.sh
#
# It finds the old PM2 app by the port the old nginx file used, shows what it found and asks before it does anything.
# The old folder is saved as an archive first (without node_modules and builds). The old database is not touched.
# If it can't find the app by itself:  OLD_APP=its-pm2-name bash .../remove-old-site.sh
set -euo pipefail

main() {
APP=printoutly-app
DOMAIN=printoutly.com
APP_DIR="$(cd "$(dirname "$0")/../.." && pwd)"
OLD=/root/old-printoutly
die() { printf '\nXX  %s\n' "$*"; exit 1; }

[ "$(id -u)" = 0 ] || die "Please run this as root."
cd "$APP_DIR"
[ -f data/.setup-done ] || die "The new site is not set up yet. Run scripts/deploy.sh first."
[ "$(curl -sk -o /dev/null -m 15 -w '%{http_code}' --resolve "$DOMAIN:443:127.0.0.1" "https://$DOMAIN/_next/static/$(cat .next/BUILD_ID)/_buildManifest.js")" = 200 ] ||
  die "The new site does not answer on $DOMAIN, so nothing was removed."

# name<TAB>folder for each old app, plus the folders of all other apps (a folder they share is never deleted).
PORTS=$(sort -u "$OLD/ports" 2>/dev/null | tr '\n' ' ' || true)
LISTENERS=""
for port in $PORTS; do LISTENERS="$LISTENERS $(ss -ltnpH "sport = :$port" | grep -oE 'pid=[0-9]+' | cut -d= -f2 | tr '\n' ' ' || true)"; done
FOUND=$(pm2 jlist 2>/dev/null | PORTS="$PORTS" LISTENERS="$LISTENERS" OLD_APP="${OLD_APP:-}" APP="$APP" node -e '
  const fs = require("fs");
  const out = fs.readFileSync(0, "utf8");
  const apps = JSON.parse(out.slice(out.indexOf("[")) || "[]");
  const words = (s) => (s || "").split(/\s+/).filter(Boolean);
  const { APP, OLD_APP } = process.env;
  const ports = words(process.env.PORTS);
  // The program that listens may be a child of the PM2 app (npm start), so look at its parents too.
  const pids = new Set();
  for (let pid of words(process.env.LISTENERS)) {
    while (pid && pid !== "0" && pid !== "1") {
      pids.add(pid);
      try { pid = fs.readFileSync(`/proc/${pid}/stat`, "utf8").replace(/^.*\) /, "").split(" ")[1]; } catch { break; }
    }
  }
  const uses = (a) => {
    const e = a.pm2_env;
    const args = [].concat(e.args || []).join(" ").match(/(?:-p|--port)[ =]?(\d+)/);
    return pids.has(String(a.pid)) || ports.includes(String(e.PORT ?? e.env?.PORT ?? "")) || (args && ports.includes(args[1]));
  };
  const old = apps.filter((a) => a.name !== APP && (OLD_APP ? a.name === OLD_APP : uses(a)));
  const names = [...new Set(old.map((a) => a.name))];
  for (const name of names) console.log(["old", name, old.find((a) => a.name === name).pm2_env.pm_cwd].join("\t"));
  for (const a of apps) if (!names.includes(a.name)) console.log(["other", a.name, a.pm2_env.pm_cwd].join("\t"));')

NAMES=$(printf '%s\n' "$FOUND" | awk -F'\t' '$1 == "old" { print $2 }')
if [ -z "$NAMES" ]; then
  echo "The old app was not found by its port (${PORTS:-none recorded}). Running apps:"
  printf '%s\n' "$FOUND" | awk -F'\t' -v app="$APP" '$1 == "other" && $2 != app { print "  " $2 "   " $3 }' | sort -u
  die "If one of them is the old Printoutly, run:  OLD_APP=its-name bash $0"
fi
[ "$(printf '%s\n' "$NAMES" | wc -l)" = 1 ] || die "More than one app matches: $(echo $NAMES). Choose one with OLD_APP=name."
NAME=$NAMES
DIR=$(printf '%s\n' "$FOUND" | awk -F'\t' '$1 == "old" { print $3; exit }')
DIR=$(readlink -f "$DIR" || true)

# The folder is only deleted when it is clearly one site's own folder.
KEEP=""
case "$DIR" in
  /www/wwwroot/?*) ;;
  *) KEEP="it is not inside /www/wwwroot" ;;
esac
if [ -z "$KEEP" ] && [ ! -d "$DIR" ]; then KEEP="it does not exist"; fi
while IFS=$'\t' read -r kind other folder; do
  [ "$kind" = other ] || continue
  folder=$(readlink -f "$folder" || true)
  case "$folder/" in "$DIR"/*) KEEP="the app '$other' runs from it" ;; esac
done <<< "$FOUND"
case "$APP_DIR/" in "$DIR"/*) KEEP="the new site is inside it" ;; esac

echo "Old Printoutly on this server:"
echo "  PM2 app:   $NAME"
echo "  Folder:    $DIR$([ -n "$KEEP" ] && echo "  (will be kept: $KEEP)" || echo "  ($(du -sh "$DIR" | cut -f1))")"
printf '\nThis stops the old app and deletes its folder, after saving an archive in %s.\n' "$OLD"
printf 'Type "remove" to go on: '
read -r answer || true
[ "${answer:-}" = remove ] || die "Nothing was removed."

if [ -z "$KEEP" ]; then
  ARCHIVE="$OLD/$(basename "$DIR")-$(date +%Y%m%d-%H%M%S).tar.gz"
  echo "Saving $ARCHIVE"
  (umask 077; mkdir -p "$OLD"; tar -czf "$ARCHIVE" --exclude=node_modules --exclude='.next*' -C "$(dirname "$DIR")" "$(basename "$DIR")") ||
    die "The archive could not be written, so nothing was removed."
  gzip -t "$ARCHIVE" || die "The archive is damaged, so nothing was removed."
fi
pm2 delete "$NAME" >/dev/null
pm2 save --force >/dev/null
if [ -z "$KEEP" ]; then rm -rf -- "$DIR"; fi

printf '\nOK   The old Printoutly is gone. '
if [ -z "$KEEP" ]; then echo "Its files are in $ARCHIVE ($(du -h "$ARCHIVE" | cut -f1))."; else echo "Its folder was kept: $KEEP."; fi
echo "     Its nginx file is in $OLD/nginx. Its database was not touched."
}

main "$@"
