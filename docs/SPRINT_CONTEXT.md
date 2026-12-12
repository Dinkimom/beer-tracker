# Sprint context (agent planning graph)

Read-only snapshot of Beer Tracker’s **planning graph** for a sprint — layout by day/segment, feature lanes, notes (with diagram text), task arrows, sprint goals, and availability. Not a Tracker/Jira ticket proxy (statuses/summaries stay with the tracker MCP).

## Endpoint (JSON)

```http
GET /api/sprints/{sprintId}/sprint-context
GET /api/sprints/{sprintId}/sprint-context?featureId={laneOrIssueKey}
GET /api/sprints/{sprintId}/sprint-context?assigneeId=staff:{uuid}
GET /api/sprints/{sprintId}/sprint-context?taskId=RND-1&taskId=RND-2
```

- Cache: `Cache-Control: private, no-store`
- Optional `featureId`: narrows positions, notes, links, and feature-lanes. Sprint goals stay sprint-level.
- Optional `assigneeId` / repeated `taskId`: further narrow the graph (and rebuild `capacity`).
- **Org id не нужен** (одна организация на инстанс).

### Auth

1. **MCP / агент:** `Authorization: Bearer <MCP OAuth access_token>` (после OAuth 2.1 + PKCE к инстансу). Soft tracker meta — из сохранённого токена org.
2. **UI:** обычный tenant (`requireTenantContext`).

Без валидного OAuth Bearer агентский доступ к MCP / sprint-context не принимается.

## Remote MCP (рекомендуется)

MCP крутится **на хосте/контейнере Beer Tracker** — клон репо на машине агента не нужен.

```http
POST|GET|DELETE /api/mcp
```

Streamable HTTP, **OAuth 2.1** (Beer Tracker = Authorization Server + Resource Server):

| Endpoint | Role |
|----------|------|
| `/.well-known/oauth-protected-resource` | RFC 9728 protected resource metadata |
| `/.well-known/oauth-protected-resource/api/mcp` | Path-aware PRM for `/api/mcp` |
| `/.well-known/oauth-authorization-server` | RFC 8414 AS metadata |
| `/api/oauth/register` | Dynamic client registration |
| `/api/oauth/authorize` | Auth code + PKCE (login + consent) |
| `/api/oauth/token` | Code / refresh exchange |
| `/api/oauth/revoke` | Token revocation |

Unauthenticated MCP calls return **401** with `WWW-Authenticate` pointing at resource metadata. Cursor/Claude open the browser → product login (`/auth-setup`) → consent → Bearer token.

Scope: `mcp:tools`.

Tools:
- `whoami(includeTracker?)` — текущий MCP-пользователь (userId, email, orgRole, canUsePlanner; опционально tracker `/myself`)
- `search_sprints(query, boardId?, limit?)` — найти спринт по фрагменту имени («Sprint 31», «RND Team 1»)
- `get_sprint_context(sprintId, featureId?, assigneeId?, taskIds?, include?, view?)` — planning graph по **числовому** sprintId (включая `capacity`, **`teamMembers`** с `role` / `roleTitle` / `platforms`, `meta.partsPerDay`, `planVsActual`, статусы / **`statusCategory`** / `sprintHistory`); блок **`quarter`**, если на даты спринта есть сохранённый квартальный план: назначения людей в неделях спринта с их задачами (`taskIds`), строки плана задач (`tasks`), работа вне плана (`outsidePlan`), свой непринятый черновик квартала (`pendingProposal.after`) — [QUARTERLY_PLAN_RULES.md, раздел 12](./QUARTERLY_PLAN_RULES.md#12-связь-со-спринтом)
  - `view: "compact"` — вся доска строками, чтобы прочитать спринт целиком за один ответ (полный вид доски на 40 карточек — больше 100 тысяч символов): `cards` — строка на карточку (исполнитель, ключ, старт `d<день>p<часть>` с датой, длина в частях и последний день, SP/TP, статус, метки, флаги `qa` / `hidden` / `overdue` / `not started Nd` / `split …`), `backlog` — задачи без позиции (место на доске по датам трекера или `backlog`), `people` — имя, `assigneeId` для операций, роль, нагрузка, пересечения, дни отсутствия и дежурства, `notes`, `goals`, `links`; формат строк — в `columns`. Нет `agenda`, легенды, сетки капасити по дням, геометрии заметок и схем — за ними полный вид с фильтрами или `get_sprint_capacity`. Блок `quarter` в компактном виде приходит только с `include: ["quarter"]`.
  - `include: ["previousSprint"]` — **`previousSprint`**: предыдущий спринт той же доски, по людям (`people[]`), только задачи, которые трекер ещё держит в нём и которые не сделаны, — входящий хвост. `parts` — сколько частей плана у них осталось с сегодня (`partsLeft`); у задач — `state` (как `positions[].schedule.state`), `plannedStart` / `plannedEnd`, `onBoard` (`false` — в спринте трекера без карточки, без дат). Для планирования следующего спринта, пока идёт текущий: реальная загрузка человека = хвост + новая работа. Фильтр `assigneeId` действует и здесь.
  - `include: ["nextSprint"]` — **`nextSprint`** той же формы: всё, что уже стоит в следующем спринте доски; `parts` — длина карточек. Соседа нет или он не загрузился — `meta.warnings` (`nextSprint_missing`, `previousSprint_unavailable` …). Каждый сосед — ещё одна загрузка контекста спринта (несколько секунд).
  - `include: ["dependencies"]` — блок **`dependencies`**: у задач спринта со связями — `waitsFor` (что задача ждёт: `blocked_by` трекера и стрелки доски в неё), `blocks` (кто ждёт её), `relates` (relates и свои фразы трекера, `label`). У другой стороны: `via` (`tracker` / `board`), `inThisSprint`, `done`, `statusCategory`, `sprint` (спринт трекера, где задача сейчас, если не этот), `plannedStart` / `plannedEnd` по её карточке на доске того спринта; `risk` — `not_planned` (не сделана и нет ни на одной доске) или `ends_after_start` (по плану кончается в день начала ждущей задачи или позже). `waitingOutside` — задачи спринта, которые ждут незакрытое вне спринта. Стрелки доски живут в одном спринте, межспринтовые зависимости — только из связей трекера. Задач вне спринта читается до 40 (`dependencies_partial`).
- `get_sprint_capacity(sprintId, featureId?, assigneeId?)` — capacity (overlaps / gaps / overloaded / `dutyRisks`) + roster `teamMembers` с ролями. Считается по доске, как её видит человек (см. «Доска глазами человека» ниже). Дежурство капасити не уменьшает: работа в день дежурства попадает в `dutyRisks` как риск, а не в `overloaded` (A2)
- `get_feature_context(sprintId, featureId)` — тот же graph, но `featureId` обязателен
- `search_issues(boardId, query?, status?, statusType?, …)` — поиск задач на доске/бэклоге; фильтр «в работе» — через `statusCategory` / `statusType` с эвристиками
- `get_issue(issueKey, includeComments?)` — живая задача: description, links, comments
- `get_issue_snapshot(issueKey)` — снимок из выгрузки sync (`issue_snapshots`)
- `get_task_brief(issueKey, sprintId)` — бриф задачи для агента разработки за один вызов: `issue` (как в `get_issue`) и `planning` — место в плане, `dependsOn` / `blocks` по стрелкам доски, соседи по фиче (родитель трекера или черновая фича), заметки (`linked` — стрелка к задаче, `parent` — про задачу или фичу, `nearby` — на дорожке исполнителя в окне задачи), цели спринта
- `get_delegate_shortlist(sprintId, assigneeId?)` — начало скилла «Что отдать агенту»: задачи спринта, отобранные по данным доски без модели (в спринте трекера, не начаты, не QA, не ждут незакрытую задачу по стрелке), от меньшей оценки к большей; остальные — в `excluded` с причиной. Качество описания здесь не фильтр: каждую задачу агент разбирает сам и раскладывает по корзинам `ready` / `clarify` (вопросы человеку) / `skip`. Код агент смотрит тем доступом, что у него есть (инструменты GitLab / GitHub или локальные файлы), только на чтение; доступа нет — судит по описанию и говорит об этом
- `transition_issue(issueKey, sprintId, target, comment?)` — шаг задачи по флоу команды: `in_progress` — взял в работу, `review` — готово. Статус агент не называет: он выводится из истории статусов соседних задач (та же очередь, текущий и предыдущий спринт доски) — через какой статус задачи чаще входят в работу и куда их чаще переводят дальше. Мало истории или разнобой (`not_enough_history` / `ambiguous`), команда закрывает сразу из работы (`no_review_stage`), нет перехода из текущего статуса или на экране перехода обязательные поля — статус не меняется, причина в `outcome.reason`. `comment` пишется в задачу в любом случае
- `resolve_person(query)` — имя/email → `staffUid` / `assigneeId` + `role` / `roleTitle` / `platforms` (если человек в команде)
- `propose_plan_patch(sprintId, ops, ifBoardVersion?, persistNotes?, replacePending?, sessionId?, replies?, draftMessage?, intent?, detail?)` — dry-run; по умолчанию (`detail: compact`) ответ не пересказывает присланные операции: `applyToken`, `warnings`, `hints`, `capacityPreview`, `opCounts`, `adjustedOps` (операции, которые сервер поправил перед подписью — высота заметок; для apply их надо подставить по индексу), `persistNotes`; `detail: full` добавляет `ops`, `summary`, `schedule[]` + `scheduleBefore[]`, `positionChanges`, `contentChanges`; драфт записывается в сессию (`agentSession` в ответе)
- `list_agent_sessions(status?, sprintId?)` — входящие агента: сессии, которые человек передал из планера
- `get_agent_session(sessionId)` — переписка сессии, `openComments`, `fetchContext`; `skill` — сценарий, вызванный в планере и ещё не отработанный (инструкция с параметрами, `lib/agentSessions/agentSkills.ts`); у реплик переписки — свой `skill`
- `reply_agent_session(sessionId, message?, replies?, close?, options?)` — ответ без нового драфта; `options` — 2–5 вариантов-кнопок под вопросом, выбор приходит следующей репликой человека
- `apply_plan_patch(sprintId, ops, applyToken, confirm=true, onError?)` — запись после propose + confirm; `onError=stop|continue`; `schedule[]` после apply
- `move_issues_to_sprint(issueKeys, sprintId? | toBacklog?, confirm=true)` — перенос задач в спринт или в бэклог **сразу, без черновика**: трекер и доски Beer Tracker меняются вместе (карточка и стрелки уходят с досок незакрытых спринтов, кроме целевого; в целевом задача — без плана). Вместо переноса задач между спринтами в трекере напрямую — такой перенос оставляет карточку на старой доске. Правило — [BUSINESS_RULES.md, K8](./BUSINESS_RULES.md#14-состав-спринта-и-перенос)
- `get_retro_board(sprintId)` — колонки и карточки ретро (без картинок): `authorName` — кто завёл, `reactions[{emoji, count, by}]` — кто какой emoji поставил (✅ — отметили сделанным); если доски ещё нет — шаблон орги без записи
- `apply_retro_board(sprintId, ops, confirm=true)` — заметки/комментарии/колонки ретро (`addNote`, `moveCard`, `addComment`, `addColumn`, …); колонка по `columnId` или `columnPreset`
- `get_quarterly_plan(year, quarter, teamId?)` — квартальный план организации: недели с датами, команды (люди, спринты), направления, эпики и их задачи (`parentEpicId`), назначения (с фазой и сроком до рабочего дня), связи, заметки, отсутствия по командам, проблемы назначений (`issues`), `dutyRiskAssignmentIds`, `unsplitDirectionIds`, `sprintCards` (где задача стоит на доске спринта), свой непринятый черновик (`pendingProposal`) и `version`
- `propose_quarterly_plan(year, quarter, ifVersion, ops, sessionId?, intent?, draftMessage?, replies?, replacePending?)` — черновик правок плана, всё или ничего (`addDirection`, `addEpic` — эпик или задача под эпиком, `moveEpic`, `moveDirection`, `assign`, `addLink`, `addNote`, …); созданное адресуется ссылкой `$имя` в том же пакете; срок неделями или датами (у назначения даты дают срок до рабочего дня). План не меняется, пока человек не примет черновик на доске квартала. Сессии — те же, что у спринта (`list_agent_sessions(year, quarter)`). Правила — [QUARTERLY_PLAN_RULES.md](./QUARTERLY_PLAN_RULES.md#11-инструменты-агента-mcp)
- `apply_availability_events(ops, confirm=true)` — отпуска, больничные и дежурства людей команды; те же события, что на доске спринта
- `get_team_composition(teamId?)` — команды организации с людьми (`staffId`, имя, email, `trackerUserId`, `roleSlug`) и каталог ролей; `canEdit` — может ли вызывающий менять состав
- `search_tracker_users(query)` — найти пользователя трекера, которого ещё нет в организации (людей организации ищет `resolve_person`); только администратор организации
- `apply_team_composition(ops, confirm=true)` — состав команд: `addMember` (`staffId` человека организации или `trackerUserId` из трекера — тогда заводится карточка сотрудника и доступ к планеру), `setRole`, `removeMember`; по очереди, до первой ошибки. Только администратор организации, как в админке команд

**Статусы:** `statusType` — сырая категория трекера (у Jira «Ready for development» часто ошибочно `inProgress`). Для фильтров «что уже в работе» используйте **`statusCategory`**: not-started | `in-progress` | `paused` | `done` (имя статуса важнее категории; `readyfordevelopment` → not-started bucket).

Типичный диалог: пользователь помнит «спринт 31» → агент `search_sprints` → берёт `hits[].sprintId` → `get_sprint_context` / `get_sprint_capacity`. Номер в названии ≠ id (например «Sprint 31» может быть id `1152`).

### Plan patch (write, не silent)

1. Агент собирает `ops[]` (max 120 — пересборка спринта целиком помещается в один черновик) после research. Индексы `startPart` / `part` — `0 .. meta.partsPerDay-1` (из настроек орги).
2. `propose_plan_patch` — валидация сетки + **preflight** (missing note/goal → `preflight_failed`) + preview capacity + `schedule` + HMAC `applyToken`. По умолчанию **`createNote` пишется сразу** как pending (полупрозрачные стикеры, TTL 30 мин); position/goal превью тоже. Повторный propose с другими `ops` требует `replacePending: true` — иначе ошибка `pending_proposal_exists` со списком того, что лежит в черновике. Замена снимает прежние pending-черновики и превью этого спринта — берите свежий `applyToken`. Если новые `ops` не переносят часть карточек, целей или заметок прежнего черновика, нужен `draftMessage` (иначе `draft_message_required`): человек уже видел их на доске и должен узнать, что они ушли; в `warnings` они перечислены как `dropped_from_pending`. **Свежесть доски:** `get_sprint_context` отдаёт `meta.boardVersion` — версию раскладки всей доски; агент передаёт её в `ifBoardVersion`. Доску правили после чтения — в `warnings` приходит `board_changed_since_read`, версию не прислали — `board_version_not_checked`. Черновик при этом записывается: он проверен по текущей доске, предупреждение говорит, что `ops` собраны по старой. `persistNotes: false` — чистый dry-run без записи заметок (createNote только на apply). Заметки **не** резервируют capacity.
3. Человек ревьюит черновик на доске (полупрозрачные карточки, заметки, цели); агент — `warnings` и `capacityPreview`, при `detail: full` ещё `summary` / `schedule`.
4. `apply_plan_patch` с **теми же** `ops` + `applyToken` + `confirm: true`. `onError: stop` (default) — стоп на первой ошибке; `continue` — остальные ops применяются, ошибки в `applied[]`.

**Принятие на доске = apply.** Когда человек принимает карточку черновика в планере (по одной или все сразу), сервер выполняет для неё ту же операцию, что `apply_plan_patch` (`lib/sprints/sprintPlanPatchPreviewActions.ts`): план карточки = новое место, сроки уходят в задачу трекера, исполнителем задачи становится сотрудник дорожки (как при переносе карточки человеком; QA-карточка в трекере ничего не меняет, общая дорожка команды исполнителя не назначает), `syncToTracker` добавляет задачу в спринт, `deletePosition` чистит сроки, а с `moveToSprintId` переносит задачу в целевой спринт (на карточке подпись «Перенос в другой спринт»). Операции независимы: сбой одной оставляет её превью на доске.

Черновик сравнивается с доской, которую видит человек: карточка задачи без позиции, поставленная по датам трекера (`unplannedTasks[].boardCard`), тоже считается карточкой — её перенос показывается переносом, снятие — снятием. У задачи без карточки принять на доске нечего: на `deletePosition` с `moveToSprintId` propose отвечает `move_without_card` — такие задачи переносит `move_issues_to_sprint`, когда человек согласен.

**Исполнитель без связи с трекером.** Если сотрудник дорожки не связан с пользователем трекера (нет ни `tracker_user_id`, ни email), карточка встаёт, а исполнитель задачи в трекере не меняется. `propose_plan_patch` предупреждает заранее: `assignee_not_linked_to_tracker: <assigneeId> (<задачи>)`; после применения то же видно как `tracker_assignee_unresolved` в `trackerErrors`.

**Результат применения — `lastApply`.** `get_sprint_context` (оба вида) отдаёт блок `lastApply`: чем закончилось последнее применение черновика этого пользователя в спринте — принятие карточек на доске (`via: board`) или `apply_plan_patch` (`via: agent`). Поля: `appliedAt`, `proposalId`, `applied` (сколько операций записано на доску) и `problems[]` — `{ op, target, error?, trackerErrors? }`. `error` — операция на доску не записана; `trackerErrors` — доска изменена, но трекер отказал: `tracker_sync_failed` (спринт задачи), `tracker_assignee_unresolved` (исполнитель не связан с трекером), `tracker_dates_sync_failed` (сроки). Карточки одного черновика, принятые по одной, дописываются в одну запись; новый черновик запись заменяет (`plan_patch_apply_results`, одна строка на владельца в спринте). Цели и заметки, принятые на доске, в `lastApply` не попадают. Те же ошибки `apply_plan_patch` возвращает сразу — `applied[].trackerErrors`.

### Сессии с агентом и приватные драфты

**Драфты приватны.** Превью карточек и целей, черновые заметки и `pendingProposal` видит только тот, от чьего имени работал агент (владелец драфта). У каждого пользователя в спринте свой драфт: «один неподтверждённый драфт» — на пользователя, а не на спринт. Принять или отклонить драфт может только владелец.

**Сессия** — одна просьба и всё, что из неё вышло: версии драфта и переписка. Таблицы `agent_sessions` и `agent_session_messages`.

**Сессии разработки (`kind: dev`).** «Агенту» в меню карточки открывает чат по задаче: её открытую сессию или новую просьбу с плашкой задачи. В новой — «Сделать в коде»: в поле встаёт просьба «Реализуй задачу …», её можно дописать, сессия разработки создаётся по отправке. В `get_agent_session` у такой сессии своя подсказка и первый вызов — `get_task_brief`. Агент берёт задачу в работу (`transition_issue(in_progress)`), пишет код в ветке `agent/<ключ>`, гоняет проверки и коммитит; push и PR не делает. Итог — `reply_agent_session(message, result: {branch, commits, tests, filesChanged, insertions, deletions})`: в чате это карточка с веткой (копируется кликом), проверками и коммитами. Затем `transition_issue(review, comment)`. Обычные сессии — `kind: plan`. Их забирает мост (репозиторий он выбирает по задаче или спрашивает в чате, см. ниже), без моста — агент в IDE, открытой в репозитории («посмотри мои запросы в Beer Tracker»).

**Воронка «найти → отдать → следить».** Скилл «Что отдать агенту» (`delegate_candidates`): агент разбирает задачи спринта и отвечает `reply_agent_session(message, candidates: [{taskKey, summary, reason}])` — до 8 задач, которые сделает сам (понятное описание, малая оценка, без открытых вопросов и блокеров). В чате это список с галочками и «Отдать выбранные»: по сессии разработки на задачу. На доске кандидаты помечены пунктирным значком «можно отдать агенту», отданные — значком состояния (жёлтый — работает, синий — ждёт тебя, зелёный — ветка на ревью); клик по значку на свимлейне открывает чат на сессии. Мост держит не больше `AGENT_BRIDGE_MAX_PARALLEL` (2) прогонов разом, остальные ждут в очереди («В очереди» в чате).

**Параллельные сессии.** Открытых сессий может быть сколько угодно: мост запускает агента по каждой отдельно, в планере заголовок чата открывает список сессий (кто кого ждёт, что агент делает сейчас, непрочитанный ответ) и переключает между ними. Новая сессия прежние не закрывает. Драфт на доске при этом один на человека: пока он не разобран, другая сессия план не меняет (`draft_belongs_to_other_session`) — агент отвечает в ней текстом и ждёт.

Как сессия появляется:
- в планере «Агенту»: меню карточки задачи, меню заметки или кнопка ✨ в нижнем тулбаре (про спринт целиком). Поле ввода — как в чате: Enter отправляет, Shift+Enter переносит строку, `@` упоминает задачу или человека; упоминания уходят агенту с id (`mentions`);
- агент вызвал `propose_plan_patch` без `sessionId` — сессия создаётся сама (заголовок из `intent`) или драфт идёт в сессию текущего драфта.

Цикл:
1. Человек оставляет просьбу и пишет агенту в чате «посмотри мои запросы в Beer Tracker» (фразу можно скопировать или открыть чат Claude / Cursor из планера).
2. Агент: `list_agent_sessions` → `get_agent_session(id)` → `fetchContext`.
3. План меняется через `propose_plan_patch(sessionId, replacePending: true, replies, draftMessage)`. `replies` — ответы на 💬 (`resolution: addressed | declined`), `draftMessage` — что делает эта версия. Сессия ждёт человека.
4. Человек на доске: ✓/✗ по пунктам, 💬 к пункту, «Попросить переделать» (сессия снова ждёт агента), лента «Сессия» со всей перепиской.
5. Без изменения плана агент отвечает `reply_agent_session`; `close: true` закрывает сессию.

Supported ops: `upsertPosition`, `deletePosition`, `createNote`, `updateNote`, `deleteNote`, `upsertLink`, `deleteLink`, `upsertFeatureDraft`, `createGoal`, `updateGoal`, `deleteGoal`.

**Резерв времени** — только задача через `upsertPosition` (start + duration в слотах). Sticky notes можно пересекать с задачами; они не занимают слоты в `capacity`.

**Отрезки (segments):** `upsertPosition.segments: [{ startDay, startPart, duration }, …]` — разбить задачу на несколько полос с пропусками (как «Разбить на отрезки» в UI). Правила: `startDay`/`startPart` = `segments[0]`; `duration` = сумма `segments[].duration`; `segments: []` снимает разбиение. Capacity считает только занятые части отрезков. В `schedule` несколько диапазонов через ` | `.

**Добавить задачу в план уже с отрезками:** один `upsertPosition` с `startDay`/`startPart`/`duration` + `segments` + при необходимости `syncToTracker:true`. Это тот же op, что и «положить на доску»; сегменты не требуют отдельного шага после apply.

`upsertPosition.syncToTracker=true` — дополнительно `addIssueToSprint` + assign в Tracker/Jira (позиция в BT пишется всегда; ошибка sync — в `applied[].detail` / warning). Без флага — только планировщик BT; propose предупредит `issue_not_in_sprint: KEY` и вернёт `hints` с remediation (перепредложите с `syncToTracker:true`, можно вместе с `segments`), если задачи нет на доске спринта трекера.

**Перенос в другой спринт:** `deletePosition.moveToSprintId=<id спринта трекера>` в патче исходного спринта — как «Перенести в спринт» в меню карточки. Карточка и её стрелки уходят с доски, после коммита задача добавляется в целевой спринт трекера (`addIssueToSprint`, текущий спринт той же доски снимается). Работает и для `unplannedTasks` без карточки. Пачка — по op на задачу, до 50 за патч. Ошибка трекера — в `applied[].detail`, изменения в BT остаются.

Notes: только `kind=text`; `width` — длина в частях таймлайна от `(day, part)` (1..60, default 2; значения > 60 — legacy px/100); `height` — строки свимлейна (1 = карточка задачи, по умолчанию подбирается под текст). Заметки одного исполнителя, пересекающиеся по времени, свимлейн разносит по строкам (дорожка растёт) — propose предупреждает `note_overlap` и называет первый свободный слот. В context: `authorName` (кто завёл), `reactions[{emoji, count, by}]` (кто какой emoji поставил; ✅ — отметили сделанным, заметка зеленеет), `updatedAt` / `updatedBy` / `version`; soft-delete. `updateNote.ifVersion` — optimistic lock (иначе `version conflict`). Для `upsertLink` на заметку — `comment:{notes[].id}`.

### Мост к Claude CLI (локально)

Чтобы не носить фразу в чат: `pnpm agent-bridge` поднимает на `127.0.0.1:47821` мост, а планер зовёт его, когда сессия переходит в `waiting_agent` (просьба, сообщение, «Переделать»). Мост запускает `claude -p` по этой сессии: разрешены чтение, `propose_plan_patch` и `reply_agent_session`, `apply_*` запрещены. Ссылки из чата агент читает через `WebFetch`, Notion — через `notion-search` / `notion-fetch` / `notion-query-meeting-notes` / `notion-get-self` коннектора claude.ai `claude_ai_Notion` (только чтение). В простое мост ничего не делает.

- Включить в планере: галка **«Сразу запускать в Claude CLI»** под полем ввода чата агента (флаг в localStorage; без него планер на localhost не ходит). Рядом — на связи ли мост.
- Настройки — в `.env.agent-bridge.local` (пример: [`.env.agent-bridge.example`](../.env.agent-bridge.example)). CLI мост ищет в PATH, иначе берёт свежий из расширения Claude Code в VS Code / Cursor.
- `AGENT_BRIDGE_TARGETS` — «адрес планера=MCP-сервер» через запятую: у каждого стенда свой MCP (локальный — имя из `claude mcp add`, прод через коннектор claude.ai — `claude_ai_BeerTracker`). Запросы с других Origin и Host мост отклоняет.
- **Сессии разработки.** Репозитории агента — общий список без привязки к проектам трекера (`~/.beer-tracker/agent-bridge.json`, `AGENT_BRIDGE_CONFIG`); мост держит их клоны у себя (`~/.beer-tracker/repos/<хост>/<путь>`). Список пополняется адресом из чата или «Добавить папку» в Настройках → Агент (системный диалог: адрес — из `origin` выбранного клона). В каком репозитории делать задачу, мост решает по задаче: выбран раньше в этой сессии → он; репозиторий один → он; в истории ровно одного репозитория уже есть коммиты с ключом задачи (`git log --all --grep`, ключ целиком) → он, без модели. Иначе короткий прогон выбора: агент читает бриф, ищет ключи связанных задач (эпик, связи, `dependsOn` / `blocks`, соседи по фиче) в истории репозиториев — Bash только `git -C <папка истории> log`, по клону моста или локальной копии — и отвечает `REPO: <имя>`; не помогло — решает по брифу; не уверен — спрашивает человека (кнопки с именами или «пришлите адрес для git clone»), ответ запускает выбор снова. Новый адрес мост клонирует под учёткой git этой машины: сначала ssh (`BatchMode`, без ключей отказывает сразу), затем https. Если этот репозиторий уже склонирован у человека, история берётся оттуда (`git clone --reference … --dissociate`, большой репозиторий — минуты вместо получаса): копию мост находит сам по `origin` в привычных папках с кодом на один уровень или её выбирают в настройках; без копии — частичный клон (`--filter=blob:none`). Перед следующими задачами — `git fetch`. Выбор и id разговора CLI мост помнит по сессии в `~/.beer-tracker/agent-bridge-sessions/`. Файлы прошлых версий (папки с очередями, очереди с адресами) переносятся при первом запуске.
- **Где и что агенту можно.** Для задачи мост делает рабочую копию `<клон>/../.bt-agent/<репо>-<ключ>` на ветке `agent/<ключ>` (от основной ветки origin) и запускает там `claude -p` в режиме `acceptEdits`: правки только внутри копии, Bash — `git status/diff/log/show/add/commit`, инструменты проекта (`docker compose`, `make`, `npm` / `pnpm` / `yarn`, `composer`) и правила `.claude/settings.json` репозитория; чтение Slack, Notion и Confluence/Jira через коннекторы claude.ai; `git push`, `gh`, `git checkout/switch/reset --hard/worktree` и правка плана запрещены. Окружение и проверки агент поднимает сам по правилам проекта (CLAUDE.md, AGENTS.md, README, Makefile, docker-compose): ставит зависимости и гоняет тесты и линтеры их командами до коммита; что запустить не удалось — называет в ответе (`tests: not_run`). Первый прогон в свежем клоне дольше: зависимости ставятся с нуля. Следующая реплика человека продолжает тот же разговор CLI (`--resume`). Лимит прогона — `AGENT_BRIDGE_DEV_TIMEOUT_MIN` (60).
- **Ревью.** `GET /workspace?sessionId=` — ветка, репозиторий, рабочая копия и живое состояние git: коммиты и файлы с +/− против основной ветки, незакоммиченное, запушено ли, ссылка на создание MR (GitLab) / PR (GitHub) по `origin`. `POST /push {sessionId}` — push ветки по клику человека в карточке результата («Запушить и открыть MR»; проверки не прошли — кнопка переспрашивает); агенту push по-прежнему запрещён. `GET /diff?sessionId=&path=` — дифф одного файла ветки (только из списка изменённых), карточка показывает его по клику на файл. Полная карточка — у последнего итога сессии, прежние свёрнуты в строку. Что агент не сделал, он перечисляет в `result.openItems` — в карточке это список «Не сделано» с кнопкой «Доделать».
- Логика: [`lib/agentSessions/agentBridge.ts`](../lib/agentSessions/agentBridge.ts) и [`agentBridgeDev.ts`](../lib/agentSessions/agentBridgeDev.ts), процесс: [`apps/agent-bridge/main.ts`](../apps/agent-bridge/main.ts).

### Cursor / Claude — только URL

[`.cursor/mcp.json.example`](../.cursor/mcp.json.example):

```json
{
  "mcpServers": {
    "beer-tracker-planning": {
      "url": "https://<your-bt-host>/api/mcp"
    }
  }
}
```

**Claude Desktop** (macOS: `~/Library/Application Support/Claude/claude_desktop_config.json`) — тот же фрагмент внутри `mcpServers`.

**Claude Code:**

```bash
claude mcp add --transport http beer-tracker-sprint-context \
  https://<your-bt-host>/api/mcp
```

(точный флаг `--transport` смотрите в `claude mcp add --help` своей версии.)

Клиент выполнит OAuth (логин в Beer Tracker + consent). Shared secret в конфиге не нужен.

DB: таблицы `mcp_oauth_*` создаёт baseline-миграция.

## curl

После OAuth (или с вручную выданным access token):

```bash
curl -sS \
  -H "Authorization: Bearer $BEER_TRACKER_MCP_ACCESS_TOKEN" \
  "https://<host>/api/sprints/123/sprint-context?assigneeId=staff:…"
```

## Response (schemaVersion 2)

| Field | Meaning |
|-------|---------|
| `meta` | `schemaVersion`, `sprintId`, `organizationId`, **`partsPerDay`** (из настроек орги), legend, optional `sprintWindow` + `boardId` + `featureId`, `calendarDays[]`, **`today`** (`date`, `day` — индекс рабочего дня или `null` в выходной и вне спринта, `relation`: `before_sprint` / `in_sprint` / `after_sprint`), `warnings[]` |
| `positions` | Placements + soft tracker fields (`status` / `statusDisplay` / `statusType` / **`statusCategory`** / `sprintHistory`, `storyPoints` / `testPoints` / `labels` — как на доске, через настройки интеграции) + **`planVsActual`** + **`schedule`** — где задача должна быть сегодня по плану доски: `state` (`scheduled` окно впереди / `due_today` начинается сегодня / `in_window` идёт / `overdue` окно кончилось, не сделана / `done`), `partsLeft` (частей плана с начала сегодня), `notStartedForDays` (не начата, а по плану идёт уже N рабочих дней) |
| `agenda` | Sorted timeline view: day/part/date + task + assignee name + summary |
| `capacity` | Per-person load vs free parts (**tasks only**; notes ignored), overlaps, gaps, overloaded — по видимой доске |
| `unplannedTasks` | Задачи спринта трекера без сохранённой позиции: `storyPoints`, `labels`, `start` / `deadline` из трекера; `boardCard` — где доска рисует задачу по этим датам |
| `featureLanes` | `draftRows`, `orderIds`, `hiddenIds` |
| `notes` | Notes / diagrams / images; `width` (части), `height` (строки), `color` (у текстовых); у схем `diagramText` (весь текст) и `diagramGraph` — вся схема: `nodes[{id, shape, label, box, in?, group?, fill?, stroke?}]` в порядке чтения (`box` — `[x, y, w, h]` от левого верхнего угла схемы, `in` — наименьшая рамка или фрейм, где лежит узел, `group` — группа Excalidraw, цвета — если не стандартные) и все стрелки `edges[{from, to, label?, heads?}]`; у свободного конца `null` и рядом `fromPoint`/`toPoint` с ближайшим узлом `fromNear`/`toNear`; пустая схема — поля нет; `updatedAt` / `updatedBy` / `version`; do **not** block capacity |
| `taskLinks` | Arrows |
| `sprintGoals` | `{ delivery: [], discovery: [] }` |
| `availability` | Board events overlapping sprint window when known |

`day` = working-day index; `part` = `0 .. meta.partsPerDay-1`.

### Доска глазами человека

Контекст и капасити описывают ту же доску, что видит человек, а не строки `task_positions`:

- **Задача без позиции, но с датами в трекере** стоит на свимлейне по этим датам ([S7](./BUSINESS_RULES.md)). В контексте она остаётся в `unplannedTasks` и несёт `boardCard` (`assigneeId`, `startDay`, `startPart`, `duration`, `startDate`, `endDate`, `source: tracker_dates`); в `capacity` входит в нагрузку и пересечения. Без `boardCard` задача лежит только в бэклоге спринта.
- **Сохранённая карточка задачи, которой в спринте трекера уже нет** (`positions[].inTrackerSprint: false`), на доске скрыта и в `capacity` не считается.
- Оценки и метки (`storyPoints`, `testPoints`, `labels`) читаются через настройки интеграции организации, как в планере: в Jira оценка лежит в своём поле.

Призрак задачи, взятой в работу мимо доски (M11), в контекст пока не попадает: у такой задачи нет ни позиции, ни `boardCard`, её видно по `statusCategory: in-progress` в `unplannedTasks`.

## Optional: local stdio

`pnpm mcp:sprint-context` — HTTP-клиент к `BEER_TRACKER_URL` для отладки без remote MCP. Нужен `BEER_TRACKER_MCP_ACCESS_TOKEN` (OAuth access token). Обычным пользователям не нужен — используйте remote MCP URL.
