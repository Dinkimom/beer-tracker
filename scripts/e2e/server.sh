#!/usr/bin/env bash
# Production-сервер планера для e2e: собрать (`.next-e2e`, без вырезания console) и запустить `next start`.
# Против dev-сервера прогоны шли в разы дольше, а он сам занимал 4–8 ГБ: Turbopack компилирует страницы при
# первом заходе и держит граф в памяти. Сборка — около 30 с, сервер — сотни мегабайт.
#
#   bash scripts/e2e/server.sh <порт>              # собрать и запустить (на переднем плане)
#   E2E_SKIP_BUILD=1 bash scripts/e2e/server.sh <порт>   # запустить последнюю сборку
#
# Переменные окружения процесса доходят и до сборки, и до сервера (стенд передаёт свои: база, otorva, секреты).
# Две сборки сразу (`pnpm e2e` и `pnpm e2e:visual` в соседних терминалах) пишут в одну папку — запускать по очереди.
set -euo pipefail

cd "$(dirname "$0")/../.."

port="${1:?порт}"
export BEER_TRACKER_E2E_BUILD=1
export NEXT_TELEMETRY_DISABLED=1
# Сборке и серверу нужны секреты, чтобы стартовать; демо не ходит ни в базу, ни в трекер. Стенд задаёт свои.
export AUTH_SESSION_SECRET="${AUTH_SESSION_SECRET:-e2e-only-auth-session-secret-min-32-chars}"
export ORG_SECRETS_ENCRYPTION_KEY="${ORG_SECRETS_ENCRYPTION_KEY:-0000000000000000000000000000000000000000000000000000000000000000}"
export DB_MIGRATIONS_AUTO="${DB_MIGRATIONS_AUTO:-false}"

if [[ -z "${E2E_SKIP_BUILD:-}" ]]; then
  sh scripts/release/with-app-version.sh node_modules/.bin/next build >&2
fi

# `next start` при `output: standalone` предупреждает, но работает: standalone-сервер без копирования
# статики не поднять, а образ Docker собирается отдельно.
exec sh scripts/release/with-app-version.sh node_modules/.bin/next start --port "$port"
