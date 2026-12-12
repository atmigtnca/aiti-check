#!/usr/bin/env bash
set -eEuo pipefail

if [ "$(id -u)" -ne 0 ]; then
  echo "run as root" >&2
  exit 1
fi

if [ "$#" -ne 2 ]; then
  echo "usage: publish.sh <dist-dir> <tag>" >&2
  exit 2
fi

DIST=$1
TAG=$2
SCRIPT_DIR=$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)
PUBLIC_URL=${AITI_PUBLIC_URL:-https://aiti.atmigtnca.dev}
WEB_ROOT=/var/www/aiti
RELEASES=$WEB_ROOT/releases
CURRENT=$WEB_ROOT/current
KEEP=5

case "$TAG" in
  ''|.|..|*[!A-Za-z0-9._-]*)
    echo "invalid tag" >&2
    exit 2
    ;;
esac

if [ ! -f "$DIST/index.html" ]; then
  echo "dist/index.html is missing" >&2
  exit 2
fi

reload_nginx() {
  if [ -d /run/systemd/system ]; then
    systemctl reload nginx
  else
    nginx -s reload
  fi
}

target=$RELEASES/$TAG
staging=$RELEASES/.staging-$TAG-$$
backup=$RELEASES/.backup-$TAG-$$
previous=
restore() {
  status=$?
  rm -rf "$staging"
  if [ -d "$backup" ]; then
    rm -rf "$target"
    mv "$backup" "$target"
  fi
  if [ -n "$previous" ]; then
    ln -sfn "$previous" "$CURRENT"
    nginx -t >/dev/null 2>&1 && reload_nginx >/dev/null 2>&1 || true
  fi
  exit "$status"
}
trap restore ERR

install -d -m 755 "$RELEASES"

if [ -L "$CURRENT" ]; then
  previous=$(readlink -f "$CURRENT")
fi

rm -rf "$staging"
mkdir -p "$staging"
cp -a "$DIST/." "$staging/"
chmod -R u=rwX,go=rX "$staging"

if [ -d "$target" ]; then
  mv "$target" "$backup"
fi
mv "$staging" "$target"

ln -sfn "$target" "$CURRENT"

nginx -t
reload_nginx

bash "$SCRIPT_DIR/live-headers.sh" "$PUBLIC_URL"

rm -rf "$backup"
backup=

current_target=$(readlink -f "$CURRENT")
releases=()
while IFS= read -r release; do
  releases+=("$release")
done < <(find "$RELEASES" -mindepth 1 -maxdepth 1 -type d ! -name '.staging-*' ! -name '.backup-*' -printf '%T@ %p\n' | sort -rn | cut -d' ' -f2-)

for release in "${releases[@]:$KEEP}"; do
  if [ "$(readlink -f "$release")" = "$current_target" ]; then
    continue
  fi
  rm -rf -- "$release"
done
