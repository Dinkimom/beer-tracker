# Индекс документации Beer Tracker

Каждый документ назван здесь один раз и отвечает на один вопрос. Правила кода и обязательные проверки — в [AGENTS.md](../AGENTS.md), этот файл только про то, где что лежит.

## С чего начать

| Кто вы | Читать по порядку |
|--------|-------------------|
| Хочу понять, что это | [README.md](../README.md) → [PROJECT_OVERVIEW.md](./PROJECT_OVERVIEW.md) |
| Ставлю у себя | [INSTALL.md](./INSTALL.md) → [ISSUE_TRACKERS.md](./ISSUE_TRACKERS.md) → [SYNC.md](./SYNC.md) |
| Пишу код (человек или агент) | [AGENTS.md](../AGENTS.md) → [ARCHITECTURE.md](../ARCHITECTURE.md) → [BUSINESS_RULES.md](./BUSINESS_RULES.md) → [STRUCTURE.md](./STRUCTURE.md) |
| Проверяю изменение | [AGENT_TESTING_GUIDE.md](./AGENT_TESTING_GUIDE.md) → [TEST_CASES.md](./TEST_CASES.md) |

## Продукт

| Документ | На какой вопрос отвечает |
|----------|--------------------------|
| [README.md](../README.md), [README.en.md](../README.en.md) | Посадочная: что это и зачем (ru / en) |
| [PROJECT_OVERVIEW.md](./PROJECT_OVERVIEW.md) | Обзор: что это, для кого, карта экранов, интеграции, стек |
| [CAPABILITIES.md](./CAPABILITIES.md) | Что умеет каждый экран |
| [steering/product.md](./steering/product.md) | Что в продукте, что из него убрано и почему, что вне фокуса |
| [BUSINESS_RULES.md](./BUSINESS_RULES.md) | Правила кора: раскладка, поинты, «сделано», сгорание — и где они закреплены тестами |
| [QUARTERLY_PLAN_RULES.md](./QUARTERLY_PLAN_RULES.md) | Правила квартального плана (вкладка «Роадмэп») и что в нём ещё к реализации |
| [CHANGELOG.md](../CHANGELOG.md) | Что вышло в каждом релизе |
| [companies.md](./companies.md) | Кто уже пользуется и как добавить логотип на посадочную |

## Установка и эксплуатация

| Документ | На какой вопрос отвечает |
|----------|--------------------------|
| [INSTALL.md](./INSTALL.md) | Как поставить и запустить: Docker Hub, исходники, env, S3 |
| [ISSUE_TRACKERS.md](./ISSUE_TRACKERS.md) | Как подключить Яндекс Трекер или Jira |
| [OTORVA_INTEGRATION.md](./OTORVA_INTEGRATION.md) | Встроенный трекер otorva: что сделано, как включить, открытые вопросы |
| [SYNC.md](./SYNC.md) | Как работает синхронизация трекер → БД и как её диагностировать |
| [DATABASE.md](./DATABASE.md) | Как применяется схема, как добавить миграцию, права роли БД, какие таблицы за что отвечают |
| [SECURITY.md](../SECURITY.md) | Как сообщить об уязвимости |

## Разработка

| Документ | На какой вопрос отвечает |
|----------|--------------------------|
| [AGENTS.md](../AGENTS.md) | Правила, слои, проверки перед сдачей, команды |
| [ARCHITECTURE.md](../ARCHITECTURE.md) | Где живут данные и состояние: HTTP-слои, React Query, MobX, модель доски, realtime |
| [STRUCTURE.md](./STRUCTURE.md) | Что в каком каталоге и как называть папки |
| [API_DOCUMENTATION.md](./API_DOCUMENTATION.md) | Как устроены клиент `lib/api` и роуты, как добавить эндпоинт |
| [API_BACKENDS.md](./API_BACKENDS.md) | Какой маршрут `/api` в какую систему ходит |
| [SPRINT_CONTEXT.md](./SPRINT_CONTEXT.md) | Контекст спринта для агентов: эндпоинт и MCP |
| [ISSUE_TRACKER_YANDEX_CONTRACT.md](./ISSUE_TRACKER_YANDEX_CONTRACT.md) | Какие контрактные тесты не дают сломать Яндекс Трекер при работе над другими провайдерами |
| [SHARED_COMPONENTS.md](./SHARED_COMPONENTS.md) | Какие общие примитивы уже есть в `components/` |
| [ICONS.md](./ICONS.md) | Как пользоваться иконками и добавлять новые |
| [ZINDEX.md](./ZINDEX.md) | Какие есть слои z-index и когда заводить новый |
| [scripts/i18n/README.md](../scripts/i18n/README.md) | Локализация: ключи, словари, экспорт и импорт переводов |
| [CONTRIBUTING.md](../CONTRIBUTING.md) | Как прислать патч: DCO и подпись коммитов |

## Тестирование

| Документ | На какой вопрос отвечает |
|----------|--------------------------|
| [AGENT_TESTING_GUIDE.md](./AGENT_TESTING_GUIDE.md) | Как устроен регресс: демо, e2e, визуальные тесты, аудит, стенд |
| [TEST_CASES.md](./TEST_CASES.md) | Каталог тест-кейсов; сверяется с кодом и спеками (`pnpm check:e2e-cases`) |
| [media/README.md](./media/README.md) | Слоты скринов и анимаций посадочной |

## Скиллы агентов

Шаги скилла лежат в одном файле-основе рядом с тем, с чем он работает. `.claude/skills/<имя>/SKILL.md` и `.cursor/skills/<имя>/SKILL.md` — короткие обёртки: описание, ссылка на основу и отличия инструмента. Шаги правятся в основе.

| Скилл | Основа | Что делает |
|-------|--------|------------|
| `release-publish` | [scripts/release/README.md](../scripts/release/README.md) | Выпускает релиз: проверки, версия, тег, образы и демо через CI |
| `regress` | [e2e/REGRESS.md](../e2e/REGRESS.md) | Регресс по изменению: кейсы, автотесты, прогон, разбор падений |
| `ui-audit` | [e2e/UI_AUDIT.md](../e2e/UI_AUDIT.md) | Аудит интерфейса: тур состояний, разбор кадров, находки в бэклог |
| `landing-docs` | [scripts/landing/README.md](../scripts/landing/README.md) | Обновляет посадочную: скрины, анимации, текст README |

## Бэклоги

Одна находка — в один бэклог.

| Документ | Что сюда пишется |
|----------|------------------|
| [CLEANUP_BACKLOG.md](./CLEANUP_BACKLOG.md) | Баги и проблемы интерфейса, замеченные по дороге |
| [PRODUCT_BACKLOG.md](./PRODUCT_BACKLOG.md) | Новые возможности и крупные переделки |
| [REFACTORING_BACKLOG.md](./REFACTORING_BACKLOG.md) | Долг по коду: размер, форма, дубли |

Расхождения правил и кода — в [BUSINESS_RULES.md](./BUSINESS_RULES.md#известные-расхождения-и-открытые-вопросы), несделанное по роадмэпу — в [QUARTERLY_PLAN_RULES.md](./QUARTERLY_PLAN_RULES.md).

## Когда добавляете документ

1. Сначала проверьте, нет ли документа, который уже отвечает на этот вопрос, — допишите раздел туда.
2. Новый файл — строка в этом индексе в том же коммите, в одной из групп выше.
3. План или разбор разовой работы после её завершения удаляется: решения переезжают в постоянный документ, остальное хранит git.
4. Удалённые экраны (занятость, эпики, прежний квартальный план, SLA-баги) не описываются как текущие возможности.
