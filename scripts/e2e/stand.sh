#!/usr/bin/env bash
# Стенд регресса на встроенном трекере otorva: пустые PostgreSQL и otorva (docker-compose.stand.yml)
# и отдельный dev-сервер планера хоста на порту стенда. Рабочий стек (pnpm docker:dev) не трогается.
#
#   bash scripts/e2e/stand.sh up [--seeded]   # поднять с нуля (старый стенд сносится); --seeded — сразу с данными
#   bash scripts/e2e/stand.sh down            # опустить и стереть данные
#   bash scripts/e2e/stand.sh run [аргументы playwright]    # up → сид → e2e/stand → down (pnpm e2e:stand)
#   bash scripts/e2e/stand.sh test [аргументы playwright]   # спеки на поднятом стенде с данными, без повторного сида
#   bash scripts/e2e/stand.sh audit [аргументы playwright]  # аудит интерфейса админки на поднятом стенде (Docker)
#   bash scripts/e2e/stand.sh snapshot <имя> | restore <имя>   # снимок данных стенда и возврат к нему
#
# Снимки — данные баз планера и otorva (схема не трогается, серверы не перезапускаются): `empty` снимает up,
# `seeded` — сид (e2e/stand/seed.setup.ts: организация, команды, люди, сессии админа, тимлида и участника).
# Спеки возвращают стенд к снимку перед своим файлом, поэтому могут сохранять и не зависят от порядка.
#
# Порты: планер STAND_PORT (3100), PostgreSQL 55432, Redis 56379, otorva 58090.
# otorva — готовые образы Docker Hub (OTORVA_IMAGE / OTORVA_MIGRATE_IMAGE), перед подъёмом скачивается свежий.
# Лог dev-сервера — e2e/.results/stand/next.log. STAND_KEEP=1 — не опускать после run (разбор падений).
set -euo pipefail

cd "$(dirname "$0")/../.."

port="${STAND_PORT:-3100}"
db_port="${STAND_DB_PORT:-55432}"
redis_port="${STAND_REDIS_PORT:-56379}"
otorva_port="${STAND_OTORVA_PORT:-58090}"
state_dir="e2e/.results/stand"
pid_file="$state_dir/next.pid"
compose=(docker compose -f docker-compose.stand.yml)
# Секрет служебных роутов планера (`/api/internal/*`) — только для стенда: сброс кэша сервера после restore.
internal_secret="stand-only-internal-secret-0123456789"
databases=(beer_tracker otorva)

stop_next() {
  if [[ -f "$pid_file" ]]; then
    # Процесс запущен своей группой (setsid/set -m): гасим всю группу, включая дочерний next-server.
    kill -- "-$(cat "$pid_file")" 2>/dev/null || kill "$(cat "$pid_file")" 2>/dev/null || true
    rm -f "$pid_file"
  fi
}

down() {
  stop_next
  STAND_DB_PORT="$db_port" STAND_REDIS_PORT="$redis_port" STAND_OTORVA_PORT="$otorva_port" \
    "${compose[@]}" down -v --remove-orphans >/dev/null 2>&1 || true
}

wait_url() {
  local url="$1" seconds="$2" i=0
  until curl -s -o /dev/null -f "$url"; do
    i=$((i + 1))
    if (( i > seconds * 2 )); then
      echo "Нет ответа от $url за ${seconds} с" >&2
      return 1
    fi
    sleep 0.5
  done
}

up() {
  down
  if curl -s -o /dev/null "http://localhost:$port"; then
    echo "Порт $port занят — задайте STAND_PORT" >&2
    exit 1
  fi
  mkdir -p "$state_dir"
  STAND_DB_PORT="$db_port" STAND_REDIS_PORT="$redis_port" STAND_OTORVA_PORT="$otorva_port" \
    "${compose[@]}" pull --quiet otorva-migrate otorva ||
    echo "Не удалось скачать образы otorva — стенд поднимется на локальных" >&2
  STAND_DB_PORT="$db_port" STAND_REDIS_PORT="$redis_port" STAND_OTORVA_PORT="$otorva_port" \
    "${compose[@]}" up -d --wait

  # Переменные окружения сильнее .env хоста: стенд не видит рабочую базу, трекер и OAuth.
  set -m
  env \
    POSTGRES_HOST=127.0.0.1 POSTGRES_PORT="$db_port" POSTGRES_DB=beer_tracker \
    POSTGRES_USER=postgres POSTGRES_PASSWORD=stand-only-postgres BEER_TRACKER_SCHEMA=public \
    DB_MIGRATIONS_AUTO=true DB_CONTRACT_MODE=native DB_CONTRACT_PREFLIGHT_STRICT=false \
    REDIS_URL="redis://127.0.0.1:$redis_port" \
    AUTH_SESSION_SECRET=stand-only-auth-session-secret-0123456789 \
    ORG_SECRETS_ENCRYPTION_KEY=5374616e642d6f6e6c792d6f72672d736563726574732d6b65792d3031323334 \
    OTORVA_ENABLED=1 OTORVA_API_URL="http://127.0.0.1:$otorva_port/api/v1" \
    OTORVA_BOOTSTRAP_TOKEN=stand-only-otorva-bootstrap-0123456789abcdef \
    YANDEX_OAUTH_CLIENT_ID= YANDEX_OAUTH_CLIENT_SECRET= \
    ATLASSIAN_OAUTH_CLIENT_ID= ATLASSIAN_OAUTH_CLIENT_SECRET= \
    S3_ACCESS_KEY= S3_SECRET_KEY= SYNC_CRON_SECRET="$internal_secret" \
    pnpm dev:skip-lint --port "$port" >"$state_dir/next.log" 2>&1 &
  echo $! >"$pid_file"
  set +m

  wait_url "http://localhost:$port/register" 240
  snapshot empty
  echo "Стенд: планер http://localhost:$port, otorva http://127.0.0.1:$otorva_port"
}

db_sh() {
  "${compose[@]}" exec -T db sh -euc "$1"
}

# Данные обеих баз — в файлы внутри контейнера базы (живут до down).
snapshot() {
  local name="${1:?имя снимка}" database
  for database in "${databases[@]}"; do
    # pg_dump предупреждает о циклических внешних ключах otorva — restore грузит данные с выключенными триггерами.
    db_sh "pg_dump -U postgres --data-only --disable-triggers -d $database >/tmp/stand-$name-$database.sql 2>/tmp/stand-dump.err || { cat /tmp/stand-dump.err >&2; exit 1; }"
  done
}

# Очистить все таблицы и залить данные снимка одной транзакцией: схема и соединения серверов остаются.
restore() {
  local name="${1:?имя снимка}" database
  local truncate="SELECT 'TRUNCATE ' || string_agg(format('%I.%I', schemaname, tablename), ', ') || ' RESTART IDENTITY CASCADE;' FROM pg_tables WHERE schemaname NOT IN ('pg_catalog', 'information_schema')"
  for database in "${databases[@]}"; do
    db_sh "test -f /tmp/stand-$name-$database.sql || { echo 'Нет снимка $name — сначала: stand.sh up${name:+ (для seeded — up --seeded)}' >&2; exit 1; }
      { echo 'BEGIN;'; psql -U postgres -d $database -XAtc \"$truncate\"; cat /tmp/stand-$name-$database.sql; echo 'COMMIT;'; } |
        psql -U postgres -d $database -X -q -v ON_ERROR_STOP=1 >/dev/null"
  done
  "${compose[@]}" exec -T redis redis-cli FLUSHALL >/dev/null
  # Сервер планера держит ответы трекера в памяти — после отката данных они устарели.
  curl -s -f -o /dev/null -X POST -H "x-sync-cron-secret: $internal_secret" "http://localhost:$port/api/internal/cache/reset"
}

# Аудит интерфейса админки (e2e/stand/admin.audit.ts) в Linux-образе Playwright, как аудит демо: обрезка текста
# зависит от шрифтов. Только читает, поэтому данные возвращаются к снимку один раз — до запуска.
audit() {
  restore seeded
  # На раннере CI два ядра на dev-сервер, базу и браузеры: четыре воркера не укладываются в таймаут теста.
  local workers=()
  [[ -z "${CI:-}" ]] || workers=(--workers=2)
  E2E_PORT="$port" E2E_STAND_PORT="$port" bash scripts/e2e/docker.sh --config=playwright.stand.config.ts \
    --no-deps --project=stand-audit --project=stand-audit-en ${workers[@]+"${workers[@]}"} "$@"
}

playwright_stand() {
  E2E_STAND_PORT="$port" E2E_STAND_OTORVA_URL="http://127.0.0.1:$otorva_port/api/v1" \
    pnpm exec playwright test --config=playwright.stand.config.ts "$@"
}

case "${1:-}" in
  up)
    up
    if [[ "${2:-}" == "--seeded" ]]; then
      playwright_stand --project=stand-seed
    fi
    ;;
  down) down ;;
  snapshot) snapshot "${2:-}" ;;
  restore) restore "${2:-}" ;;
  run)
    shift
    up
    status=0
    playwright_stand --project=stand "$@" || status=$?
    # Аудит админки — после спек и только на полном прогоне: с аргументами гоняют выбранное.
    if [[ $# -eq 0 ]]; then
      audit || status=$?
    fi
    [[ -n "${STAND_KEEP:-}" ]] || down
    exit "$status"
    ;;
  test)
    shift
    playwright_stand --no-deps --project=stand "$@"
    ;;
  audit)
    shift
    audit "$@"
    ;;
  *)
    echo "usage: $0 up [--seeded] | down | run [playwright args] | test [playwright args] | audit [playwright args] | snapshot <name> | restore <name>" >&2
    exit 2
    ;;
esac
