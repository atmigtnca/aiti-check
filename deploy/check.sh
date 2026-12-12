#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")/.."

bash -n deploy/setup-vm.sh deploy/publish.sh deploy/check.sh

if command -v shellcheck >/dev/null 2>&1; then
  shellcheck deploy/*.sh
elif command -v docker >/dev/null 2>&1; then
  docker run --rm -v "$PWD":/r -w /r koalaman/shellcheck:stable deploy/*.sh
else
  echo "shellcheck is not available" >&2
  exit 1
fi

cert_dir=$(mktemp -d)
trap 'rm -rf "$cert_dir"' EXIT
openssl req -x509 -newkey rsa:2048 -nodes -days 1 \
  -subj "/CN=aiti.atmigtnca.dev" \
  -addext "subjectAltName=DNS:aiti.atmigtnca.dev" \
  -keyout "$cert_dir/origin.key" -out "$cert_dir/origin.pem" >/dev/null 2>&1

docker run --rm \
  -v "$PWD/deploy/nginx/aiti.conf":/etc/nginx/conf.d/default.conf:ro \
  -v "$cert_dir":/etc/aiti:ro \
  nginx:stable nginx -t

if command -v actionlint >/dev/null 2>&1; then
  actionlint .github/workflows/release.yml
else
  docker run --rm -v "$PWD":/repo -w /repo rhysd/actionlint:latest -color .github/workflows/release.yml
fi

echo "deploy checks passed"
