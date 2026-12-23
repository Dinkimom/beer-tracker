#!/usr/bin/env bash
# Поиск секретов gitleaks (AGENTS.md, «Безопасность»): вся история git и проиндексированные правки.
# Рабочую папку целиком не сканирует — там локальный .env с настоящими секретами, он в git не идёт.
# Известные находки истории — в .gitleaksignore. Нужен Docker; версия образа — та же, что в security.yml.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
IMAGE="zricethezav/gitleaks:v8.30.0"

run() {
  docker run --rm -v "$ROOT:/repo:ro" -w /repo "$IMAGE" git /repo --redact --no-banner "$@"
}

echo "gitleaks: история git"
run
echo "gitleaks: проиндексированные правки"
run --pre-commit --staged
