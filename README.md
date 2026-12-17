<h1 align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="./docs/media/logo-button-dark.png" />
    <source media="(prefers-color-scheme: light)" srcset="./docs/media/logo-button-light.png" />
    <img src="./docs/media/logo-button-light.png" alt="Beer Tracker" height="44" />
  </picture>
</h1>

<p align="center">
  <strong>Русский</strong> · <a href="./README.en.md">English</a>
</p>

<p align="center">
  <strong>Планер спринтов для Яндекс Трекера и Jira</strong><br />
  Раскладывает задачи по людям и дням, ведёт бэклог, роадмэп на квартал, цели и burndown. План может предложить ИИ-агент. Сами задачи остаются в трекере.
</p>

<p align="center">
  <a href="./LICENSE"><img alt="License" src="https://img.shields.io/badge/license-Apache%202.0-blue.svg" /></a>
  <a href="https://hub.docker.com/r/dinkimom/beer-tracker"><img alt="Docker Hub" src="https://img.shields.io/badge/docker-dinkimom%2Fbeer--tracker-2496ED?logo=docker&logoColor=white" /></a>
  <a href="./CHANGELOG.md"><img alt="Version" src="https://img.shields.io/badge/version-1.47.0-informational" /></a>
</p>

<p align="center">
  <a href="https://dinkimom.github.io/beer-tracker/demo/planner/"><img alt="Попробовать демо" src="https://img.shields.io/badge/%E2%96%B6_%D0%9F%D0%BE%D0%BF%D1%80%D0%BE%D0%B1%D0%BE%D0%B2%D0%B0%D1%82%D1%8C_%D0%B4%D0%B5%D0%BC%D0%BE-%D0%B1%D0%B5%D0%B7_%D0%B2%D1%85%D0%BE%D0%B4%D0%B0_%D0%B8_%D1%83%D1%81%D1%82%D0%B0%D0%BD%D0%BE%D0%B2%D0%BA%D0%B8-F59E0B?style=for-the-badge" /></a><br />
  <sub>Демо работает прямо в браузере на тестовых данных: доска, бэклог, роадмэп, ретро и метрики. Правки живут до перезагрузки вкладки.</sub>
</p>

<p align="center">
  <a href="#планер">Планер</a> ·
  <a href="#агент">Агент</a> ·
  <a href="#роадмэп">Роадмэп</a> ·
  <a href="#бэклог">Бэклог</a> ·
  <a href="#burndown">Burndown</a> ·
  <a href="#метрики">Метрики</a> ·
  <a href="#факт">Факт</a> ·
  <a href="#ретро">Ретро</a> ·
  <a href="#совместная-работа">Совместная работа</a> ·
  <a href="#где-используется">Где используется</a> ·
  <a href="#быстрый-старт">Старт</a> ·
  <a href="#mcp-для-агентов">MCP</a>
</p>

## Планер

Сетка строится по рабочим дням спринта из трекера. День делится на 2, 3 или 4 слота, по умолчанию на три. У каждого разработчика и тестировщика своя дорожка.

Доску можно смотреть по людям, по фичам или канбаном по статусам. Рядом с именем видно, сколько из своей velocity человек уже занял и на сколько перегружен. Карточки раскладываются по строкам сами. Если выключить автосортировку, задачи и заметки можно расставить вручную, и эту раскладку увидит вся команда.

Карточку можно перетащить мышкой, а длительность поменять, потянув за край. Отпуска, больничные и дежурства видны на тех же дорожках. Справа список задач спринта.

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="./docs/media/drag-resize-dark.webp" />
    <source media="(prefers-color-scheme: light)" srcset="./docs/media/drag-resize-light.webp" />
    <img src="./docs/media/drag-resize-light.webp" alt="Перенос карточки и смена длительности" width="900" />
  </picture>
</p>

Связь между задачами рисуется инструментом Link: клик по одной карточке, потом по другой, и связь сохраняется в трекере.

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="./docs/media/link-dark.webp" />
    <source media="(prefers-color-scheme: light)" srcset="./docs/media/link-light.webp" />
    <img src="./docs/media/link-light.webp" alt="Связь между задачами" width="900" />
  </picture>
</p>

По ходу спринта на доску можно клеить заметки, чтобы ничего не забыть: в них работают ссылки, чеклисты и реакции.

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="./docs/media/note-dark.webp" />
    <source media="(prefers-color-scheme: light)" srcset="./docs/media/note-light.webp" />
    <img src="./docs/media/note-light.webp" alt="Заметка с чеклистом на доске" width="900" />
  </picture>
</p>

## Агент

План спринта можно поручить ИИ-агенту: Claude, Cursor или другому клиенту с MCP. Он читает доску, загрузку людей, цели и связи и предлагает правки: кому отдать задачу, что взять из бэклога, что снять или перенести в следующий спринт.

Предложение ложится на доску черновиком. На каждой карточке подписано, что меняется, стрелки «‹ ›» ведут от правки к правке. Принять или отклонить можно каждую отдельно или все сразу, и до этого план остаётся прежним.

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="./docs/media/agent-dark.webp" />
    <source media="(prefers-color-scheme: light)" srcset="./docs/media/agent-light.webp" />
    <img src="./docs/media/agent-light.webp" alt="Предложение агента на доске: обход правок и подтверждение" width="900" />
  </picture>
</p>

Просьбу агенту можно оставить в чате прямо в планере, там же обсудить черновик и попросить переделать. Небольшую задачу можно отдать ему и в код: кнопка «Агенту» в меню карточки. Как подключить агента, написано в разделе [MCP для агентов](#mcp-для-агентов).

## Роадмэп

План на квартал, общий для всей организации: команды в одной сетке недель, внутри направления, эпики и задачи. Строку можно завести вручную или привязать к трекеру, тогда название и статус придут оттуда. Людей назначают с точностью до рабочего дня, в фазе discovery или delivery.

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="./docs/media/roadmap-dark.webp" />
    <source media="(prefers-color-scheme: light)" srcset="./docs/media/roadmap-light.webp" />
    <img src="./docs/media/roadmap-light.webp" alt="Роадмэп: назначение человека на эпик и задачи эпика" width="900" />
  </picture>
</p>

Роадмэп связан со спринтами. Цели спринта видны в строках плана, а если доска спринта разошлась с кварталом, это видно в шапке, и вы сами выбираете, что синхронизировать. План показывает пересечения, отпуска и дежурства, хранит историю версий и принимает черновики агента.

## Бэклог

Задачи вне спринта: фильтры по статусу и исполнителям, перенос в активный спринт.

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="./docs/media/backlog-dark.webp" />
    <source media="(prefers-color-scheme: light)" srcset="./docs/media/backlog-light.webp" />
    <img src="./docs/media/backlog-light.webp" alt="Бэклог" width="900" />
  </picture>
</p>

## Burndown

Story Points и Test Points по дням спринта, идеальная линия и отметка текущего дня.

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="./docs/media/burndown-dark.webp" />
    <source media="(prefers-color-scheme: light)" srcset="./docs/media/burndown-light.webp" />
    <img src="./docs/media/burndown-light.webp" alt="Burndown SP/TP" width="900" />
  </picture>
</p>

## Метрики

Дашборд доски за 2–8 кварталов: say/do, velocity, cycle time, перенос задач и доля багов, каждая цифра в сравнении с прошлым кварталом. Ниже графики по спринтам: сколько взяли и сколько закрыли, куда ушла работа, где задачи ждут. Данные можно отфильтровать по команде и выгрузить в CSV.

У каждого спринта есть пивскор: до 100 очков и пяти кружек за цели, выполнение обещанного, тестирование, стабильность объёма, поток и ритм. Пока спринт идёт, в шапке доски виден прогноз.

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="./docs/media/metrics-dark.webp" />
    <source media="(prefers-color-scheme: light)" srcset="./docs/media/metrics-light.webp" />
    <img src="./docs/media/metrics-light.webp" alt="Метрики спринтов по кварталам" width="900" />
  </picture>
</p>

## Факт

Sync забирает из трекера историю статусов, и на свимлейне появляется **таймлайн факта**: когда задача была в работе, на ревью и в тесте. Он рисуется рядом с планом и не заменяет его.

Синхронизация запускается из `/admin/sync`. Для инкрементального sync по расписанию нужны Redis и `pnpm sync-worker`, полный rescan работает и без воркера. Подробнее в [INSTALL.md](./docs/INSTALL.md).

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="./docs/media/fact-timeline-dark.webp" />
    <source media="(prefers-color-scheme: light)" srcset="./docs/media/fact-timeline-light.webp" />
    <img src="./docs/media/fact-timeline-light.webp" alt="Таймлайн факта на свимлейне" width="900" />
  </picture>
</p>

## Ретро

Колонки, заметки, картинки, комментарии и реакции. В боковой панели разобран пивскор спринта, а в блоке **«Факты»** видно, что закрыли, добавили, сняли и перенесли, а ещё cycle time и узкие места по changelog. Договорённости с ретро переезжают в следующий спринт.

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="./docs/media/retro-dark.webp" />
    <source media="(prefers-color-scheme: light)" srcset="./docs/media/retro-light.webp" />
    <img src="./docs/media/retro-light.webp" alt="Доска ретроспринта" width="900" />
  </picture>
</p>

## Совместная работа

Когда в спринте работают несколько человек, видно, кто сейчас на доске и что делает: аватары в шапке и на карточках, рядом действие (смотрит, двигает, редактирует, меняет длительность). Пока кто-то тащит карточку, у остальных она заблокирована. Позиции, задачи, связи, комментарии и ретро обновляются без перезагрузки страницы. Есть общий таймер спринта.

Если инстансов несколько, нужен Redis. Без него realtime работает только внутри одного процесса.

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="./docs/media/collaboration-dark.webp" />
    <source media="(prefers-color-scheme: light)" srcset="./docs/media/collaboration-light.webp" />
    <img src="./docs/media/collaboration-light.webp" alt="Совместная работа: presence на доске" width="900" />
  </picture>
</p>

## Где используется

Компании, которые планируют спринты в Beer Tracker.

<!-- adopters: тот же порядок, что в docs/companies.md. Пара файлов docs/media/companies/<id>-light.svg и <id>-dark.svg. -->
<p align="center">
  <a href="https://www.yclients.com">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="./docs/media/companies/yclients-dark.svg" />
      <source media="(prefers-color-scheme: light)" srcset="./docs/media/companies/yclients-light.svg" />
      <img src="./docs/media/companies/yclients-light.svg" alt="YCLIENTS" height="40" />
    </picture>
  </a>
</p>

## Быстрый старт

Сначала посмотреть, как всё устроено, можно без установки — в [демо](https://dinkimom.github.io/beer-tracker/demo/planner/).

```bash
cp env.example .env
# POSTGRES_PASSWORD, AUTH_SESSION_SECRET (≥32), ORG_SECRETS_ENCRYPTION_KEY (64 hex)
docker compose -f docker-compose.yml -f docker-compose.hub.yml up -d
```

Откройте [http://localhost:3000](http://localhost:3000) и подключите трекер. Образы лежат на Docker Hub: [`dinkimom/beer-tracker`](https://hub.docker.com/r/dinkimom/beer-tracker), тег `1.47.0`.

Установка, S3, sync и запуск из исходников описаны в [docs/INSTALL.md](./docs/INSTALL.md), выбор трекера для организации — в [docs/ISSUE_TRACKERS.md](./docs/ISSUE_TRACKERS.md).

## MCP для агентов

MCP-сервер работает на вашем же инстансе. Клиент (Cursor, Claude Desktop или Claude Code) открывает браузер, вы входите и подтверждаете доступ, после чего клиент получает Bearer-токен со scope `mcp:tools`. Подробнее в [SPRINT_CONTEXT.md](./docs/SPRINT_CONTEXT.md).

Правки плана спринта и квартала агент предлагает, а применяются они после вашего подтверждения. Перенос задач между спринтами, отпуска, ретро и состав команд он записывает сразу, без черновика на доске. Что он умеет:

- найти спринт (`search_sprints`) и получить planning graph: позиции, capacity, цели, заметки, связи (`get_sprint_context`, `get_sprint_capacity`);
- найти задачи и людей (`search_issues`, `resolve_person`), открыть задачу и её snapshot;
- предложить правки (`propose_plan_patch`) и применить их (`apply_plan_patch`);
- перенести задачи в другой спринт или в бэклог (`move_issues_to_sprint`);
- отвечать в чате планера (`list_agent_sessions`, `reply_agent_session`) и брать задачу в разработку (`get_task_brief`, `transition_issue`);
- читать и править доску ретро (`get_retro_board`, `apply_retro_board`);
- читать и заполнять квартальный план и отпуска команд (`get_quarterly_plan`, `propose_quarterly_plan` — черновиком, который вы принимаете на доске, `apply_availability_events`);
- смотреть состав команд и, если вы администратор организации, менять его (`get_team_composition`, `search_tracker_users`, `apply_team_composition`).

| Запрос | Что происходит |
|--------|----------------|
| «Какие риски в спринте Demo 2615?» | Агент смотрит capacity и пересечения и коротко пишет, кто перегружен |
| «Запланируй DEMO-101 на Алису» | Агент предлагает позиции и заметки, человек смотрит превью и применяет |
| «Подготовь ретро по Demo 2614» | Агент собирает факты спринта и раскладывает черновые карточки на доске |

```json
{
  "mcpServers": {
    "beer-tracker-planning": {
      "url": "https://<your-bt-host>/api/mcp"
    }
  }
}
```

## Документация

| Документ | О чём |
|----------|--------|
| [Установка](./docs/INSTALL.md) | Docker, dev, env, sync |
| [Issue trackers](./docs/ISSUE_TRACKERS.md) | Яндекс Трекер и Jira |
| [Возможности](./docs/CAPABILITIES.md) | Полный список функций |
| [Обзор](./docs/PROJECT_OVERVIEW.md) | Для кого продукт и какие в нём экраны |
| [Sprint context / MCP](./docs/SPRINT_CONTEXT.md) | Planning graph и ретро для агентов |
| [Индекс](./docs/DOCUMENTATION_INDEX.md) | Вся документация |

## Участие в разработке

Коммиты подписываются по [DCO](https://developercertificate.org/) (`git commit -s`), правила в [CONTRIBUTING.md](./CONTRIBUTING.md). Об уязвимостях сообщайте по [SECURITY.md](./SECURITY.md).

Стек и слои описаны в [ARCHITECTURE.md](./ARCHITECTURE.md), слоты для скриншотов — в [docs/media/README.md](./docs/media/README.md). Как добавить компанию в «Где используется», написано в [docs/companies.md](./docs/companies.md).

Планировщик эпиков и прежний квартальный план из продукта убраны, вместо них [роадмэп](#роадмэп). Причины и то, что ещё в работе, описаны в [product steering](./docs/steering/product.md).

## Лицензия

[Apache License 2.0](./LICENSE), атрибуция в [NOTICE](./NOTICE).
