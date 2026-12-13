#!/usr/bin/env bash
set -euo pipefail

if [ "$#" -ne 1 ]; then
  echo "usage: live-headers.sh <url>" >&2
  exit 2
fi

URL=$1
fail=0

if ! response=$(curl -ksS -D - -o /dev/null --max-time 15 "$URL" 2>/dev/null); then
  echo "FAIL $URL 에서 응답을 받지 못했습니다"
  exit 1
fi

header_of() {
  printf '%s\n' "$response" | tr -d '\r' | awk -v name="$(printf '%s' "$1" | tr '[:upper:]' '[:lower:]')" \
    'tolower($0) ~ "^" name ":" { sub(/^[^:]+:[ ]*/, ""); print; exit }'
}

expect_header() {
  local name=$1 want=$2 got
  got=$(header_of "$name")
  case "$got" in
    *"$want"*) printf 'PASS %s: %s\n' "$name" "$got" ;;
    *) printf 'FAIL %s: %s (기대 %s)\n' "$name" "${got:-없음}" "$want"; fail=1 ;;
  esac
}

expect_header Strict-Transport-Security "max-age=63072000"
expect_header Content-Security-Policy "default-src 'self'"
expect_header Content-Security-Policy "frame-ancestors 'none'"
expect_header X-Content-Type-Options "nosniff"
expect_header X-Frame-Options "DENY"
expect_header Referrer-Policy "strict-origin-when-cross-origin"
expect_header Permissions-Policy "geolocation=()"
expect_header Cross-Origin-Opener-Policy "same-origin-allow-popups"

if [ "$fail" -ne 0 ]; then
  echo "보안 헤더 검사 실패: $URL"
  exit 1
fi

echo "보안 헤더 확인: $URL"
