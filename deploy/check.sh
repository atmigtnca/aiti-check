#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")/.."

bash -n deploy/setup-vm.sh deploy/publish.sh deploy/live-headers.sh deploy/check.sh

if command -v shellcheck >/dev/null 2>&1; then
  shellcheck deploy/*.sh
elif command -v docker >/dev/null 2>&1; then
  docker run --rm -v "$PWD":/r -w /r koalaman/shellcheck:stable deploy/*.sh
else
  echo "shellcheck is not available" >&2
  exit 1
fi

cert_dir=$(mktemp -d)
web_root=$(mktemp -d)
container=""

cleanup() {
  if [ -n "$container" ]; then docker rm -f "$container" >/dev/null 2>&1 || true; fi
  rm -rf "$cert_dir" "$web_root"
}
trap cleanup EXIT

openssl req -x509 -newkey rsa:2048 -nodes -days 1 \
  -subj "/CN=aiti.atmigtnca.dev" \
  -addext "subjectAltName=DNS:aiti.atmigtnca.dev" \
  -keyout "$cert_dir/origin.key" -out "$cert_dir/origin.pem" >/dev/null 2>&1

chmod 755 "$web_root"
printf '<!doctype html><meta charset="utf-8"><title>aiti</title>\n' >"$web_root/index.html"
mkdir -p "$web_root/assets"
for _ in $(seq 1 120); do printf 'console.log("aiti");\n'; done >"$web_root/assets/app.js"
mkdir -p "$web_root/fonts"
printf 'woff2 sample\n' >"$web_root/fonts/sample.0123456789.woff2"
printf 'woff2 sample\n' >"$web_root/fonts/sample.woff2"
chmod 644 "$web_root/index.html"
chmod 755 "$web_root/assets"
chmod 644 "$web_root/assets/app.js"
chmod 755 "$web_root/fonts"
chmod 644 "$web_root/fonts/sample.0123456789.woff2"
chmod 644 "$web_root/fonts/sample.woff2"

docker run --rm \
  -v "$PWD/deploy/nginx/aiti.conf":/etc/nginx/conf.d/default.conf:ro \
  -v "$cert_dir":/etc/aiti:ro \
  nginx:stable nginx -t

if command -v actionlint >/dev/null 2>&1; then
  actionlint .github/workflows/release.yml
else
  docker run --rm -v "$PWD":/repo -w /repo rhysd/actionlint:latest -color .github/workflows/release.yml
fi

http_port=18089
https_port=18090
container=$(docker run -d --rm \
  -p "127.0.0.1:$http_port:80" \
  -p "127.0.0.1:$https_port:443" \
  -v "$PWD/deploy/nginx/aiti.conf":/etc/nginx/conf.d/default.conf:ro \
  -v "$cert_dir":/etc/aiti:ro \
  -v "$web_root":/var/www/aiti/current:ro \
  nginx:stable)

ready=0
for _ in $(seq 1 60); do
  if curl -fsS -o /dev/null "http://127.0.0.1:$http_port/index.html" 2>/dev/null; then ready=1; break; fi
  sleep 0.5
done
if [ "$ready" -ne 1 ]; then
  echo "FAIL nginx가 요청에 답하지 않음"
  docker logs "$container" 2>&1 | tail -20
  exit 1
fi

fail=0
header_of() {
  curl -ksS -D - -o /dev/null "$1" | tr -d '\r' | awk -v name="$(printf '%s' "$2" | tr '[:upper:]' '[:lower:]')" \
    'tolower($0) ~ "^" name ":" { sub(/^[^:]+:[ ]*/, ""); print; exit }'
}

expect_header() {
  local url=$1 name=$2 want=$3 got
  got=$(header_of "$url" "$name")
  case "$got" in
    *"$want"*) printf 'PASS header %s: %s\n' "$name" "$got" ;;
    *) printf 'FAIL header %s at %s: %s (want %s)\n' "$name" "$url" "${got:-없음}" "$want"; fail=1 ;;
  esac
}

absent_header() {
  local url=$1 name=$2 got
  got=$(header_of "$url" "$name")
  if [ -z "$got" ]; then printf 'PASS header %s 없음\n' "$name"; else printf 'FAIL header %s at %s: %s (없어야 함)\n' "$name" "$url" "$got"; fail=1; fi
}

https="https://127.0.0.1:$https_port"
http="http://127.0.0.1:$http_port"

expect_header "$https/" "Strict-Transport-Security" "max-age=63072000"
expect_header "$https/" "Content-Security-Policy" "frame-ancestors 'none'"
expect_header "$https/" "Content-Security-Policy" "script-src 'self'"
expect_header "$https/" "X-Content-Type-Options" "nosniff"
expect_header "$https/" "X-Frame-Options" "DENY"
expect_header "$https/" "Referrer-Policy" "strict-origin-when-cross-origin"
expect_header "$https/" "Permissions-Policy" "geolocation=()"
expect_header "$https/" "Cross-Origin-Opener-Policy" "same-origin-allow-popups"
expect_header "$https/" "Cache-Control" "no-cache"
expect_header "$https/index.html" "Cache-Control" "no-cache"
expect_header "$https/index.html" "Content-Security-Policy" "default-src 'self'"
expect_header "$https/assets/app.js" "Cache-Control" "max-age=31536000, immutable"
expect_header "$https/assets/app.js" "Content-Security-Policy" "default-src 'self'"
expect_header "$https/fonts/sample.0123456789.woff2" "Cache-Control" "public, max-age=31536000, immutable"
expect_header "$https/fonts/sample.woff2" "Cache-Control" "no-cache"
expect_header "$http/" "Content-Security-Policy" "default-src 'self'"
expect_header "$http/" "X-Content-Type-Options" "nosniff"
absent_header "$http/" "Strict-Transport-Security"

server_header=$(header_of "$https/" "Server")
if [ "$server_header" = "nginx" ]; then printf 'PASS header Server: nginx\n'; else printf 'FAIL header Server: %s (버전이 드러나지 않아야 함)\n' "$server_header"; fail=1; fi

gzip_headers=$(curl -ksS -H "Accept-Encoding: gzip" -D - -o /dev/null "$https/assets/app.js" | tr -d '\r')
if grep -qi '^content-encoding: gzip' <<<"$gzip_headers"; then
  printf 'PASS gzip assets\n'
else
  printf 'FAIL gzip assets\n'; fail=1
fi

if [ "$fail" -ne 0 ]; then
  echo "nginx headers FAIL"
  exit 1
fi

echo "deploy checks passed"
