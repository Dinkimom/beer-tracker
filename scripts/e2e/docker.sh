#!/usr/bin/env bash
# Запускает Playwright в Linux-образе той же версии, что в package.json, против production-сервера на хосте.
# Визуальные эталоны снимаются и сверяются только так: шрифты и сглаживание macOS дают другие пиксели.
#
#   bash scripts/e2e/docker.sh --project=visual                       # сверить
#   bash scripts/e2e/docker.sh --project=visual --update-snapshots    # обновить эталоны
#
# Сервер: если на порту E2E_PORT (по умолчанию 3200) уже кто-то отвечает — он; иначе скрипт собирает и поднимает
# production-сервер (scripts/e2e/server.sh) и гасит его после прогона. Стенд регресса (`stand.sh audit`) зовёт этот же
# скрипт со своим портом и конфигом (`--config=playwright.stand.config.ts`), его сервер уже поднят.
#
# Браузер в контейнере ходит на http://localhost:<порт>, а не на host.docker.internal: внутри контейнера
# порт пробрасывается на хост. Иначе страница — не secure context (нет crypto.randomUUID) и чужой origin для
# Next dev (allowedDevOrigins) — тест видел бы не то приложение, что на хосте.
set -euo pipefail

cd "$(dirname "$0")/../.."

version="$(node -p "require('./node_modules/@playwright/test/package.json').version")"
port="${E2E_PORT:-3200}"
url="http://localhost:$port/demo/planner"

if ! curl -s -o /dev/null -f "$url"; then
  mkdir -p e2e/.results
  echo "Собираю и поднимаю production-сервер на :$port (лог — e2e/.results/server.log)…" >&2
  # Своя группа процессов: при выходе гасится и дочерний next-server.
  set -m
  bash scripts/e2e/server.sh "$port" >e2e/.results/server.log 2>&1 &
  server_pid=$!
  set +m
  trap 'kill -- "-$server_pid" 2>/dev/null || true' EXIT
  for _ in $(seq 1 600); do
    curl -s -o /dev/null -f "$url" && break
    kill -0 "$server_pid" 2>/dev/null || { tail -30 e2e/.results/server.log >&2; exit 1; }
    sleep 0.5
  done
  curl -s -o /dev/null -f "$url" || { echo "Сервер не ответил за 5 минут" >&2; exit 1; }
fi

# Браузеры делят ВМ Docker с остальными контейнерами хоста. --workers в аргументах перекрывает.
workers=(--workers=4)
for arg in "$@"; do
  case "$arg" in --workers*|-j*) workers=() ;; esac
done

forward="require('net').createServer((c) => { const u = require('net').connect($port, 'host.docker.internal'); \
c.pipe(u).pipe(c); c.on('error', () => u.destroy()); u.on('error', () => c.destroy()); }).listen($port, '127.0.0.1')"

# node_modules хоста монтируется как есть: @playwright/test — чистый JS, браузеры берутся из образа.
docker run --rm --ipc=host \
  -v "$PWD":/work -w /work \
  -e E2E_PORT="$port" \
  -e E2E_BASE_URL="http://localhost:$port" \
  -e E2E_STAND_PORT="${E2E_STAND_PORT:-}" \
  -e CI="${CI:-}" \
  -e E2E_AUDIT_UPDATE="${E2E_AUDIT_UPDATE:-}" \
  -e E2E_PERF="${E2E_PERF:-}" \
  --add-host=host.docker.internal:host-gateway \
  "mcr.microsoft.com/playwright:v${version}-noble" \
  bash -c 'node -e "$1" & sleep 0.5; shift; exec node node_modules/@playwright/test/cli.js test "$@"' _ "$forward" ${workers[@]+"${workers[@]}"} "$@"
