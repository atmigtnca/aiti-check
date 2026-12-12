#!/usr/bin/env bash
set -euo pipefail

if [ "$(id -u)" -ne 0 ]; then
  echo "run as root" >&2
  exit 1
fi

SCRIPT_DIR=$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)
NGINX_CONF_SOURCE="${NGINX_CONF_SOURCE:-$SCRIPT_DIR/nginx/aiti.conf}"
WEB_ROOT=/var/www/aiti
RELEASES=$WEB_ROOT/releases
CURRENT=$WEB_ROOT/current
CERT_DIR=/etc/aiti

if ! command -v nginx >/dev/null 2>&1; then
  apt-get update -qq
  DEBIAN_FRONTEND=noninteractive apt-get install -y -qq nginx
fi

install -d -m 755 "$WEB_ROOT" "$RELEASES"
install -d -m 750 "$CERT_DIR"

if [ -n "${ORIGIN_CERT_FILE:-}" ] && [ -n "${ORIGIN_KEY_FILE:-}" ]; then
  install -m 600 -o root -g root "$ORIGIN_CERT_FILE" "$CERT_DIR/origin.pem"
  install -m 600 -o root -g root "$ORIGIN_KEY_FILE" "$CERT_DIR/origin.key"
elif [ -n "${ORIGIN_CERT:-}" ] && [ -n "${ORIGIN_KEY:-}" ]; then
  printf '%s\n' "$ORIGIN_CERT" > "$CERT_DIR/origin.pem"
  printf '%s\n' "$ORIGIN_KEY" > "$CERT_DIR/origin.key"
  chown root:root "$CERT_DIR/origin.pem" "$CERT_DIR/origin.key"
  chmod 600 "$CERT_DIR/origin.pem" "$CERT_DIR/origin.key"
elif [ ! -s "$CERT_DIR/origin.pem" ] || [ ! -s "$CERT_DIR/origin.key" ]; then
  echo "origin certificate and key are required" >&2
  exit 1
fi

chown root:root "$CERT_DIR/origin.pem" "$CERT_DIR/origin.key"
chmod 600 "$CERT_DIR/origin.pem" "$CERT_DIR/origin.key"

install -m 644 "$NGINX_CONF_SOURCE" /etc/nginx/conf.d/aiti.conf
rm -f /etc/nginx/sites-enabled/default

if [ ! -e "$CURRENT" ] && [ ! -L "$CURRENT" ]; then
  ln -sfn "$RELEASES" "$CURRENT"
fi

nginx -t

if [ -d /run/systemd/system ]; then
  systemctl enable nginx
  systemctl restart nginx
elif ! nginx -s reload >/dev/null 2>&1; then
  nginx
fi
