# Релиз Beer Tracker

Порядок релиза: проверки → коммиты → пины версии и CHANGELOG → `pnpm release` (пуш тега) → CI публикует
GitHub Release (`.github/workflows/release.yml`), образы Docker Hub (`.github/workflows/docker-hub.yml`) и демо
на GitHub Pages (`.github/workflows/demo-pages.yml`).

Это общая основа скилла `release-publish`. Варианты для инструментов — `.claude/skills/release-publish/SKILL.md`
и `.cursor/skills/release-publish/SKILL.md` — содержат только то, чем инструмент отличается, и ссылаются сюда.
Шаги релиза правятся здесь, в одном месте.

Образы локально не собирать: amd64 на Apple Silicon идёт под QEMU, это медленно и кончается нехваткой памяти.
Крайний случай, когда CI недоступен, — [docker-hub-local.md](./docker-hub-local.md).

## 1. Тип релиза

| Что сказано | Аргумент `pnpm release` |
|---|---|
| `major`, мажор | `major` |
| `minor`, минор | `minor` |
| `patch`, `fix`, фикс, патч | `patch` |
| версия `X.Y.Z` названа явно | `X.Y.Z` |

Тип не назван или неясен — спросить. Не выбирать самому. Следующую версию посчитать от `package.json`,
назвать один раз и дальше идти без подтверждений.

## 2. Рабочее дерево

```bash
node -p "require('./package.json').version"
git status -sb
git status --short
git log --oneline "v$(node -p "require('./package.json').version")"..HEAD
```

- Ветка `public-v1`, remote `public` → `Dinkimom/beer-tracker` (не `origin`).
- Есть незакоммиченные правки — **спросить**, включать ли их в релиз. Молча не коммитить. Включаем: прочитать
  diff и закоммитить отдельным `feat:` / `fix:` коммитом с описанием.
- Перед любым коммитом в релиз — проверки из [AGENTS.md](../../AGENTS.md#перед-тем-как-считать-задачу-сделанной);
  упала — остановиться.
- Сообщения коммитов: префикс Conventional Commits, заголовок по-русски, тело списком (стиль — в `git log`).
- Хуки падают с `ERR_PNPM_BAD_PM_VERSION` — `corepack prepare pnpm@<версия из packageManager> --activate`.

## 3. Пины и CHANGELOG

`VERSION` — следующая версия. Заменить на неё предыдущую:

1. `docker-compose.hub.yml` — `${BEER_TRACKER_TAG:-VERSION}` у `app` и `sync-worker` и комментарий в шапке.
2. `README.md` и `README.en.md` — бейдж версии и фраза с тегом опубликованного образа.
3. `CHANGELOG.md` — новый раздел сверху `## [VERSION] — YYYY-MM-DD`, внутри `### English`, затем `### Русский`.
   Короткие продуктовые пункты по коммитам с прошлого тега (их показывает Настройки → «Что нового»).
   Действия для операторов (новые переменные окружения, миграции БД, правки OAuth-приложений) — отдельными
   пунктами. Последний пункт на каждом языке — строка про образы Docker Hub (`dinkimom/beer-tracker` и
   `dinkimom/beer-tracker-sync-worker`, теги `VERSION` и `latest`, `linux/amd64`, `linux/arm64`).

В коммит идут только эти четыре файла:

```bash
git add docker-compose.hub.yml README.md README.en.md CHANGELOG.md
git commit -m "chore: Готовит pin образов к релизу VERSION"
```

## 4. Релиз и пуш

```bash
pnpm release -- <major|minor|patch|X.Y.Z> --push public
```

Команда поднимает версию в `package.json`, коммитит `chore: release vX.Y.Z` (signed-off), ставит тег `vX.Y.Z`
и пушит ветку, `main` и тег в `public`. Если запуск запрещён — остановиться и отдать пользователю эту команду;
ручным `git push` не обходить.

Упала после поднятия версии (husky, версия pnpm): убедиться, что в `package.json` новая версия, затем
`git commit -s -m "chore: release vX.Y.Z"`, `git tag -a vX.Y.Z -m "Beer Tracker vX.Y.Z"` и пуш ветки,
`HEAD:main` и тега в `public`.

## 5. CI

Репозиторий публичный, поэтому хватает GitHub API без `gh`:

```bash
SHA=$(git rev-parse HEAD)
curl -sS "https://api.github.com/repos/Dinkimom/beer-tracker/actions/runs?head_sha=$SHA&per_page=20"
```

На коммит тега ждём четыре прогона: `CI`, `Release`, `Docker Hub`, `Demo Pages`. За Docker Hub следить по
`/actions/runs/<id>/jobs` раз в 30 секунд, пока прогон не станет `completed`.

- Docker Hub собирает 4 задания параллельно (`runner` и `sync-worker` × amd64 на `ubuntu-latest`, arm64 на
  `ubuntu-24.04-arm`, около 5 минут), затем задания `Publish` собирают манифесты `VERSION` и `latest`.
- Падение на «Log in to Docker Hub» / «Username and password required» — секреты репозитория
  `DOCKERHUB_USERNAME` / `DOCKERHUB_TOKEN` пропали или истекли. Попросить пользователя поправить их в
  https://github.com/Dinkimom/beer-tracker/settings/secrets/actions и нажать «Re-run all jobs».
- Переопубликовать существующую версию: Actions → Docker Hub → Run workflow, `version=X.Y.Z`
  (для старой версии снять галочку `latest`).
- Другие падения: сначала прочитать упавший шаг и аннотации задания (`/check-runs/<job id>/annotations`).

Demo Pages собирает статический `/demo/planner` (`pnpm demo:pages`) и выкладывает
https://dinkimom.github.io/beer-tracker/demo/planner/. Один раз нужно Settings → Pages → Source: GitHub Actions.
Выложить без релиза: Actions → Demo Pages → Run workflow. После прогона открыть страницу и убедиться, что она работает.

## 6. Проверка

```bash
curl -sS "https://api.github.com/repos/Dinkimom/beer-tracker/releases/tags/vVERSION"
docker buildx imagetools inspect "dinkimom/beer-tracker:VERSION"
docker buildx imagetools inspect "dinkimom/beer-tracker-sync-worker:VERSION"
```

У обоих образов должны быть `linux/amd64` и `linux/arm64`; `latest` указывает на тот же digest, что `VERSION`.
Не оставлять `VERSION` / `latest` без `linux/amd64`: Cloud Run запускает только amd64 (`exec format error`).

## 7. Отчёт

Версия и тег, ссылка на GitHub Release, ссылка и итог прогона Docker Hub, образы с тегами и платформами,
прогон Demo Pages и адрес демо, статус CI на `main`, и всё, что пропущено или осталось пользователю
(нет секретов, запрещённая команда).

## Нельзя

- Выбирать тип релиза самому, если он не назван.
- Пушить тег релиза только в `origin`, когда есть `public`.
- Публиковать `VERSION` / `latest` без `linux/amd64`.
- Класть посторонние незакоммиченные файлы в коммит релиза.
