# Beer Tracker — обзор проекта

Что это, для кого, какие есть экраны и из чего собрано. Что умеет каждый экран — в [CAPABILITIES.md](./CAPABILITIES.md); остальные документы — в [DOCUMENTATION_INDEX.md](./DOCUMENTATION_INDEX.md).

---

## 1. Что это

**Beer Tracker** (в UI — «Трекер») — веб-приложение для **планирования спринтов поверх issue tracker**: **Яндекс Трекер**, **Jira** (Cloud / Data Center) или встроенный трекер otorva ([OTORVA_INTEGRATION.md](./OTORVA_INTEGRATION.md)). Провайдер выбирается на организацию и хранится в БД — см. [ISSUE_TRACKERS.md](./ISSUE_TRACKERS.md).

Оно **не заменяет** трекер как систему учёта задач. Задачи, статусы, спринты и доски живут во внешнем трекере; приложение даёт визуальный планер (свимлейн, бэклог, burndown, ретро, метрики, цели, квартальный роадмэп) с сохранением позиций, заметок и планов в собственной PostgreSQL, а также MCP-доступ для внешнего агента (Claude, Cursor…), который предлагает правки плана.

---

## 2. Для кого и зачем

| Аудитория | Зачем |
|-----------|--------|
| Команды разработки / QA | Планировать спринт по дням и людям, видеть загрузку, переносить задачи из бэклога |
| Тимлиды / PM | Цели спринта, метрики, burndown, ретро |
| Админы организации | Организации, команды, роли, подключение issue tracker, синхронизация снимков |
| Онбординг / community | Локальный или on-prem запуск community-сборки |

**Главная ценность:** быстрый визуальный план спринта с DnD, синхронизацией с подключённым трекером и учётом доступности людей (отпуска, больничные, дежурства).

---

## 3. Карта продукта (экраны)

Навигация верхнего уровня (шапка):

| Раздел | Query / путь | Назначение |
|--------|--------------|------------|
| **Планер** | `/`, `/planner/[boardId]/sprint/[sprintId]` | Основной планер спринта |
| · Бэклог | `?tab=backlog` | Задачи вне спринта, колонки спринтов |
| · Доска | `?tab=board` (по умолчанию) | Свимлейн по исполнителям / по фичам, канбан |
| · Диаграмма сгорания | `?tab=burndown` | Burndown SP/TP |
| · Ретро | `?tab=retro` | Доска ретроспективы |
| · Метрики | `?tab=metrics` | Дашборд спринтов доски по кварталу |
| · Роадмэп | `?tab=quarter` | Квартальный план организации: все команды в одной сетке недель ([правила](./QUARTERLY_PLAN_RULES.md)) |
| **Выбор доски** | `/select-board` | Первичный выбор доски трекера |
| **Настройка доступа** | `/auth-setup` | Учётка трекера (Yandex ID OAuth / Atlassian OAuth / Jira PAT) |
| **Вход / регистрация** | `/login`, `/register` | Аккаунт продукта |
| **Админка** | `/admin/*` | Организация, команды, трекер, планер, ретро, sync |
| **Демо** | `/demo/planner` | Планер на фикстурах без логина |
| **Согласие MCP** | `/mcp/oauth/consent` | OAuth-доступ внешнего агента |

Рабочий контекст: **организация** (tenant) + **доска** Tracker + **спринт**.

---

## 4. Интеграции и данные

```text
Пользователь (браузер)
    │  токен трекера (localStorage) + сессия продукта + X-Organization-Id
    ▼
Next.js (UI + /api/*)
    ├── Issue tracker API      — Yandex Tracker, Jira или otorva (спринты, доски, мутации, часть чтений)
    ├── PostgreSQL             — планер, tenant, staff, issue_snapshots
    │                            (снимки задач для бэклога и списков)
    ├── Redis + BullMQ (опц.)  — фоновый sync-worker (apps/sync-worker/)
    └── S3 (опц.)              — фото и файлы планера
```

**Аутентификация к трекеру:** пользовательский токен в браузере (`X-Tracker-Token`; для Jira Cloud OAuth — ещё `X-Tracker-Cloud-Id`). Токен организации для sync хранится зашифрованно в БД, env-fallback нет. Без учётки — редирект на `/auth-setup`. Провайдер организации: [ISSUE_TRACKERS.md](./ISSUE_TRACKERS.md).

**Плановый sync:** `POST /api/internal/sync/tick` + `pnpm sync-worker` при настроенном Redis.

Клиент ходит в API **только** через `lib/api/*` (`getPlannerBeerTrackerApi`), не через raw `fetch('/api/...')`.

---

## 5. Технологический стек

| Слой | Технологии |
|------|------------|
| UI | Next.js 16 (App Router), React 19, TypeScript |
| Стили | Tailwind CSS 4, Radix UI, дизайн-токены `--ds-*` |
| Состояние | TanStack React Query 5; MobX 6 (позиции, UI планера) |
| DnD | dnd-kit |
| HTTP / валидация | Axios, Zod 4 |
| БД | PostgreSQL (`pg`) |
| Очередь | Redis + BullMQ |
| Графики / стрелки | Recharts, react-xarrows |
| Редакторы | Tiptap (заметки, описание задачи), Excalidraw (диаграммы) |
| MCP | `@modelcontextprotocol/sdk` |
| Тесты / качество | Vitest, ESLint, Knip, Storybook |
| Тесты e2e | Playwright на `/demo/planner` и стенде со встроенным трекером |
| i18n | Словари `lib/i18n` (ru / en / kk), `pnpm check:i18n` |

---

## 6. Куда дальше

| Вопрос | Документ |
|--------|----------|
| Что умеет каждый экран | [CAPABILITIES.md](./CAPABILITIES.md) |
| Что убрано из продукта и что вне фокуса | [steering/product.md](./steering/product.md) |
| Как поставить и запустить | [INSTALL.md](./INSTALL.md) |
| Как устроен код: слои, состояние, каталоги | [ARCHITECTURE.md](../ARCHITECTURE.md), [STRUCTURE.md](./STRUCTURE.md) |
| API и таблицы БД | [API_BACKENDS.md](./API_BACKENDS.md), [DATABASE.md](./DATABASE.md) |
| Агент и MCP | [SPRINT_CONTEXT.md](./SPRINT_CONTEXT.md) |
