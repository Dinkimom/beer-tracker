# Changelog

Notable changes to Beer Tracker, newest first. English first, then Russian.

## [1.47.1] — 2026-12-25

### English

- Security: Next.js is updated from 16.0.8 to 16.5.3, together with other packages. This closes critical vulnerabilities, including remote code execution without signing in. If you run your own server, update to this version.
- Swimlane: with auto-arrange off, a card dragged at a zoom other than 100% lands in the row it is held over. It used to jump to another row.
- Swimlane: the "Layout" choice is gone from the layers menu. The board always works as "No overlaps": the overdue line takes its own row and other cards do not cover it. If you had "Compact" selected, lanes with overdue tasks may become taller.
- Docker Hub images `dinkimom/beer-tracker` and `dinkimom/beer-tracker-sync-worker` tags `1.47.1` and `latest` (`linux/amd64`, `linux/arm64`).

### Русский

- Безопасность: Next.js обновлён с 16.0.8 до 16.5.3, вместе с ним — другие пакеты. Закрыты критические уязвимости, в том числе выполнение кода на сервере без входа. Если планер стоит на вашем сервере, обновитесь до этой версии.
- Свимлейн: при выключенной автосортировке карточка, которую переносят в масштабе не 100%, встаёт в тот ряд, над которым её держат. Раньше она попадала в чужой ряд.
- Свимлейн: из меню «Слои» убран выбор раскладки. Доска всегда работает в режиме «Без пересечений»: линия просрочки занимает свой ряд, и другие карточки на неё не ложатся. Если у вас был выбран «Компактный», строки с просрочкой могут стать выше.
- Образы Docker Hub `dinkimom/beer-tracker` и `dinkimom/beer-tracker-sync-worker`, теги `1.47.1` и `latest` (`linux/amd64`, `linux/arm64`).

## [1.47.0] — 2026-12-16

### English

- Agent proposals: the ✓ ✗ 💬 buttons show only for one change — the one under the cursor or the one picked with "‹ ›" in the review bar. They no longer cover neighbouring cards, and every change can be accepted or rejected on its own.
- Agent proposals: the card says what changes — days shifted, who it comes from, new duration, split into parts, from the backlog or to another sprint. The left edge shows the kind: blue for a shift, green for a card coming in, red for one leaving. The title of a card being removed is struck through.
- Agent proposals: the change in focus is outlined together with its old place and the rest of the board is dimmed. With more than five moves, "before → after" arrows are drawn only for that change. "‹ ›" goes through people from top to bottom and left to right within a lane.
- Agent proposals: "Accept all" asks for confirmation with a summary when there are six or more changes, a move to another sprint or a task from the backlog. "Reject all" always asks. A message with the result follows.
- Docker Hub images `dinkimom/beer-tracker` and `dinkimom/beer-tracker-sync-worker` tags `1.47.0` and `latest` (`linux/amd64`, `linux/arm64`).

### Русский

- Предложения агента: кнопки ✓ ✗ 💬 видны только у одной правки — под курсором или выбранной кнопками «‹ ›» на плашке. Они больше не закрывают соседние карточки, и каждую правку можно принять или отклонить отдельно.
- Предложения агента: на карточке написано, что меняется, — на сколько дней сдвиг, от кого пришла, новая длительность, разбивка на отрезки, из бэклога или в другой спринт. Кромка слева показывает вид правки: синяя — сдвиг, зелёная — карточка приходит, красная — уходит. Название снимаемой карточки зачёркнуто.
- Предложения агента: правка в фокусе обведена вместе с прежним местом, остальная доска приглушена. Когда переносов больше пяти, стрелки «было → стало» рисуются только у неё. «‹ ›» обходит людей сверху вниз, а внутри строки — слева направо.
- Предложения агента: «Принять всё» спрашивает подтверждение со сводкой, если правок шесть и больше, есть перенос в другой спринт или задача из бэклога. «Отклонить всё» спрашивает всегда. После решения появляется сообщение с итогом.
- Образы Docker Hub `dinkimom/beer-tracker` и `dinkimom/beer-tracker-sync-worker`, теги `1.47.0` и `latest` (`linux/amd64`, `linux/arm64`).

## [1.46.0] — 2026-12-14

### English

- Swimlane: a sprint task that went "in progress" without a card on the board now stands in the assignee's lane as a translucent card, starting from the day it was taken into work. Under it — "In progress, not planned" and an "Add to plan" button.
- Retro: the board background is chosen per sprint — the theme default, six colours, six gradients, six photos or your own image. Everyone on the team sees it. The retro header no longer has its own bar and sits right on the background.
- Agent drafts: accepting a draft card on the board now does the same as the agent's own apply — due dates and the assignee go to the tracker, and a task moved to another sprint really leaves this one. Such a card is labelled "Move to another sprint" instead of looking like a removal.
- Agent drafts: accepting note drafts no longer shows a "note was changed in parallel" error for every note.
- Tracker dates: dates written to the tracker follow the organisation's day grid. With two parts per day they used to drift.
- MCP: `get_sprint_context` shows the same board as the interface — tasks without a position come with `boardCard` (where the board draws them by tracker dates), capacity counts overlaps by what is on screen, and story points, test points and labels are filled in.
- MCP: `get_sprint_context` has `view: "compact"` — one line per card, person, note and goal.
- MCP: the `lastApply` block in the sprint context tells how the last draft was applied — how many operations were written, which failed and where the tracker refused.
- MCP: `propose_plan_patch` answers with the token, warnings, load and operation counts by default (`detail: "full"` returns the old answer); a draft holds up to 120 operations. New warnings: `move_without_card` and `assignee_not_linked_to_tracker`.
- MCP: placing a card in a person's lane assigns that person in the tracker without `syncToTracker`; the team lane leaves the assignee alone.
- Operators: two database migrations (`0015_plan_patch_preview_move_to_sprint`, `0016_plan_patch_apply_results`). They apply on start with `DB_MIGRATIONS_AUTO=true`; otherwise run them before starting the new version.
- Docker Hub images `dinkimom/beer-tracker` and `dinkimom/beer-tracker-sync-worker` tags `1.46.0` and `latest` (`linux/amd64`, `linux/arm64`).

### Русский

- Свимлейн: задача спринта, которую взяли в работу без карточки на доске, стоит в строке исполнителя полупрозрачной карточкой с того дня, когда её взяли. Под ней — «В работе, не в плане» и кнопка «Добавить в план».
- Ретро: фон доски выбирается для каждого спринта — обычный фон темы, шесть цветов, шесть градиентов, шесть фото или своя картинка. Его видит вся команда. У шапки ретро больше нет своей полосы, она лежит прямо на фоне.
- Черновики агента: принятие карточки черновика на доске делает то же, что применение самим агентом, — сроки и исполнитель уходят в трекер, а задача, перенесённая в другой спринт, действительно уходит из этого. Такая карточка подписана «Перенос в другой спринт» и не выглядит удалением.
- Черновики агента: принятие черновиков заметок больше не показывает ошибку «Заметку изменили параллельно» на каждую заметку.
- Сроки в трекере: даты, которые планер пишет в трекер, считаются по сетке дня организации. При двух частях дня они раньше уезжали.
- MCP: `get_sprint_context` показывает ту же доску, что интерфейс, — у задач без позиции есть `boardCard` (место, куда доска ставит их по датам трекера), загрузка считает пересечения по тому, что на экране, а story points, test points и метки заполнены.
- MCP: у `get_sprint_context` есть `view: "compact"` — одна строка на карточку, человека, заметку и цель.
- MCP: блок `lastApply` в контексте спринта рассказывает, как применился последний черновик, — сколько операций записано, какие не прошли и где отказал трекер.
- MCP: `propose_plan_patch` по умолчанию отвечает токеном, предупреждениями, загрузкой и счётчиками операций (`detail: "full"` возвращает прежний ответ); в черновике до 120 операций. Новые предупреждения: `move_without_card` и `assignee_not_linked_to_tracker`.
- MCP: карточка в строке сотрудника назначает его исполнителем в трекере и без `syncToTracker`; общая строка команды исполнителя не трогает.
- Операторам: две миграции базы (`0015_plan_patch_preview_move_to_sprint`, `0016_plan_patch_apply_results`). С `DB_MIGRATIONS_AUTO=true` применяются при старте, иначе — применить до запуска новой версии.
- Образы Docker Hub `dinkimom/beer-tracker` и `dinkimom/beer-tracker-sync-worker`, теги `1.46.0` и `latest` (`linux/amd64`, `linux/arm64`).

## [1.45.1] — 2026-12-11

### English

- Swimlane zoom: link arrows stay hidden for the whole zoom change — a slow trackpad pinch, a wheel with pauses or several presses of "−" / "+" — and come back once, in place, after the zoom has settled. They no longer flash halfway and are not recalculated at every pause, which made large boards stutter.
- Docker Hub images `dinkimom/beer-tracker` and `dinkimom/beer-tracker-sync-worker` tags `1.45.1` and `latest` (`linux/amd64`, `linux/arm64`).

### Русский

- Масштаб свимлейна: связи скрыты всё время, пока меняется масштаб — при медленном щипке тачпада, колесе с остановками или нескольких нажатиях «−» / «+», — и возвращаются один раз, уже на местах, когда масштаб успокоился. Они больше не мигают на полпути и не пересчитываются на каждой паузе, из-за чего большая доска подтормаживала.
- Образы Docker Hub `dinkimom/beer-tracker` и `dinkimom/beer-tracker-sync-worker`, теги `1.45.1` и `latest` (`linux/amd64`, `linux/arm64`).

## [1.45.0] — 2026-12-09

### English

- Swimlane zoom is easy to find: the "− 100% +" control now sits in the board corner from the start, not only after you happened to zoom. The buttons zoom in steps (50–150%) around the centre of the board, the tooltips name the shortcuts, and clicking the percentage goes back to 100%.
- Zoom shortcuts: Ctrl/⌘ + `=` zooms in, Ctrl/⌘ + `−` zooms out, Ctrl/⌘ + `0` goes back to 100% — the board zooms instead of the whole page, in any keyboard layout. Text fields and the diagram editor keep their own shortcuts.
- Safari: a trackpad pinch zooms the board instead of stretching the whole page.
- Safari: zooming a large board no longer freezes it — a gesture step takes a frame instead of a third of a second, and the board settles right after the gesture instead of after seconds. Link arrows hide while the zoom or a card's size changes and come back in place.
- Docker Hub images `dinkimom/beer-tracker` and `dinkimom/beer-tracker-sync-worker` tags `1.45.0` and `latest` (`linux/amd64`, `linux/arm64`).

### Русский

- Масштаб свимлейна легко найти: плашка «− 100% +» стоит в углу доски сразу, а не только после случайного масштаба. Кнопки меняют масштаб ступенями (50–150%) вокруг центра доски, подсказки называют клавиши, клик по проценту возвращает 100%.
- Клавиши масштаба: Ctrl/⌘ + `=` — крупнее, Ctrl/⌘ + `−` — мельче, Ctrl/⌘ + `0` — 100%; масштабируется доска, а не вся страница, в любой раскладке. В полях ввода и редакторе схемы клавиши работают как обычно.
- Safari: щипок тачпада масштабирует доску, а не растягивает всю страницу.
- Safari: масштаб большой доски больше не подвисает — шаг жеста занимает кадр, а не треть секунды, и доска встаёт сразу после жеста, а не через секунды. Стрелки связей прячутся, пока меняется масштаб или размер карточки, и возвращаются на места.
- Образы Docker Hub `dinkimom/beer-tracker` и `dinkimom/beer-tracker-sync-worker`, теги `1.45.0` и `latest` (`linux/amd64`, `linux/arm64`).

## [1.44.2] — 2026-12-07

### English

- Fact timeline: phase bars are now flat chips with the same corner radius as status badges instead of pills, and in the dark theme every status gets the same outline, so phases in one lane no longer look different.
- Sticky notes: a reaction no longer disappears after you edit any note on the board, and a second click no longer removes it on the server.
- Sticky notes: link arrows follow a note when its height changes.
- Docker Hub images `dinkimom/beer-tracker` and `dinkimom/beer-tracker-sync-worker` tags `1.44.2` and `latest` (`linux/amd64`, `linux/arm64`).

### Русский

- Таймлайн факта: полоски фаз стали плашками с тем же радиусом, что у бейджей статусов, а не пилюлями; в тёмной теме у всех статусов одна обводка, и фазы одной дорожки больше не выглядят по-разному.
- Заметки: реакция больше не пропадает после правки любой заметки на доске, а повторный клик не снимает её на сервере.
- Заметки: стрелки связей следуют за заметкой, когда меняется её высота.
- Образы Docker Hub `dinkimom/beer-tracker` и `dinkimom/beer-tracker-sync-worker`, теги `1.44.2` и `latest` (`linux/amd64`, `linux/arm64`).

## [1.44.1] — 2026-12-05

### English

- Swimlane zoom: on a slow machine the board no longer re-lays itself out in the middle of a Ctrl/⌘ + wheel gesture — the zoom is applied once, after the wheel stops.
- Docker Hub images `dinkimom/beer-tracker` and `dinkimom/beer-tracker-sync-worker` tags `1.44.1` and `latest` (`linux/amd64`, `linux/arm64`).

### Русский

- Масштаб свимлейна: на медленной машине доска больше не пересчитывается посреди жеста Ctrl/⌘ + колесо — масштаб ставится один раз, когда колесо остановилось.
- Образы Docker Hub `dinkimom/beer-tracker` и `dinkimom/beer-tracker-sync-worker`, теги `1.44.1` и `latest` (`linux/amd64`, `linux/arm64`).

## [1.44.0] — 2026-12-05

### English

- Swimlane zoom is smooth: while the wheel turns the board only stretches around the cursor and is laid out once at the end, so a step costs one frame instead of a stutter, also on large boards. Nothing jumps when you let go: the day header, the people column and pinned rows stay at their edges.
- Link arrows scale with the board: line width, arrowheads, labels and delete buttons shrink and grow together with cards instead of keeping their size.
- MCP: `diagramGraph` describes the whole diagram, even without arrows — every shape, text, frame and image in reading order with its box, what it sits inside, groups, non-default colours and all arrows, including ones with a loose end.
- Docker Hub images `dinkimom/beer-tracker` and `dinkimom/beer-tracker-sync-worker` tags `1.44.0` and `latest` (`linux/amd64`, `linux/arm64`).

### Русский

- Масштаб свимлейна стал плавным: пока крутится колесо, доска только растягивается вокруг курсора, а раскладывается один раз в конце — шаг занимает кадр, а не подтормаживает, в том числе на больших досках. При отпускании ничего не прыгает: шапка дней, колонка участников и закреплённые строки остаются у своих краёв.
- Стрелки связей масштабируются вместе с доской: толщина линий, наконечники, подписи и кнопки удаления уменьшаются и увеличиваются вместе с карточками, а не держат свой размер.
- MCP: `diagramGraph` описывает всю схему, даже без стрелок, — все фигуры, тексты, фреймы и картинки в порядке чтения с рамкой, вложенностью, группами, нестандартными цветами и всеми стрелками, включая стрелки со свободным концом.
- Образы Docker Hub `dinkimom/beer-tracker` и `dinkimom/beer-tracker-sync-worker`, теги `1.44.0` и `latest` (`linux/amd64`, `linux/arm64`).

## [1.43.1] — 2026-12-04

### English

- Swimlane: the day header no longer lags behind the columns when scrolling sideways on Windows and Linux, where the scrollbar takes up space; it was more noticeable on a zoomed board.
- Docker Hub images `dinkimom/beer-tracker` and `dinkimom/beer-tracker-sync-worker` tags `1.43.1` and `latest` (`linux/amd64`, `linux/arm64`).

### Русский

- Свимлейн: шапка дней больше не отстаёт от колонок при прокрутке вбок на Windows и Linux, где полоса прокрутки занимает место; в масштабе доски это было заметнее.
- Образы Docker Hub `dinkimom/beer-tracker` и `dinkimom/beer-tracker-sync-worker`, теги `1.43.1` и `latest` (`linux/amd64`, `linux/arm64`).

## [1.43.0] — 2026-12-04

### English

- Swimlane zoom: Ctrl/⌘ + mouse wheel smoothly zooms the whole board (50–150%) around the cursor. While it is not 100%, a corner pill shows the percentage and a «Reset» button. Cards, notes, rows and the people column resize correctly at any zoom.
- Zoom level and board position survive a reload, per sprint, even when tracker data loads slowly.
- Fact timeline: a click on a phase bar pins its tooltip in place — it stays when the cursor leaves, comments can be scrolled and selected. Click again, click elsewhere or press Esc to close.
- Diagram previews on cards are sharp instead of blurry.
- Sprint tasks no longer disappear from the board when the task list reloads.
- MCP: diagram notes come with `diagramGraph` — shapes and arrows between them — next to the plain text.
- Docker Hub images `dinkimom/beer-tracker` and `dinkimom/beer-tracker-sync-worker` tags `1.43.0` and `latest` (`linux/amd64`, `linux/arm64`).

### Русский

- Масштаб свимлейна: Ctrl/⌘ + колесо плавно уменьшает и увеличивает всю доску (50–150%) вокруг курсора. Пока масштаб не 100%, в углу — плашка с процентом и кнопкой «Сбросить». Карточки, заметки, строки и колонка участников тянутся правильно в любом масштабе.
- Масштаб и место на доске переживают перезагрузку — для каждого спринта, даже если данные трекера грузятся долго.
- Таймлайн факта: клик по полоске фазы закрепляет подсказку на месте — она не пропадает, когда курсор уходит, комментарии можно прокрутить и выделить. Закрыть — повторным кликом, кликом мимо или Esc.
- Превью схемы на карточке больше не мылится.
- Задачи спринта не пропадают с доски при перезагрузке списка задач.
- MCP: у заметки-схемы рядом с текстом — `diagramGraph`: фигуры и стрелки между ними.
- Образы Docker Hub `dinkimom/beer-tracker` и `dinkimom/beer-tracker-sync-worker`, теги `1.43.0` и `latest` (`linux/amd64`, `linux/arm64`).

## [1.42.1] — 2026-12-01

### English

- Admin, tracker integration: a change made while the settings were still loading was overwritten by the loaded settings, and «Save» stored the wrong value. The tabs now appear only after the settings are loaded, with «Loading settings…» until then.
- Docker Hub images `dinkimom/beer-tracker` and `dinkimom/beer-tracker-sync-worker` tags `1.42.1` and `latest` (`linux/amd64`, `linux/arm64`).

### Русский

- Админка, интеграция трекера: правку, сделанную, пока настройки ещё загружались, затирали пришедшие настройки, и «Сохранить» записывала не то значение. Теперь вкладки появляются только после загрузки, до неё — «Загрузка настроек…».
- Образы Docker Hub `dinkimom/beer-tracker` и `dinkimom/beer-tracker-sync-worker`, теги `1.42.1` и `latest` (`linux/amd64`, `linux/arm64`).

## [1.42.0] — 2026-12-01

### English

- «By features» mode reads the roadmap: the feature row header shows «Planned until DD.MM» from its roadmap row, and a line on the grid marks the planned end day when it falls inside the sprint. «Add feature» offers roadmap epics of the team that touch the sprint but are not on the board yet.
- «By features» mode: a load strip under the controls shows how much of each person's velocity is taken; overload is red with the difference. Click a person to highlight only their cards.
- Swimlane: the velocity line in a person's row header has a short «taken of velocity» bar, red with «+N sp» on overload.
- «By features» mode: the full feature title is shown, the assignee sits on the left in the card footer, and the note author is readable in the dark theme.
- Diagram window saves by itself after a short pause and on close; the header shows «Saving… / Saved / Not saved». Two people editing one diagram no longer lose each other's changes.
- Admin panel redesigned: the same shell as the planner, sections in one panel, pages at full width, tables for teams, users and roles, a toggle for sync, equal heights of buttons and fields. Tracker integration shows status and field names instead of keys, dialogs use plain words.
- Built-in tracker: the integration settings no longer call the Yandex Tracker API; fields and statuses come from the built-in tracker.
- Planner address is the only source of the board and sprint: `/planner/<board>/sprint/<sprint>`, and `/planner/<board>` for a board without sprints.
- Undo and redo no longer change card estimates.
- Moving a task to another sprint takes one fewer round trip to the tracker.
- Escape cancels dragging a card on the swimlane and in the sidebar.
- The border of an added estimate on a card lines up with the day divider.
- MCP: notes and arrows between them can be created in one patch (`ref`), with one confirmation instead of two; a note without a height is applied correctly.
- Demo planner: the tab lives in the address (`?tab=metrics`).
- Docker Hub images `dinkimom/beer-tracker` and `dinkimom/beer-tracker-sync-worker` tags `1.42.0` and `latest` (`linux/amd64`, `linux/arm64`).

### Русский

- Режим «По фичам» читает роадмэп: в шапке строки фичи — «По плану до ДД.ММ» по её строке роадмэпа, а черта на сетке отмечает день окончания по плану, если он внутри спринта. «Добавить фичу» предлагает эпики роадмэпа команды, которые задевают спринт, но ещё не на доске.
- Режим «По фичам»: полоса нагрузки под панелью контролов показывает, сколько велосити каждого человека занято; перегруз — красным и разницей. Клик по человеку подсвечивает только его карточки.
- Свимлейн: в строке велосити шапки человека — короткая шкала «занято из велосити», красная и с «+N sp» при перегрузе.
- Режим «По фичам»: название фичи видно целиком, исполнитель — слева в подвале карточки, автор заметки читается в тёмной теме.
- Окно схемы сохраняется само после короткой паузы и при закрытии; в шапке статус «Сохранение… / Сохранено / Не сохранилось». Двое в одной схеме больше не теряют правки друг друга.
- Новая админка: оболочка как у планера, разделы в одной панели, страницы на всю ширину, команды, пользователи и роли — таблицами, тумблер синхронизации, единая высота кнопок и полей. Интеграция трекера показывает названия статусов и полей вместо ключей, окна — без жаргона.
- Встроенный трекер: настройки интеграции больше не ходят в API Яндекс Трекера; поля и статусы берутся из встроенного трекера.
- Доску и спринт планера называет только адрес: `/planner/<доска>/sprint/<спринт>`, а для доски без спринтов — `/planner/<доска>`.
- Отмена и повтор больше не меняют оценки карточек.
- Перенос задачи в другой спринт — на одно обращение к трекеру меньше.
- Escape отменяет перетаскивание карточки на свимлейне и в сайдбаре.
- Граница добавленной оценки на карточке совпадает с разделителем дня.
- MCP: заметки и стрелки между ними создаются одним патчем (`ref`) и одним подтверждением вместо двух; заметка без высоты применяется корректно.
- Демо планера: вкладка хранится в адресе (`?tab=metrics`).
- Образы Docker Hub `dinkimom/beer-tracker` и `dinkimom/beer-tracker-sync-worker`, теги `1.42.0` и `latest` (`linux/amd64`, `linux/arm64`).

## [1.41.0] — 2026-11-29

### English

- Beer score v2: the score is now 100 points, 20 points per mug, and mugs fill partially. Points come from sprint goals (30), say/do (30), testing, scope stability, flow efficiency and rhythm (10 each). The score block shows each component with the fact behind it. A part without data is left out and its weight goes to the others. The old score could give a mug to a sprint with nothing done; it no longer does.
- Beer score of a running sprint is a forecast by pace, marked with «≈»; the final score is fixed when the sprint is closed. Past sprints are recalculated with the new formula, so their mugs may change. The first load after the update takes a little longer while the history is recalculated.
- Sprint achievements: a closed sprint can earn «Bottoms up», «Dry law», «No foam», «Even pour», «Streak», «Flow record» and «Speed record». They are in the score block: earned ones show the fact, the rest show what it takes. Jira has no sprint scope history, so «Dry law» and the scope stability part are not available there.
- Sprint results: after «Finish sprint» the person who closed it sees a window with the mugs, the points and the achievements earned. Anyone can open it again with «Sprint results» in the score block of a closed sprint.
- A sprint closed before its end date counts as closed right away for metrics, the score and achievements.
- Task panel: all tracker fields, description and a checklist you can tick, linked tasks grouped by link type, and activity — comments and change history in one feed with a field for a new comment. It opens with a double click on a task card on the swimlane, kanban or in the sidebar.
- Task summary: hold the pointer over a task card on the swimlane and press «Details» under it to see the key, status, full title, assignee, QA, estimate, sprint, parent, due date and tags.
- Paste from the clipboard into any swimlane cell with Ctrl+V, with any tool: a copied note, an image, plain text (becomes a note) or a video link.
- Video cards: a link to YouTube, Rutube, VK Video, Vimeo, Loom or an mp4/webm file becomes a card that plays in place and can be expanded over the board.
- Photo and video cards look like the rest of the board: rounded tile, thin border, caption in the interface font.
- Kazakh interface language: «Қазақша» in settings.
- Sign-in, first-time setup, team selection and MCP consent share one layout with the planner; if sign-in fails after returning from OAuth, the connect button is active again.
- Demo planner: «Finish sprint» works.
- Operators: one database migration (`0014_comment_video_url`). It applies on start with `DB_MIGRATIONS_AUTO=true`; otherwise run it before starting the new version.
- Docker Hub images `dinkimom/beer-tracker` and `dinkimom/beer-tracker-sync-worker` tags `1.41.0` and `latest` (`linux/amd64`, `linux/arm64`).

### Русский

- Пивскор v2: скор теперь 100 очков, 20 очков — одна кружка, кружки наливаются частично. Очки дают цели спринта (30), «сказал — сделал» (30), тестирование, стабильность объёма, эффективность потока и ритм (по 10). В блоке скора виден каждый компонент и факт, из которого он посчитан. Компонент без данных не учитывается, его вес делится между остальными. Раньше кружку мог получить спринт, в котором ничего не сделано; теперь нет.
- Скор идущего спринта — прогноз по темпу, помечен «≈»; итог фиксируется после закрытия спринта. Прошлые спринты пересчитаны по новой формуле, их кружки могли измениться. Первая загрузка после обновления идёт чуть дольше, пока пересчитывается история.
- Ачивки спринта: закрытый спринт может получить «До дна», «Сухой закон», «Без пены», «Ровный налив», «Серию», «Рекорд потока» и «Рекорд скорости». Они в блоке скора: у полученных — факт, у остальных — что нужно сделать. В Jira нет истории состава спринта, поэтому «Сухого закона» и компонента «стабильность объёма» там нет.
- Итоги спринта: после «Завершить спринт» тот, кто его закрыл, видит окно с кружками, очками и полученными ачивками. Открыть его снова может любой — ссылкой «Итоги спринта» в блоке скора закрытого спринта.
- Спринт, закрытый раньше даты конца, для метрик, скора и ачивок считается закрытым сразу.
- Панель задачи: все поля трекера, описание и чеклист с отметками, связанные задачи по типам связи и активность — комментарии и история изменений одной лентой с полем нового комментария. Открывается двойным кликом по карточке задачи на свимлейне, в канбане и в сайдбаре.
- Сводка задачи: задержите указатель на карточке задачи на свимлейне и нажмите «Подробнее» под ней — ключ, статус, полное название, исполнитель, QA, оценка, спринт, родитель, срок и теги.
- Вставка из буфера в любую ячейку свимлейна по Ctrl+V при любом инструменте: скопированная заметка, картинка, текст (станет заметкой) или ссылка на видео.
- Видео-карточки: ссылка на YouTube, Rutube, VK Видео, Vimeo, Loom или файл mp4/webm становится карточкой, которая играет на месте и разворачивается поверх доски.
- Фото- и видео-карточки выглядят как остальная доска: плитка со скруглением, тонкая рамка, подпись шрифтом интерфейса.
- Казахский язык интерфейса: «Қазақша» в настройках.
- Вход, первичная настройка, выбор команды и согласие MCP — в одном виде с планером; если вход после возврата с OAuth не удался, кнопка подключения снова активна.
- Демо планера: «Завершить спринт» работает.
- Операторам: одна миграция базы (`0014_comment_video_url`). С `DB_MIGRATIONS_AUTO=true` применяется при старте, иначе — применить до запуска новой версии.
- Образы Docker Hub `dinkimom/beer-tracker` и `dinkimom/beer-tracker-sync-worker`, теги `1.41.0` и `latest` (`linux/amd64`, `linux/arm64`).

## [1.40.0] — 2026-11-28

### English

- Built-in tracker: Beer Tracker can now work without Yandex Tracker or Jira, on its own tracker otorva. When it is turned on (see below), pick «Built-in tracker» at onboarding: the first admin is created with an email and password, and everyone signs in the same way. Boards, sprints, statuses, estimates, links, sync, the «History» tab and the burndown work on it. Task keys are plain text, because the built-in tracker has no web UI.
- Operators, built-in tracker: it is off by default and nothing extra starts. To turn it on, set `OTORVA_ENABLED=1` in `.env` (exactly `1`) together with `OTORVA_JWT_SECRET` and `OTORVA_BOOTSTRAP_TOKEN` (32+ bytes each, see `env.example`). `docker-compose.yml` then starts the `alfacrab/otorva` and `alfacrab/otorva-migrate` images, and onboarding and admin offer «Built-in tracker». `docker-compose.hub.yml` does not include it yet.
- Sidebar «History» tab: who changed what in the sprint (tasks, notes, goals, links). An event leads to its card on the board, and hovering a key shows the task summary.
- Swimlane: a card lifts when you grab it and glides into its cell when dropped. If the drop is not allowed, it glides back. Off with «reduce motion».
- Data of boards, sprint goals, availability events and the server tracker cache is strictly separated between organizations.
- Kanban: the people filter and lanes follow the board row; dragging works with the mouse only.
- Tasks without an estimate are visible in totals («No estimate: N» instead of «?sp»).
- «Refresh tasks» keeps unsaved drafts; a task that left the sprint leaves its board after any kind of move.
- Retro: the first notes of two people on an empty board no longer overwrite each other; re-reading the board keeps unsaved cards.
- Quarter plan: a failed sync or rollback no longer overwrites a later edit; linking a goal to a plan row updates the sprint.
- Jira: the burndown sees tasks added to and removed from the sprint.
- Interface: keyboard focus is visible again, text contrast meets AA, and long names wrap in the roadmap, metrics, «By features» rows, the backlog and the task panel. Board search with no matches says so next to the field.
- Server memory leak fixed: TanStack Query timers were created on every server render.
- MCP sprint context: today on the sprint grid, the expected state of each task, task dependencies (including across sprints) and the neighbouring sprints of the board.
- Operators: three database migrations (`0011_issue_field_events`, `0012_board_object_events`, `0013_board_availability_events_organization`). They apply on start with `DB_MIGRATIONS_AUTO=true`; otherwise run them before starting the new version.
- Docker Hub images `dinkimom/beer-tracker` and `dinkimom/beer-tracker-sync-worker` tags `1.40.0` and `latest` (`linux/amd64`, `linux/arm64`).

### Русский

- Встроенный трекер: Beer Tracker теперь может работать без Яндекс Трекера и Jira, на собственном трекере otorva. Если он включён (см. ниже), выберите на онбординге «Встроенный трекер»: первый админ создаётся по email и паролю, остальные входят так же. На нём работают доски, спринты, статусы, оценки, связи, синк, вкладка «История» и диаграмма сгорания. Ключи задач — текстом, потому что веб-интерфейса у встроенного трекера нет.
- Операторам, встроенный трекер: по умолчанию выключен, ничего лишнего не поднимается. Включить — `OTORVA_ENABLED=1` в `.env` (именно `1`) вместе с `OTORVA_JWT_SECRET` и `OTORVA_BOOTSTRAP_TOKEN` (каждый не короче 32 байт, см. `env.example`). Тогда `docker-compose.yml` поднимает образы `alfacrab/otorva` и `alfacrab/otorva-migrate`, а онбординг и админка предлагают «Встроенный трекер». В `docker-compose.hub.yml` его пока нет.
- Вкладка сайдбара «История»: кто и что менял в спринте (задачи, заметки, цели, стрелки). Событие ведёт к карточке на доске, по наведению на ключ — паспорт задачи.
- Свимлейн: карточка приподнимается при захвате и плавно встаёт в ячейку после дропа. Если бросить туда, куда нельзя, плавно возвращается. С «уменьшением движения» отключено.
- Данные досок, целей спринта, событий отсутствия и серверный кэш трекера строго разделены между организациями.
- Канбан: фильтр и дорожки по людям смотрят на строку доски; перетаскивание — только мышью.
- Задачи без оценки видны в итогах («Без оценки: N» вместо «?sp»).
- «Обновить задачи» не стирает несохранённые черновики; задача, ушедшая из спринта, уходит с его доски при любом переносе.
- Ретро: первые заметки двух людей на пустой доске больше не затирают друг друга; перечитывание доски не стирает несохранённые карточки.
- План квартала: неудачная синхронизация или откат больше не затирают более позднюю правку; привязка цели к строке плана обновляет спринт.
- Jira: диаграмма сгорания видит добавление задач в спринт и снятие с него.
- Интерфейс: снова виден фокус с клавиатуры, контраст текста не ниже AA, длинные названия переносятся в роадмэпе, метриках, строках «По фичам», бэклоге и панели задачи. Поиск по доске без совпадений пишет об этом рядом с полем.
- Исправлена утечка памяти сервера: таймеры TanStack Query создавались на каждый серверный рендер.
- Контекст спринта для MCP: сегодня на сетке спринта, ожидаемое состояние каждой задачи, зависимости задач (в том числе через спринты) и соседние спринты доски.
- Операторам: три миграции базы (`0011_issue_field_events`, `0012_board_object_events`, `0013_board_availability_events_organization`). С `DB_MIGRATIONS_AUTO=true` применяются при старте, иначе — применить до запуска новой версии.
- Образы Docker Hub `dinkimom/beer-tracker` и `dinkimom/beer-tracker-sync-worker`, теги `1.40.0` и `latest` (`linux/amd64`, `linux/arm64`).

## [1.39.0] — 2026-11-19

### English

- Kanban: a status that has no column on the board (for example «Need info») gets its own column named after it, after the board columns, instead of landing in «No status». Moving a card there changes its status. «No status» is only for tasks without a status.
- Board search works the same in every mode: cards that don't match are dimmed, not hidden. On kanban a forgotten search used to look like missing tasks. The match is by title, key or assignee name.
- A card no longer goes back to its previous status (and colour) a minute after a status change: the board keeps the new status until the tracker catches up, and the server cache now stores the status type, which drives the colour.
- An empty note draft no longer disappears on its own after a minute or after a teammate's change.
- «By features» mode: the assignee name on a card is shown in full instead of being cut to two letters.
- The planner works over plain http on a non-localhost address (self-hosted without TLS); it used to crash.
- Photo card: «Cancel» in the crop window keeps the picture uncropped instead of dropping it.
- A card dropped above the board (over the page header) stays where it was instead of falling into the «Shared» row.
- Kanban and sidebar cards: long assignee names end with an ellipsis; avatars of colleagues viewing a card no longer cover its title.
- A person's initials have the same colour in the «Team» column, in filters and on cards; team colours on initials are darker for readability.
- Assignee filter (backlog, board sidebar, kanban): buttons are named after the person and react to hover; people with a photo come before initials, the rest are behind «+N». A saved kanban filter for someone without tasks in the sprint no longer empties the board.
- Sidebar «Metrics», «By status»: status names instead of tracker keys.
- Burndown tiles count scope by the same rule as retro and the sidebar (without QA tasks).
- Dialogs, popovers and inputs share one look across settings, admin forms, sprint finishing and the roadmap.
- Docker Hub images `dinkimom/beer-tracker` and `dinkimom/beer-tracker-sync-worker` tags `1.39.0` and `latest` (`linux/amd64`, `linux/arm64`).

### Русский

- Канбан: у статуса, для которого на доске нет колонки (например «Need info»), своя колонка с его названием после колонок доски, а не «Без статуса». Перенос карточки в неё меняет статус. «Без статуса» — только для задач без статуса.
- Поиск по доске работает одинаково во всех режимах: неподходящие карточки приглушаются, а не прячутся. На канбане забытый поиск выглядел как пропавшие задачи. Совпадение — по названию, ключу или имени исполнителя.
- Карточка больше не возвращается к прошлому статусу (и цвету) через минуту после смены: доска держит новый статус, пока трекер не догонит, а серверный кэш хранит тип статуса, от которого зависит цвет.
- Пустой черновик заметки больше не пропадает сам через минуту или после правки коллеги.
- Режим «По фичам»: имя исполнителя на карточке видно целиком, а не две буквы.
- Планер работает по http не с localhost (self-hosted без TLS) — раньше падал.
- Фото-карточка: «Отмена» в окне обрезки оставляет картинку без обрезки, а не сбрасывает её.
- Карточка, отпущенная над доской (над шапкой страницы), остаётся на месте, а не падает в строку «Shared».
- Карточки канбана и сайдбара: длинные имена исполнителей обрезаются с многоточием; аватары коллег, которые смотрят карточку, не закрывают заголовок.
- Инициалы человека одного цвета в колонке «Команда», фильтрах и на карточках; цвета команд на инициалах темнее, чтобы читались.
- Фильтр по исполнителю (бэклог, сайдбар доски, канбан): кнопки названы именем и откликаются на наведение; люди с фото — перед инициалами, остальные — за «+N». Сохранённый на канбане фильтр по человеку без задач в спринте больше не опустошает доску.
- «Метрики» сайдбара, «По статусам»: названия статусов вместо ключей трекера.
- Плитки диаграммы сгорания считают объём по тому же правилу, что ретро и сайдбар (без QA-задач).
- Окна, поповеры и поля ввода выглядят одинаково в настройках, формах админки, завершении спринта и роадмэпе.
- Образы Docker Hub `dinkimom/beer-tracker` и `dinkimom/beer-tracker-sync-worker`, теги `1.39.0` и `latest` (`linux/amd64`, `linux/arm64`).

## [1.38.0] — 2026-11-18

### English

- The «Quarter» tab is now called «Roadmap». The view switch on the board is named by time scale: «Quarter», «Weeks» and «Days» (were «Roadmap», «Plan» and «Days»). The level saved in the browser is kept.
- Roadmap, «Quarter» view: dates come first on a summary bar, so a narrow bar cuts the phase name, not the term.
- Roadmap: the avatars of people on a note no longer cover its text.
- Roadmap: one line under the team row instead of two. Row tone goes in three steps — team, direction, epics — and is the same across the whole row; the team name is larger than the direction name.
- Docker Hub images `dinkimom/beer-tracker` and `dinkimom/beer-tracker-sync-worker` tags `1.38.0` and `latest` (`linux/amd64`, `linux/arm64`).

### Русский

- Вкладка «Квартал» теперь называется «Роадмэп». Переключатель вида на доске назван по масштабу времени: «Квартал», «Недели» и «Дни» (были «Роадмэп», «План» и «Дни»). Сохранённый в браузере уровень остаётся.
- Роадмэп, вид «Квартал»: на сводной полосе даты стоят первыми — на узкой полосе обрезается название фазы, а не срок.
- Роадмэп: аватары тех, кто на заметке, больше не закрывают её текст.
- Роадмэп: под строкой команды одна линия вместо двух. Тон строк идёт тремя ступенями — команда, направление, эпики — и один на всю строку; название команды крупнее названия направления.
- Образы Docker Hub `dinkimom/beer-tracker` и `dinkimom/beer-tracker-sync-worker`, теги `1.38.0` и `latest` (`linux/amd64`, `linux/arm64`).

## [1.37.0] — 2026-11-17

### English

- Quarter board: three levels of detail — «Roadmap», «Plan» and «Days». The roadmap shows whole weeks: one summary bar per phase with the avatars of the people on it, dates rounded to weeks, no tasks. «Days» shows every day and opens all epics; a sprint goal there spans the whole sprint. The level is remembered in the browser.
- Roadmap: vacations and duties are shown, links are drawn between summary bars, notes are visible and editable.
- Quarter board: several people can edit the plan at once. Edits are merged per bar, note and link instead of failing with a conflict and losing the edit; other people's edits arrive live, without a reload.
- Quarter board: presence, as on the sprint board — avatars of the people on the board, and a bar or note that someone else is changing is outlined and locked.
- Quarter board: a header with the quarter, plan signals, presence, the detail switch and version history. The floating toolbar keeps the tools, layers and the agent, plus a new «Cursor» tool.
- Quarter board: with the sidebar open, weeks no longer shrink — the board scrolls instead.
- Fix: the term bar of a collapsed direction no longer runs through a sprint goal.
- Docker Hub images `dinkimom/beer-tracker` and `dinkimom/beer-tracker-sync-worker` tags `1.37.0` and `latest` (`linux/amd64`, `linux/arm64`).

### Русский

- Доска квартала: три уровня детализации — «Роадмэп», «План» и «Дни». Роадмэп показывает целые недели: одна сводная полоса на фазу с аватарами тех, кто ею занят, сроки округлены до недель, задач нет. «Дни» показывают каждый день и раскрывают все эпики; цель спринта там идёт на всю ширину спринта. Уровень запоминается в браузере.
- Роадмэп: видны отпуска и дежурства, связи рисуются между сводными полосами, заметки показаны и правятся.
- Доска квартала: план могут править несколько человек одновременно. Правки сливаются по полосам, заметкам и связям, а не падают с конфликтом и потерей правки; чужие правки приходят сразу, без перезагрузки.
- Доска квартала: присутствие, как на доске спринта — аватары тех, кто на доске; полоса или заметка, которую меняет другой человек, обведена и заблокирована.
- Доска квартала: шапка с кварталом, сигналами плана, присутствием, переключателем детализации и историей версий. На плавающей панели остались инструменты, слои и агент, добавлен инструмент «Курсор».
- Доска квартала: при открытом сайдбаре недели больше не сжимаются — появляется прокрутка.
- Исправление: полоса срока свёрнутого направления больше не проходит сквозь цель спринта.
- Образы Docker Hub `dinkimom/beer-tracker` и `dinkimom/beer-tracker-sync-worker`, теги `1.37.0` и `latest` (`linux/amd64`, `linux/arm64`).

## [1.36.0] — 2026-11-17

### English

- Agent: new tool `move_issues_to_sprint` moves issues to another sprint or to the backlog right away — no draft, no approval on the board. The tracker and the Beer Tracker boards change together, like «Move to sprint» in the planner: the card and its arrows leave the boards of open sprints, the issue lands in the target sprint unplanned. Stale cards left by earlier moves made directly in Jira are cleaned up too; closed sprints keep their cards. The agent is told not to move issues between sprints in the tracker directly.
- Quarter board: a task is shown in the sprint where the tracker holds it. A task moved or removed from a sprint directly in the tracker no longer shows up in its old sprint or in two places at once.
- Quarter board: a row that has only a sprint goal keeps its normal height; when a row has a goal and bars, its title and controls sit on the top line, next to the goal.
- Docker Hub images `dinkimom/beer-tracker` and `dinkimom/beer-tracker-sync-worker` tags `1.36.0` and `latest` (`linux/amd64`, `linux/arm64`).

### Русский

- Агент: новый инструмент `move_issues_to_sprint` переносит задачи в другой спринт или в бэклог сразу — без черновика и подтверждения на доске. Трекер и доски Beer Tracker меняются вместе, как «Перенести в спринт» в планере: карточка и стрелки уходят с досок незакрытых спринтов, задача приходит в целевой спринт без плана. Заодно убираются карточки, брошенные прошлыми переносами прямо в Jira; закрытые спринты не трогаются. Агенту сказано не переносить задачи между спринтами в трекере напрямую.
- Доска квартала: задача показывается в том спринте, где её держит трекер. Перенесённая или убранная из спринта прямо в трекере задача больше не видна в старом спринте и не «лежит в двух местах».
- Доска квартала: строка, где есть только цель спринта, обычной высоты; в строке с целью и полосами название и контролы стоят на верхней линии, напротив цели.
- Образы Docker Hub `dinkimom/beer-tracker` и `dinkimom/beer-tracker-sync-worker`, теги `1.36.0` и `latest` (`linux/amd64`, `linux/arm64`).

## [1.35.0] — 2026-11-17

### English

- Quarter board: sprint goals linked to an epic or direction now show in that row, in the weeks of their sprint — a pill with the type (Delivery / Discovery), the first goal and done/total; all done turns it green. Goals always sit above the bars of the row; click a pill to open the sprint goals.
- Agent: when it sets sprint goals, it links each goal to the plan epic or direction it advances, instead of copying the goal into a quarter note. A goal linked to a row that is not in the plan is rejected right away.
- Quarter toolbar: a «Layers» button, as on the sprint board. «Done epics» (the former «Hide done») and the new «Notes» layer that hides all note cards; turning on the note tool shows notes again. Layers are remembered in the browser.
- The quarter toolbar is grouped: quarter, tools, view (layers, history), signals (mismatches, overlaps — only when there are any), agent.
- Docker Hub images `dinkimom/beer-tracker` and `dinkimom/beer-tracker-sync-worker` tags `1.35.0` and `latest` (`linux/amd64`, `linux/arm64`).

### Русский

- Доска квартала: цели спринтов, привязанные к эпику или направлению, видны в этой строке на неделях своего спринта — пилюля с типом (Delivery / Discovery), первой целью и счётчиком выполнено/всего; все выполнены — зелёная. Цели всегда стоят над полосами строки, клик по пилюле открывает цели спринта.
- Агент: ставя цели спринта, привязывает каждую к эпику или направлению плана, которое она двигает, вместо того чтобы копировать цель в заметку квартала. Цель с привязкой к строке, которой нет в плане, отклоняется сразу.
- Панель квартала: кнопка «Слои», как на доске спринта. «Готовые эпики» (бывшее «Скрыть готовые») и новый слой «Заметки» — прячет все листы заметок; инструмент «Заметка» включает их обратно. Слои запоминаются в браузере.
- Панель квартала разложена по группам: квартал, инструменты, вид (слои, история), сигналы (расхождения, пересечения — только когда есть), агент.
- Образы Docker Hub `dinkimom/beer-tracker` и `dinkimom/beer-tracker-sync-worker`, теги `1.35.0` и `latest` (`linux/amd64`, `linux/arm64`).

## [1.34.0] — 2026-11-16

### English

- Quarter board: plan and sprint sync. The «Mismatches: N» button on the board toolbar (or the epic / direction menu) opens a list «Task | Plan | Sprint»: click the dates that are right, and only the checked rows are applied.
- If the plan is right, the sprint card moves as a whole to the bar's start day, its length stays, and the move goes to the tracker like a move on the sprint board. If the sprint is right, the task bar takes the card's days.
- A single task: click the dashed mismatch outline to get a popover with «Move card» or «Set bar»; a side that can't be applied is dimmed with the reason.
- Sprint goals on the quarter board: each sprint in the team header shows a goals button with progress (✓ done/total, «+ Goals» when empty). It opens a sidebar next to the board where goals can be checked, added and edited.
- Sidebars: a closed sidebar no longer leaves its handle at the edge, and collapsing a sidebar by dragging no longer makes the next one open a few pixels wide.
- Docker Hub images `dinkimom/beer-tracker` and `dinkimom/beer-tracker-sync-worker` tags `1.34.0` and `latest` (`linux/amd64`, `linux/arm64`).

### Русский

- Доска квартала: синхронизация плана и спринта. Кнопка «Расхождения: N» на панели доски (или пункт в меню эпика и направления) открывает список «Задача | План | Спринт»: клик по верным датам — и применяется только отмеченное.
- Верен план — карточка в спринте сдвигается целиком на день начала полосы, длина не меняется, сдвиг уходит в трекер как перенос на доске. Верен спринт — полоса задачи встаёт на дни карточки.
- Одна задача: клик по пунктиру расхождения открывает поповер «Сдвинуть карточку» или «Поставить полосу»; недоступная сторона приглушена с причиной.
- Цели спринтов на доске квартала: у каждого спринта в шапке команды кнопка целей с прогрессом (✓ выполнено/всего, «+ Цели», если пусто). Открывает сайдбар рядом с доской — цели можно отмечать, добавлять и править.
- Сайдбары: у закрытого сайдбара больше нет рукоятки на краю, а сайдбар, стянутый до закрытия, не заставляет следующий открываться шириной в пару пикселей.
- Образы Docker Hub `dinkimom/beer-tracker` и `dinkimom/beer-tracker-sync-worker`, теги `1.34.0` и `latest` (`linux/amd64`, `linux/arm64`).

## [1.33.0] — 2026-11-16

### English

- Quarter board: version history. The clock button on the board toolbar opens a sidebar next to the board with the plan's versions — when, who, whether it was an agent draft or a restore, and what changed (directions, epics, tasks, bars, links, notes). Edits of one person within 10 minutes are kept as one version.
- Click a version to see it on the board, read-only, with its changes marked; «Restore this version» saves it as a new version on top of the current plan, so a restore can be undone too.
- Bars of epics and directions can now be sized to the day, like task bars. Bar height follows the row level (task, epic, direction), so the levels are easier to tell apart.
- Planning a bar: the phase (discovery or delivery) is picked right in the assign menu, so delivery can be put on a direction; a preview of the new bar shows where it will land; the add cell fits the free days of a partly busy week.
- Smaller polish: discovery bars get a pale fill, board menus close with an animation, «Not planned» moved next to the row title, the bar no longer tilts while dragged.
- Operators: migration `0010` adds the `org_quarterly_plan_versions` table. It runs automatically on start (or with `pnpm db:migrate` when `DB_MIGRATIONS_AUTO=false`). History starts with the first edit after the update; the plan as it was before becomes the first version.
- Docker Hub images `dinkimom/beer-tracker` and `dinkimom/beer-tracker-sync-worker` tags `1.33.0` and `latest` (`linux/amd64`, `linux/arm64`).

### Русский

- Доска квартала: история версий. Кнопка с часами на панели доски открывает сайдбар рядом с доской с версиями плана — когда, кто, был ли это черновик агента или откат и что поменялось (направления, эпики, задачи, полосы, связи, заметки). Правки одного человека в пределах 10 минут хранятся одной версией.
- Клик по версии показывает её на доске только для просмотра, с пометками изменений; «Восстановить эту версию» сохраняет её новой версией поверх текущего плана — откат тоже можно откатить.
- Полосы эпиков и направлений теперь ставятся с точностью до дня, как полосы задач. Высота полосы зависит от уровня строки (задача, эпик, направление) — уровни легче различить.
- Назначение полосы: фазу (проработка или поставка) выбирают прямо в меню назначения — поставку можно поставить на направление; превью показывает, куда встанет новая полоса; клетка добавления встаёт на свободные дни частично занятой недели.
- Мелкие доработки: у проработки бледная заливка, меню доски закрываются с анимацией, «Не запланировано» переехало к названию строки, полоса при перетаскивании больше не наклоняется.
- Для администраторов: миграция `0010` добавляет таблицу `org_quarterly_plan_versions`. Она применяется сама при старте (или через `pnpm db:migrate`, если `DB_MIGRATIONS_AUTO=false`). История начинается с первой правки после обновления; план, каким он был до неё, станет первой версией.
- Образы Docker Hub `dinkimom/beer-tracker` и `dinkimom/beer-tracker-sync-worker`, теги `1.33.0` и `latest` (`linux/amd64`, `linux/arm64`).

## [1.32.0] — 2026-11-16

### English

- Quarter board: an epic can have tasks — rows one level below with their own bars, status and notes. A task is a tracker issue or a plain title. Tasks sit under an accordion: the epic shows an arrow and a count, and expands on click.
- Rows can be added right below another row («Add … below» in the row menu) and reordered by dragging the handle on the left — directions, epics and tasks. An epic dropped next to an epic of another direction moves there with its tasks.
- Task bars are planned in working days: drag and resize them with a one-day step, down to one day. While you drag, the row shows a day grid. Bars of epics and directions stay in whole weeks. Overlaps, absences and dependency order are now counted by days, and an epic bar no longer counts as parallel work with the bars of its own tasks.
- Plan versus sprint: when a linked task stands on a sprint board on other days than in the plan, its row shows a dashed outline on the sprint days. Nothing moves by itself.
- The status of a linked epic or task can be changed from the quarter board: click the status tag and pick a tracker transition. Transitions that require extra fields still have to be done in the tracker.
- Clearer hierarchy: direction rows are tinted, epics are bolder, tasks hang on a tree line. The left column, the week header and the team row are now glass, as on the sprint board.
- Notes can be up to six lanes tall. A note written by the agent gets its height from its text.
- Agent: `addEpic` takes `parentEpicId` (a task under an epic) and `afterId`; new `moveEpic` and `moveDirection`; a task bar given by dates keeps its days; `get_quarterly_plan` returns `sprintCards` — where linked tasks stand in sprints.
- Fixes on the swimlane: the absence label no longer slides under a card, and a card expanded on hover no longer slips under its neighbor when it collapses.
- Docker Hub images `dinkimom/beer-tracker` and `dinkimom/beer-tracker-sync-worker` tags `1.32.0` and `latest` (`linux/amd64`, `linux/arm64`).

### Русский

- Доска квартала: у эпика появились задачи — строки уровнем ниже со своими полосами, статусом и заметками. Задача — из трекера или просто названием. Задачи лежат под аккордеоном: у эпика стрелка и счётчик, список раскрывается по клику.
- Строку можно добавить сразу под другой («Добавить … ниже» в меню строки) и переставить, потянув за ручку слева, — направления, эпики и задачи. Эпик, отпущенный рядом с эпиком другого направления, переезжает туда вместе с задачами.
- Полосы задач ставятся рабочими днями: их тянут и растягивают с шагом в день, минимум — день. Пока полосу тянут, в строке видна сетка дней. Полосы эпиков и направлений остаются неделями. Пересечения, отсутствия и порядок зависимостей теперь считаются по дням, а полоса эпика больше не считается параллельной работой с полосами его собственных задач.
- План и спринт: если привязанная задача стоит на доске спринта не в те дни, что в плане, в её строке появляется пунктирный контур на днях из спринта. Само ничего не двигается.
- Статус привязанного эпика или задачи можно сменить с доски квартала: клик по тегу статуса и выбор перехода из трекера. Переходы, которым трекер требует заполнить поля, по-прежнему делаются в трекере.
- Иерархия стала заметнее: строки направлений тонированы, эпики полужирные, задачи висят на «ветке». Левая колонка, шапка недель и строка команды теперь стеклянные, как на доске спринта.
- Заметка может быть высотой до шести дорожек. Заметке, которую пишет агент, высота подбирается по тексту.
- Агент: `addEpic` принимает `parentEpicId` (задача под эпиком) и `afterId`; новые `moveEpic` и `moveDirection`; полоса задачи, заданная датами, сохраняет дни; `get_quarterly_plan` отдаёт `sprintCards` — где привязанные задачи стоят в спринтах.
- Исправления на свимлейне: лейбл отсутствия больше не уезжает под карточку, а карточка, раскрытая по наведению, не уходит под соседнюю при сворачивании.
- Образы Docker Hub `dinkimom/beer-tracker` и `dinkimom/beer-tracker-sync-worker`, теги `1.32.0` и `latest` (`linux/amd64`, `linux/arm64`).

## [1.31.1] — 2026-11-16

### English

- Quarter board: a dependency arrow between bars in neighboring weeks, or between bars whose dates overlap, now leaves the edge of the first bar and turns once instead of looping around the row.
- Dependencies with a broken order are muted orange at rest and bright under the cursor, like the other dependencies of the hovered bar.
- Agent on the sprint board: `get_sprint_context` returns `meta.boardVersion`, and `propose_plan_patch` takes it as `ifBoardVersion`. If someone changed the board after the agent read it, the agent gets a `board_changed_since_read` warning; the draft is still written.
- Replacing an unconfirmed draft: when the new draft leaves out cards, goals or notes of the previous one, the agent must explain it in the session message — the server lists what is gone and rejects the call without `draftMessage`.
- Docker Hub images `dinkimom/beer-tracker` and `dinkimom/beer-tracker-sync-worker` tags `1.31.1` and `latest` (`linux/amd64`, `linux/arm64`).

### Русский

- Доска квартала: стрелка зависимости между полосами в соседних неделях и между полосами с пересекающимися сроками теперь выходит из края первой полосы и поворачивает один раз, а не обходит строку петлёй.
- Зависимости с нарушенным порядком в покое приглушённо-оранжевые и яркие под курсором — как остальные зависимости полосы, на которую навели.
- Агент на доске спринта: `get_sprint_context` отдаёт `meta.boardVersion`, а `propose_plan_patch` принимает её как `ifBoardVersion`. Если доску изменили после того, как агент её прочитал, он получает предупреждение `board_changed_since_read`; черновик при этом записывается.
- Замена неподтверждённого черновика: если новый черновик не переносит часть карточек, целей или заметок прежнего, агент обязан объяснить это в сообщении сессии — сервер перечисляет, что уходит, и отклоняет вызов без `draftMessage`.
- Образы Docker Hub `dinkimom/beer-tracker` и `dinkimom/beer-tracker-sync-worker`, теги `1.31.1` и `latest` (`linux/amd64`, `linux/arm64`).

## [1.31.0] — 2026-11-16

### English

- Quarter board: time off and duty now behave like assignment bars. Click a week and pick a person — the chip appears at once; drag it or pull its edges with a one-day step; click it for a menu with the kind and removal. The form with dates is gone from the quarter (the sprint board keeps its popover).
- Each team has two rows instead of one: «Duty» (a rota, the person is working) and «Vacation and sick leave» (the person is away). Chips are the same size as bars; a short one shows just the avatar instead of a clipped name.
- Bars are colored by the status of their row — the same palette as the status tag — instead of by person. Duty days on a bar use the same hatch as problem spans; the icon tells a risk from a problem.
- A lighter line now separates epic rows, and sprint boundaries run through a team's rows in the same color as the lines between directions.
- Agent draft on the quarter: a row that only gets a tracker issue key is marked «linked»; «changed» is kept for renames and other edits.
- Tech sprints are removed from the product: the event kind and its Web/Back/QA track are gone from the sprint board popover, the quarter, the API and the agent tools. Availability events are now vacation, sick leave and duty. The API and the agent reject `tech_sprint` like any unknown kind.
- Operators: migration `0009` runs automatically on start (or with `pnpm db:migrate` when `DB_MIGRATIONS_AUTO=false`). It **deletes existing tech sprint events** from `board_availability_events`, drops the `tech_sprint_type` column and limits `event_type` to `vacation`, `sick_leave`, `duty`. This cannot be undone — back up the table first if you need those events. No new env vars.
- Docker Hub images `dinkimom/beer-tracker` and `dinkimom/beer-tracker-sync-worker` tags `1.31.0` and `latest` (`linux/amd64`, `linux/arm64`).

### Русский

- Доска квартала: отпуска и дежурства теперь ведут себя как полосы назначений. Клик по неделе и выбор человека — плашка сразу на месте; её тянут целиком и за края с шагом в день; клик открывает меню с видом и удалением. Формы с датами на квартале больше нет (на доске спринта поповер остался).
- У команды две строки вместо одной: «Дежурства» (график, человек работает) и «Отпуска и больничные» (человека нет). Плашки того же размера, что полосы; короткая показывает только аватар, а не обрезанное имя.
- Полосы красятся по статусу своей строки — той же палитрой, что тег статуса, — а не по человеку. Дни дежурства на полосе штрихуются так же, как проблемные участки; риск от проблемы отличает значок.
- Между строками эпиков появилась слабая линия, а границы спринтов идут через строки команды тем же цветом, что линии между направлениями.
- Черновик агента на квартале: строка, которой только поставили ключ задачи трекера, помечается «прилинковано»; «изменено» остаётся за переименованием и остальными правками.
- Техспринты убраны из продукта: вид события и его направление (Web/Back/QA) исчезли из поповера доски спринта, с квартала, из API и инструментов агента. События доступности теперь — отпуск, больничный и дежурство. API и агент отвечают на `tech_sprint` ошибкой, как на любой неизвестный вид.
- Для администраторов: миграция `0009` применяется сама при старте (или через `pnpm db:migrate`, если `DB_MIGRATIONS_AUTO=false`). Она **удаляет существующие события-техспринты** из `board_availability_events`, убирает колонку `tech_sprint_type` и оставляет в `event_type` только `vacation`, `sick_leave`, `duty`. Отменить это нельзя — если события нужны, сохраните таблицу заранее. Новых переменных окружения нет.
- Образы Docker Hub `dinkimom/beer-tracker` и `dinkimom/beer-tracker-sync-worker`, теги `1.31.0` и `latest` (`linux/amd64`, `linux/arm64`).

## [1.30.0] — 2026-11-15

### English

- New «Quarter» tab in the planner: one quarterly plan per organization with all teams on a single week grid. Directions and epics, people assigned by weeks, dependencies between assignments, notes, time off and duty, each team's sprints; the epic column is resizable. The plan is stored on the server and saved with version checks, so two people do not overwrite each other.
- Directions link to tracker epics and plan epics to any tracker issue: the title and status come from the tracker.
- Discovery and delivery in the plan: an assignment has a phase, and discovery can sit in the direction row before the feature is split into epics. A direction whose discovery has ended with no delivery planned is marked «researched, not split».
- Plan problems and risks (overlaps, overload from three epics a week, person not in the team, duty) are computed by the same code for the board and for agents. Duty is now a risk, not unavailability — in the sprint as well: it no longer reduces capacity.
- Agent on the quarter board: it proposes a draft that you accept or reject item by item, as on the sprint board. New MCP tools for the quarterly plan, for finding tracker epics and for team composition (changing the composition is admin-only).
- The quarter in the sprint: the agent sees who the quarter expects on which epics during the sprint and what its quarter draft changes; the «Sprint goals» scenario builds goals from the quarter.
- A sprint goal can be linked to a quarterly plan row — an epic or a direction — right under the goal on the sprint board. If the row is later removed from the plan, the goal shows it.
- Fixes: Jira avatars are checked per employee, new ones appear at once; tracker epic search looks in the board's project.
- /demo/planner has the Quarter tab on fixtures.
- Operators: database migrations `0005`–`0008` run automatically on start (or with `pnpm db:migrate` when `DB_MIGRATIONS_AUTO=false`). `0005` drops the tables of the previous quarterly plan together with their data; `0006`–`0007` create the new plan and agent draft tables; `0008` adds plan row columns to `sprint_goals`. No new env vars.
- Docker Hub images `dinkimom/beer-tracker` and `dinkimom/beer-tracker-sync-worker` tags `1.30.0` and `latest` (`linux/amd64`, `linux/arm64`).

### Русский

- Новая вкладка «Квартал» в планере: один квартальный план на организацию, все команды в общей сетке недель. Направления и эпики, люди по неделям, зависимости между назначениями, заметки, отпуска и дежурства, спринты каждой команды; ширина колонки эпиков меняется. План хранится на сервере и сохраняется с проверкой версии — двое не перетирают правки друг друга.
- Направления привязываются к эпикам трекера, эпики плана — к любой задаче: название и статус берутся из трекера.
- Discovery и delivery в плане: у назначения есть фаза, проработку можно поставить в строку направления, пока фича не разбита на эпики. Направление, у которого проработка кончилась, а поставка не запланирована, помечается «проработано, не разбито».
- Проблемы и риски плана (пересечения, перегруз от трёх эпиков в неделю, человек не в команде, дежурство) считает один код для доски и агентов. Дежурство теперь риск, а не недоступность — и в спринте тоже: капасити оно больше не уменьшает.
- Агент на доске квартала: предлагает черновик, который принимается и отклоняется по пунктам, как на доске спринта. Новые MCP-инструменты для квартального плана, поиска эпиков трекера и состава команд (менять состав может только администратор).
- Квартал в спринте: агент видит, кого квартал ждёт на каких эпиках в неделях спринта и что меняет его черновик квартала; сценарий «Цели спринта» собирает цели от квартала.
- Цель спринта можно привязать к строке квартального плана — эпику или направлению — прямо под целью на доске спринта. Если строку потом удалили из плана, у цели это видно.
- Исправлено: аватары из Jira сверяются по каждому сотруднику, новые появляются сразу; поиск эпиков трекера идёт по проекту доски.
- На /demo/planner вкладка «Квартал» работает на фикстурах.
- Для администраторов: миграции БД `0005`–`0008` применяются сами при старте (или через `pnpm db:migrate`, если `DB_MIGRATIONS_AUTO=false`). `0005` удаляет таблицы прежнего квартального плана вместе с данными; `0006`–`0007` создают таблицы нового плана и черновиков агента; `0008` добавляет в `sprint_goals` колонки строки плана. Новых переменных окружения нет.
- Образы Docker Hub `dinkimom/beer-tracker` и `dinkimom/beer-tracker-sync-worker`, теги `1.30.0` и `latest` (`linux/amd64`, `linux/arm64`).

## [1.29.2] — 2026-11-04

### English

- New Year theme: a garland hangs above the header with softly twinkling bulbs (still when reduced motion is on) that no longer overlap the tabs; snow now falls over the content instead of under it; the logo shows a 🎄 instead of the beer mug. Snow is also on /demo/planner. The theme period is unchanged: December 15 — January 15.
- Notes created or edited by the agent get a height that fits their text, so they no longer come out cut off or with empty space.
- Fix: a setting stored in the browser is no longer overwritten when a component mounts — the New Year theme can be turned back on.
- Operators: no database migrations or new env vars.
- Docker Hub images `dinkimom/beer-tracker` and `dinkimom/beer-tracker-sync-worker` tags `1.29.2` and `latest` (`linux/amd64`, `linux/arm64`).

### Русский

- Новогодняя тема: над шапкой гирлянда с мягко мерцающими лампочками (без анимации при «уменьшить движение»), которая больше не налезает на вкладки; снег падает поверх контента, а не под ним; в логотипе 🎄 вместо кружки. Снег есть и на /demo/planner. Период оформления прежний: 15 декабря — 15 января.
- Заметки, которые создаёт или правит агент, получают высоту по тексту — без обрезки и пустого места.
- Исправлено: настройка в браузере больше не перетирается при монтировании компонента — новогоднюю тему снова можно включить.
- Для администраторов: миграций БД и новых переменных окружения нет.
- Образы Docker Hub `dinkimom/beer-tracker` и `dinkimom/beer-tracker-sync-worker`, теги `1.29.2` и `latest` (`linux/amd64`, `linux/arm64`).

## [1.29.1] — 2026-11-03

### English

- Every member of an organization can open and edit the boards of all its teams. Team membership now only decides who appears on the team's board. A member of a team opens their team's board by default (own teams come first in the board list); someone outside any team lands on the board picker instead of «no access».
- Operators: no database migrations or new env vars.
- Docker Hub images `dinkimom/beer-tracker` and `dinkimom/beer-tracker-sync-worker` tags `1.29.1` and `latest` (`linux/amd64`, `linux/arm64`).

### Русский

- Любой участник организации может открывать и править доски всех её команд. Членство в команде теперь решает только, кто стоит на доске команды. Участник команды по умолчанию попадает на доску своей команды (свои команды — первыми в списке досок); человек вне команд попадает на выбор доски вместо «нет доступа».
- Для администраторов: миграций БД и новых переменных окружения нет.
- Образы Docker Hub `dinkimom/beer-tracker` и `dinkimom/beer-tracker-sync-worker`, теги `1.29.1` и `latest` (`linux/amd64`, `linux/arm64`).

## [1.29.0] — 2026-11-03

### English

- Sprint goals are written to the Jira sprint goal: creating, editing or deleting a goal (also from the agent's plan) replaces the Jira sprint «Goal» field with the list of all goals. One-way; if Jira refuses, the goal is still saved in Beer Tracker.
- «What to hand to the agent» now uses board rules in code: only unstarted, non-QA tasks in the tracker sprint that do not wait for an open task, smallest first. The agent sorts them into «Can hand off», «Needs clarification» (questions for you) and «Not for the agent»; risk signs (security, migrations, payments, public API, shared modules, no tests) keep a task out of the first group.
- The agent bridge clones task repositories itself: no more local folder setup. The repository address is asked in the chat once (or picked by the agent), cloned into `~/.beer-tracker/repos` and fetched before each task. The agent sets up the environment and checks from the project's own rules (CLAUDE.md, AGENTS.md, README, Makefile, docker-compose). The chat shows clone progress and the command being run.
- The agent picks the repository from the task itself: one shared list of repositories instead of per-queue settings; commits with the task key or related keys decide, otherwise the brief, otherwise it asks.
- Faster first clone: if you already have the repository locally, history is taken from there (minutes instead of half an hour); otherwise a partial clone. ssh is tried before https.
- Notes: a 🔄 «in progress» reaction in the quick row.
- Fixes: Jira sprint tasks follow the board filter; a note with a checklist can be dragged by an item; checked items and mentions in notes are readable in the dark theme; card dimming on link hover is smooth; the status submenu in the context menu is at most 200px tall.
- Operators: no database migrations or new env vars. Developers using the agent should restart `pnpm agent-bridge` — the old bridge does not take development sessions from the new planner; folder settings are migrated by their origin on first start.
- Docker Hub images `dinkimom/beer-tracker` and `dinkimom/beer-tracker-sync-worker` tags `1.29.0` and `latest` (`linux/amd64`, `linux/arm64`).

### Русский

- Цели спринта пишутся в цель спринта Jira: создание, правка и удаление цели (в том числе из плана агента) перезаписывают поле «Цель» спринта в Jira списком всех целей. Синхронизация односторонняя; если Jira отказала, цель всё равно сохраняется в Beer Tracker.
- «Что отдать агенту» опирается на правила доски в коде: только не начатые задачи не на QA, в спринте трекера и не ждущие открытую задачу, от меньшей оценки к большей. Агент раскладывает их на «Можно отдать», «Нужно уточнить» (вопросы вам) и «Не для агента»; признаки риска (безопасность, миграции, платежи, публичный API, общий модуль, нет тестов) не пускают задачу в первую группу.
- Мост агента сам клонирует репозитории задач — настраивать папки больше не нужно. Адрес репозитория спрашивается в чате один раз (или агент выбирает сам), клон лежит в `~/.beer-tracker/repos`, перед задачей — fetch. Окружение и проверки агент поднимает по правилам проекта (CLAUDE.md, AGENTS.md, README, Makefile, docker-compose). В чате видно прогресс клонирования и выполняемую команду.
- Репозиторий агент выбирает по самой задаче: общий список репозиториев вместо настроек по очередям; решают коммиты с ключом задачи или связанных задач, иначе бриф, не уверен — спрашивает.
- Первый клон быстрее: если репозиторий уже есть у вас локально, история берётся оттуда (минуты вместо получаса), иначе частичный клон. Сначала ssh, потом https.
- Заметки: реакция 🔄 «в работе» в быстром ряду.
- Исправления: задачи спринта Jira фильтруются по фильтру доски; заметку с чек-листом можно тащить за пункт; отмеченные пункты и упоминания в заметках читаются в тёмной теме; карточки плавно затемняются при наведении на связи; подменю статуса в контекстном меню не выше 200px.
- Для администраторов: миграций БД и новых переменных окружения нет. Разработчикам с агентом — перезапустить `pnpm agent-bridge`: старый мост не берёт сессии разработки от нового планера; настройки папок переносятся по origin при первом запуске.
- Образы Docker Hub `dinkimom/beer-tracker` и `dinkimom/beer-tracker-sync-worker`, теги `1.29.0` и `latest` (`linux/amd64`, `linux/arm64`).

## [1.28.0] — 2026-10-30

### English

- The agent can now do a task in code. «Agent» in the card menu opens a chat about the task with «Do it in code»: the request is prefilled, you can add to it, and the agent starts when you send it. It works on its own branch `agent/<key>`, runs the project checks, commits and sends the branch for review — it never pushes.
- Review right in the chat: the result card shows the branch, the checks, the changed files with +/− (click a file to see its diff in place, or open it in VS Code) and «Push and open MR» — the bridge pushes on your click and opens the GitLab MR / GitHub PR page. What the agent did not do is listed separately with «Do it» buttons.
- «What to hand to the agent» skill: the agent goes through the sprint and suggests simple tasks it can do on its own, with a reason for each. Tick them and «Hand off selected» starts one development session per task.
- The board shows the agent's work: tasks in progress, waiting for you or ready for review get a badge on the card (click it on the swimlane to open the chat); suggested tasks get a dashed badge.
- Several agent sessions at once: switch between them from the chat header (a dropdown with search, like in Claude Code); a new session no longer closes the previous one. The chat is now as wide as the toolbar.
- Local agent bridge: Settings → Agent lists repositories with their task queues (several repositories per queue — the agent picks one), check commands (`{worktree}` = the working copy, e.g. to run checks in docker) and what to copy from the main folder. A new folder starts working after you confirm it in the bridge terminal. At most `AGENT_BRIDGE_MAX_PARALLEL` (2) agents run at once, the rest wait in a queue. When a run fails or the agent stays silent, the chat says so.
- MCP: `get_task_brief` returns a task with everything the board knows about it (notes, arrows, feature, goals); `transition_issue` moves a task to «in progress» / «review» following the team's own workflow learned from neighbouring tasks; sprint context marks board cards whose issue is in another tracker sprint (`inTrackerSprint: false`).
- Burndown: Jira status transitions are matched by id, so tasks burn down when the changelog and the status catalog use different languages.
- Backlog: sticky section headers; an empty sprint suggests dragging tasks from the backlog.
- Operators: two database migrations (`0003`, `0004`, new columns only) run automatically on start. For development sessions run `pnpm agent-bridge` on the developer's machine and add repositories in Settings → Agent; `AGENT_BRIDGE_REPOS` / `AGENT_BRIDGE_DEV_BASH` are not used.
- Docker Hub images `dinkimom/beer-tracker` and `dinkimom/beer-tracker-sync-worker` tags `1.28.0` and `latest` (`linux/amd64`, `linux/arm64`).

### Русский

- Агент делает задачу в коде. «Агенту» в меню карточки открывает чат по задаче с выбором «Сделать в коде»: просьба уже в поле, её можно дописать, агент стартует по отправке. Работает в своей ветке `agent/<ключ>`, гоняет проверки проекта, коммитит и присылает ветку на ревью — сам не пушит.
- Ревью прямо в чате: в карточке результата — ветка, проверки, изменённые файлы с +/− (клик раскрывает дифф на месте или открывает файл в VS Code) и «Запушить и открыть MR»: мост пушит по вашему клику и открывает страницу MR в GitLab / PR в GitHub. Что агент не сделал — отдельным списком с кнопкой «Доделать».
- Скилл «Что отдать агенту»: агент разбирает спринт и предлагает простые задачи, которые сделает сам, с причиной по каждой. Отметьте нужные — «Отдать выбранные» запускает по сессии разработки на задачу.
- Работа агента видна на доске: у задач в работе, ждущих вас и готовых к ревью — значок на карточке (на свимлейне клик открывает чат); у предложенных агентом — пунктирный.
- Несколько сессий с агентом одновременно: переключение в заголовке чата (выпадающий список с поиском, как в Claude Code); новая сессия больше не закрывает прежнюю. Чат стал шириной в тулбар.
- Локальный мост агента: Настройки → Агент — репозитории с очередями задач (у очереди может быть несколько репозиториев — агент выбирает сам), команды проверок (`{worktree}` — рабочая копия, например чтобы гонять проверки в docker) и что скопировать из основной папки. Новая папка работает после подтверждения в терминале моста. Одновременно — не больше `AGENT_BRIDGE_MAX_PARALLEL` (2) агентов, остальные ждут в очереди. Если прогон упал или агент промолчал, чат об этом скажет.
- MCP: `get_task_brief` — задача со всем, что о ней знает доска (заметки, стрелки, фича, цели); `transition_issue` двигает задачу «в работу» / «на ревью» по флоу команды, выведенному из соседних задач; контекст спринта помечает карточки, чья задача в трекере уже в другом спринте (`inTrackerSprint: false`).
- Burndown: переходы статусов Jira сопоставляются по id — задачи сгорают, даже когда история и справочник статусов на разных языках.
- Бэклог: заголовки секций прилипают при прокрутке; в пустом спринте — подсказка перетащить задачи из бэклога.
- Для администраторов: две миграции БД (`0003`, `0004`, только новые колонки) применяются сами при старте. Для сессий разработки — `pnpm agent-bridge` на машине разработчика и репозитории в Настройках → Агент; `AGENT_BRIDGE_REPOS` / `AGENT_BRIDGE_DEV_BASH` больше не используются.
- Образы Docker Hub `dinkimom/beer-tracker` и `dinkimom/beer-tracker-sync-worker`, теги `1.28.0` и `latest` (`linux/amd64`, `linux/arm64`).

## [1.27.0] — 2026-10-29

### English

- Kanban has its own card layout: Settings → Planning → «Customize card» under the kanban options. Fields are arranged in slots like on the swimlane, with a preview of a card in a column. By default the card looks as before: no parent, the assignee on its own row, the status set by the column. Swimlane cards are unchanged.
- A tracker field holding users (one or a list, Jira and Yandex Tracker) can be shown as «Avatars» on the card: up to three avatars, the photo of the employee with the same id, otherwise initials. A field without users stays text.
- The «Incident severity» field is removed from the card and the sidebar. Show it, if needed, as a regular tracker field in the card settings.
- Swimlane: a split task whose last segment ends on the last sprint day no longer adds an empty column after the sprint.
- Local agent bridge: Claude CLI reads links from the chat via `WebFetch` and searches and reads Notion through the claude.ai Notion connector (read-only).
- Docker Hub images `dinkimom/beer-tracker` and `dinkimom/beer-tracker-sync-worker` tags `1.27.0` and `latest` (`linux/amd64`, `linux/arm64`).

### Русский

- У канбана своя раскладка карточки: Настройки → Планирование → «Настроить карточку» в блоке канбана. Поля расставляются по слотам, как на свимлейне, с превью карточки в колонке. По умолчанию карточка как раньше: без родителя, исполнитель отдельной строкой, статус задаёт колонка. Карточки свимлейна не меняются.
- Поле трекера с пользователями (один или список, Jira и Яндекс Трекер) можно показать на карточке как «Аватары»: до трёх аватаров, фото — у сотрудника с тем же id, иначе инициалы. Поле без людей остаётся текстом.
- Поле «Критичность инцидента» убрано с карточки и из сайдбара. При необходимости его можно вывести как обычное поле трекера в настройке карточки.
- Свимлейн: разрезанная задача, чей последний отрезок кончается в последний день спринта, больше не добавляет пустую колонку после спринта.
- Локальный мост агента: Claude CLI читает ссылки из чата через `WebFetch`, ищет и читает Notion через коннектор claude.ai Notion (только чтение).
- Образы Docker Hub `dinkimom/beer-tracker` и `dinkimom/beer-tracker-sync-worker`, теги `1.27.0` и `latest` (`linux/amd64`, `linux/arm64`).

## [1.26.1] — 2026-10-29

### English

- The retro sidebar shows the sprint's delivery and discovery goals with a done counter; a goal can be ticked as done right there (the text is not editable).
- Deleting your own sprint comment awaiting approval no longer fails with a Postgres type error.
- MCP agent: `deletePosition.moveToSprintId` moves a task to another tracker sprint, like «Move to sprint» in the card menu. The card and its links leave the board and the issue is added to the target sprint after apply; works for unplanned tasks too.
- MCP agent: `whoami` returns `me` (your assignee id on the board) and warns when your staff card is not linked to your tracker user; `resolve_person` reports `trackerLinked` and no longer passes a staff id off as a tracker id; sprint context warns about backlog assignees with no swimlane on the board.
- Docker Hub images `dinkimom/beer-tracker` and `dinkimom/beer-tracker-sync-worker` tags `1.26.1` and `latest` (`linux/amd64`, `linux/arm64`).

### Русский

- В сайдбаре ретро — цели спринта (delivery и discovery) со счётчиком выполненных; цель можно отметить выполненной прямо там (текст не редактируется).
- Удаление своего комментария спринта, ожидающего одобрения, больше не падает с ошибкой типов Postgres.
- MCP-агент: `deletePosition.moveToSprintId` переносит задачу в другой спринт трекера, как «Перенести в спринт» в меню карточки. Карточка и её стрелки уходят с доски, после применения задача добавляется в целевой спринт; работает и для задач без карточки.
- MCP-агент: `whoami` возвращает `me` (ваш id исполнителя на доске) и предупреждает, если карточка сотрудника не привязана к пользователю трекера; `resolve_person` сообщает `trackerLinked` и больше не выдаёт id сотрудника за id трекера; контекст спринта предупреждает об исполнителях бэклога без строки на доске.
- Образы Docker Hub `dinkimom/beer-tracker` и `dinkimom/beer-tracker-sync-worker`, теги `1.26.1` и `latest` (`linux/amd64`, `linux/arm64`).

## [1.26.0] — 2026-10-29

### English

- Removed the CalDAV (Mail.ru) calendar integration: the busy lane under swimlane rows, the «Calendar» layer in the visibility menu and the «Calendar» settings tab. It showed only busy/free time without meeting content. Google Calendar meetings with notes from Notion are recorded as a future idea.
- A task closes through a transition to a status of type «done», not by the word «closed» in the status: overdue tasks, sprint goals on sprint completion and «Log work» find the closing transition the same way. In Jira this works for «Done»-category statuses with any name.
- Manual status change sends a resolution only where the tracker requires it (Yandex Tracker). Jira sets the resolution in its workflow and no longer rejects the transition with 400.
- The MCP agent counts carried-over tasks by the same «done» rule as the planner.
- The date picker, period picker and month calendar follow the interface language.
- Removed the leftover features and documents API from the deleted epic editor; those endpoints did not check the organization.
- The old system demo organization is removed by database migration `0002` on start. No operator action needed: migrations apply automatically.
- Docker Hub images `dinkimom/beer-tracker` and `dinkimom/beer-tracker-sync-worker` tags `1.26.0` and `latest` (`linux/amd64`, `linux/arm64`).

### Русский

- Удалена интеграция с календарём CalDAV (Mail.ru): дорожка занятости под строками свимлейна, слой «Календарь» в меню видимости и вкладка «Календарь» в настройках. Она показывала только «занят / свободен» без содержания встреч. Встречи из Google Calendar с заметками из Notion записаны как идея на будущее.
- Задача закрывается переходом в статус типа «завершено», а не по слову «closed» в статусе: просрочка, цели при завершении спринта и «Учесть работу» находят закрывающий переход одинаково. В Jira это работает для статусов категории «Done» с любым названием.
- Ручная смена статуса передаёт резолюцию только там, где её требует трекер (Яндекс Трекер). Jira ставит резолюцию в своём workflow и больше не отвечает на переход ошибкой 400.
- MCP-агент считает перенесённые задачи по тому же правилу «сделано», что и планер.
- Выбор даты, периода и календарь месяца следуют языку интерфейса.
- Удалён оставшийся от редактора эпиков API фич и документов: эти эндпоинты не проверяли организацию.
- Старая системная демо-организация удаляется миграцией БД `0002` при старте. Действий от операторов не нужно: миграции применяются сами.
- Образы Docker Hub `dinkimom/beer-tracker` и `dinkimom/beer-tracker-sync-worker`, теги `1.26.0` и `latest` (`linux/amd64`, `linux/arm64`).

## [1.25.2] — 2026-10-28

### English

- Links on the swimlane can be drawn in either direction: click the later task first or the earlier one, the link is still stored from earlier to later, and the preview arrow already points that way.
- Link arrows no longer fly off the board after a card is re-mounted (switching sprints, rebuilding rows).
- The overdue strip runs over days off without gaps, like the fact timeline.
- Hovering a note, photo or diagram no longer dims the fact timeline: only task cards have a fact.
- Demo planner: a link between two tasks no longer disappears right after it is drawn; Ken Thompson has a portrait.
- Docker Hub images `dinkimom/beer-tracker` and `dinkimom/beer-tracker-sync-worker` tags `1.25.2` and `latest` (`linux/amd64`, `linux/arm64`).

### Русский

- Связь на свимлейне можно тянуть в любую сторону: хоть от поздней задачи к ранней, хранится она всё равно «раньше → позже», и стрелка-превью смотрит так же.
- Стрелки связей не улетают за доску, когда карточка перемонтировалась (смена спринта, перестроение строк).
- Полоса просрочки идёт поверх выходных без разрывов, как факт-таймлайн.
- Наведение на заметку, фото или схему не приглушает факт-таймлайн: факт есть только у задач.
- Демо планера: связь между задачами не пропадает сразу после рисования; у Кена Томпсона появился портрет.
- Образы Docker Hub `dinkimom/beer-tracker` и `dinkimom/beer-tracker-sync-worker`, теги `1.25.2` и `latest` (`linux/amd64`, `linux/arm64`).

## [1.25.1] — 2026-10-26

### English

- Auto-placement and «place by person» no longer put cards on organization holidays.
- Sprint tasks follow the tracker's own order (Jira Rank / LexoRank); the Jira Rank field is found automatically.
- Transition dialog: user fields (assignee, QA, reporter and Yandex Tracker screen fields) are picked from the people list.
- Notes: Backspace at the start of a heading turns it into a paragraph; a checklist preview card can be dragged by its text.
- Docker Hub images `dinkimom/beer-tracker` and `dinkimom/beer-tracker-sync-worker` tags `1.25.1` and `latest` (`linux/amd64`, `linux/arm64`).

### Русский

- Авторасстановка и расстановка «по человеку» не ставят карточки на праздники организации.
- Задачи спринта идут в порядке трекера (Jira Rank / LexoRank); поле Rank в Jira находится автоматически.
- Модалка перехода: поля-пользователи (исполнитель, QA, автор и поля экранов Яндекс Трекера) выбираются из списка людей.
- Заметки: Backspace в начале заголовка превращает его в абзац; карточку с чеклист-превью можно тянуть за текст.
- Образы Docker Hub `dinkimom/beer-tracker` и `dinkimom/beer-tracker-sync-worker`, теги `1.25.1` и `latest` (`linux/amd64`, `linux/arm64`).

## [1.25.0] — 2026-10-26

### English

- **Security: the API now requires sign-in.** Planner, tracker and feature endpoints used to answer requests without a product session, and tracker calls fell back to the organization's stored token. Now they return 401, and the planner sends the user to sign in again (`/auth-setup` reissues the session from the tracker token). Public endpoints are only sign-in, MCP OAuth, cron with its secret and first-run setup.
- **Database migrations.** The schema now lives in numbered files `database/migrations/`, and applied files are recorded in `schema_migrations`. The app applies new migrations on start; `pnpm db:migrate` does the same by hand. The first migration brings a database created by any earlier `init.sql` up to date.
- **Action for operators:** the app's database role needs DDL rights (create and alter its tables). If production runs without them, set `DB_MIGRATIONS_AUTO=false` and run `pnpm db:migrate` as the table owner before starting each new version. If planner photos were still stored in the database (BYTEA), the first start removes them, as the app already did on first use. `database/init.sql` and the old `database/*.sql` files are gone; data-only scripts for old installations are in `database/legacy/`.
- «Done» is decided by the tracker: in Yandex Tracker a status of type «done» with a resolution, in Jira a status in the «done» category. Burndown, metrics, retro, score and the board use this one rule; the organization's «ready status» setting is no longer used.
- Agent plan changes apply all at once or not at all, and the same confirmation cannot be applied twice.
- If a task saved in the planner did not update in the tracker (assignee or dates), a toast now names the tasks instead of failing silently.
- Two people editing the same note no longer overwrite each other silently: the second save shows a conflict and loads the current note.
- Jira: if a transition fails, the fields written before it are reverted.
- Moving a feature row to another sprint no longer loses it when that sprint is open in another tab.
- Quick add near the end of a sprint no longer shortens the card; photos and diagrams are unavailable where they do not fit.
- The burndown ideal line skips organization holidays; sprint score matches the numbers shown.
- Moving a task to another sprint keeps the tracker's own issue links.
- Removed unused screens: Occupancy, quarterly planning, the epic editor, the Bugs (SLA) tab and GitLab merge request facts. Their database tables are kept for now.
- Docker Hub images `dinkimom/beer-tracker` and `dinkimom/beer-tracker-sync-worker` tags `1.25.0` and `latest` (`linux/amd64`, `linux/arm64`).

### Русский

- **Безопасность: API требует входа.** Эндпоинты планера, трекера и фич отвечали на запросы без сессии продукта, а вызовы трекера брали сохранённый токен организации. Теперь ответ 401, и планер отправляет пользователя войти заново (`/auth-setup` выдаёт сессию по токену трекера). Без входа доступны только вход, OAuth для MCP, cron по секрету и первичная настройка.
- **Миграции БД.** Схема теперь в нумерованных файлах `database/migrations/`, применённые записываются в `schema_migrations`. Приложение применяет новые миграции при старте, вручную — `pnpm db:migrate`. Первая миграция доводит до актуальной схемы БД, созданную любой прежней версией `init.sql`.
- **Действие для операторов:** роли приложения в БД нужны права на DDL (создавать и менять свои таблицы). Если в проде их нет, задайте `DB_MIGRATIONS_AUTO=false` и запускайте `pnpm db:migrate` под владельцем таблиц перед стартом каждой новой версии. Если фото планера ещё хранились в БД (BYTEA), первый старт удалит их — так раньше делало приложение при первом обращении. `database/init.sql` и старые `database/*.sql` удалены; разовые скрипты переноса данных для старых инсталляций — в `database/legacy/`.
- «Сделано» определяет трекер: в Яндекс Трекере — статус типа «завершено» с резолюцией, в Jira — статус категории «done». Burndown, метрики, ретро, скор и доска считают по одному правилу; настройка «статус готовности» организации больше не используется.
- Изменения плана от агента применяются целиком или никак, одно подтверждение нельзя применить дважды.
- Если сохранённая в планере задача не обновилась в трекере (исполнитель или даты), тост называет эти задачи, а не молчит.
- Две правки одной заметки больше не затирают друг друга молча: второе сохранение показывает конфликт и загружает актуальную заметку.
- Jira: если переход не прошёл, поля, записанные перед ним, возвращаются.
- Строка фичи, перенесённая в другой спринт, не теряется, если этот спринт открыт в другой вкладке.
- Quick add у конца спринта не укорачивает карточку; фото и схема недоступны там, где не помещаются.
- Идеальная линия burndown не опускается в праздники организации; скор спринта совпадает с показанными цифрами.
- Перенос задачи в другой спринт не трогает собственные связи трекера.
- Удалены неиспользуемые экраны: «Занятость», квартальное планирование, редактор эпиков, вкладка «Баги» (SLA) и факты MR из GitLab. Их таблицы в БД пока сохранены.
- Образы Docker Hub `dinkimom/beer-tracker` и `dinkimom/beer-tracker-sync-worker`, теги `1.25.0` и `latest` (`linux/amd64`, `linux/arm64`).

## [1.24.0] — 2026-10-23

### English

- Manual swimlane layout: a new «Auto-arrange» toggle in the layers menu. Turn it off to place tasks and notes on any row by dragging; manual layers are saved per sprint and shared with the team.
- Notes get a WYSIWYG editor: headings, bullet lists, checkboxes and mentions are edited in place, while the note is still stored as plain markdown that the agent and checkboxes on the board keep reading.
- A note can be expanded into a focused editor and sent back to the board.
- Saving a note now plays a short «stick to the board» animation instead of a toast.
- Hovering the board is calmer: linked-task highlighting and the «+» in empty cells appear only after the cursor rests for a moment.
- No operator action needed: the new `swimlane_card_layers` table is created automatically on first use. Migration file `database/add-swimlane-card-layers.sql` is available for manual setups.
- Docker Hub images `dinkimom/beer-tracker` and `dinkimom/beer-tracker-sync-worker` tags `1.24.0` and `latest` (`linux/amd64`, `linux/arm64`).

### Русский

- Ручная раскладка свимлейна: в меню слоёв появился переключатель «Автосортировка». Выключите его — и задачи с заметками можно расставлять по строкам перетаскиванием; ручные слои сохраняются в спринте и видны всей команде.
- WYSIWYG-редактор заметок: заголовки, списки, чекбоксы и упоминания правятся прямо в тексте, а заметка по-прежнему хранится как markdown, который читают агент и чекбоксы на доске.
- Заметку можно развернуть в отдельный редактор и вернуть на доску.
- Сохранение заметки сопровождается короткой анимацией «приклеивания» вместо тоста.
- Доска спокойнее реагирует на курсор: подсветка связанных задач и «+» в пустых ячейках появляются, только когда курсор задержался.
- Действий от операторов не нужно: новая таблица `swimlane_card_layers` создаётся автоматически при первом обращении. Для ручной установки есть миграция `database/add-swimlane-card-layers.sql`.
- Образы Docker Hub `dinkimom/beer-tracker` и `dinkimom/beer-tracker-sync-worker`, теги `1.24.0` и `latest` (`linux/amd64`, `linux/arm64`).

## [1.23.1] — 2026-10-23

### English

- The agent can now edit and delete notes in its draft. The proposed version sits semi-transparent next to the original: Accept applies the edit (or removes the note), Reject drops the proposal.
- Agent proposal cards on the swimlane can be dragged and resized. This moves the proposal itself, not the task's position on the board.
- Focusing a note from the draft highlights it on the board.
- Resizing a card gives it a springy squash and stretch while you drag, with a little bounce on release.
- Agent chat: context chips (task, note) can be removed with ×. Tasks you mention in follow-up messages are now included in the agent's context for an ongoing session.
- Bullet lists (`-`, `*`, `+`) in notes render as markdown.
- No operator action needed: new `comments` and `agent_sessions` columns are added automatically on start. Migration files `database/add-comment-replacements.sql` and `database/add-agent-session-activity.sql` are available for manual setups.
- Docker Hub images `dinkimom/beer-tracker` and `dinkimom/beer-tracker-sync-worker` tags `1.23.1` and `latest` (`linux/amd64`, `linux/arm64`).

### Русский

- Агент может править и удалять заметки в драфте. Предложенная версия висит полупрозрачно рядом с оригиналом: «Принять» переносит правку (или удаляет заметку), «Отклонить» убирает предложение.
- Карточки-предложения агента на свимлейне можно перетаскивать и ресайзить — двигается само предложение, а не позиция задачи на доске.
- Фокус на заметке из драфта подсвечивает её на доске.
- При ресайзе карточка упруго сжимается и растягивается за рукой и слегка пружинит после отпускания.
- Чат с агентом: плашки контекста (задача, заметка) снимаются крестиком. Задачи, упомянутые в новых репликах, попадают в контекст агента и в уже идущей сессии.
- Маркированные списки (`-`, `*`, `+`) в заметках отображаются как markdown.
- Действий от операторов не нужно: новые колонки `comments` и `agent_sessions` добавляются автоматически при старте. Для ручной установки есть миграции `database/add-comment-replacements.sql` и `database/add-agent-session-activity.sql`.
- Образы Docker Hub `dinkimom/beer-tracker` и `dinkimom/beer-tracker-sync-worker`, теги `1.23.1` и `latest` (`linux/amd64`, `linux/arm64`).

## [1.23.0] — 2026-10-23

### English

- The MCP sprint context now includes `unplannedTasks`: tracker issues in the sprint that are not yet on the board, so the agent sees the sprint backlog and can place it. The usual `featureId`, `assigneeId` and `taskIds` filters apply.
- Jira: sprint issues are no longer lost when issue types have localized names («Баг», «Задача»); only epics are left out. This fixes sprint membership, plan-vs-actual and false `issue_not_in_sprint` warnings for the agent.
- Agent chat: new replies type out word by word; answer buttons appear when the text is done.
- You can see what an external agent (claude.ai, Cursor…) is doing: the chat shows its current step from its MCP calls instead of «Waiting for the agent». If it goes quiet for more than 3 minutes, the chat suggests nudging it.
- When the agent replies while the chat is collapsed, a «Claude replied» toast opens the chat and the ✨ dot pulses. In a background tab the toast waits until you come back.
- Accepting a draft no longer closes the agent session, so you can keep the conversation going.
- No operator action needed: new `agent_sessions` columns are added automatically on start.
- Docker Hub images `dinkimom/beer-tracker` and `dinkimom/beer-tracker-sync-worker` tags `1.23.0` and `latest` (`linux/amd64`, `linux/arm64`).

### Русский

- Контекст спринта в MCP отдаёт `unplannedTasks` — задачи спринта в трекере, которых ещё нет на доске: агент видит бэклог спринта и может его разложить. Работают обычные фильтры `featureId`, `assigneeId` и `taskIds`.
- Jira: задачи спринта больше не теряются, если типы задач названы по-русски («Баг», «Задача»); отсекаются только эпики. Это чинит принадлежность к спринту, план против факта и ложные предупреждения `issue_not_in_sprint` у агента.
- Чат с агентом: новые ответы «допечатываются» по словам, кнопки вариантов появляются после текста.
- Видно, что делает внешний агент (claude.ai, Cursor…): вместо «Ждёт агента» чат показывает его текущий шаг по вызовам MCP. Если агент затих больше чем на 3 минуты, чат подскажет напомнить ему.
- Ответ агента при свёрнутом чате: тост «Claude ответил» открывает чат, точка на ✨ пульсирует. В фоновой вкладке тост дождётся возвращения.
- После «Принять всё» сессия с агентом не закрывается — разговор можно продолжить.
- Действий от операторов не нужно: новые колонки `agent_sessions` добавляются автоматически при старте.
- Образы Docker Hub `dinkimom/beer-tracker` и `dinkimom/beer-tracker-sync-worker`, теги `1.23.0` и `latest` (`linux/amd64`, `linux/arm64`).

## [1.22.1] — 2026-10-22

### English

- Status changes respond right away: the card shows a pending state, then recolors with a highlight on success, or shakes and rolls back with an error toast on failure.
- Cards leaving the board (moved to another sprint, to the backlog or off the plan) now animate out instead of disappearing.
- Swimlane segment editor: click the card to split it, drag a break to move it or change its length; a hint explains the controls.
- Task resize handles give a small nudge as the edge snaps to the next grid cell.
- Each person on the board gets their own presence color, used for avatars and for outlining cards they are dragging.
- Copy actions in the context menu confirm with «Copied» on the button itself.
- The active sprint's tasks refresh quietly every minute, so status changes made outside the planner show up without reloading; your unsaved edits are never overwritten.
- Jira: the field catalog, board filter and sprint board are cached, and moving a task to a sprint or changing its status sends requests in parallel, so these actions are noticeably faster.
- Demo planner: status workflow and moving tasks between sprints work on fixtures.
- Docker Hub images `dinkimom/beer-tracker` and `dinkimom/beer-tracker-sync-worker` tags `1.22.1` and `latest` (`linux/amd64`, `linux/arm64`).

### Русский

- Смена статуса откликается сразу: карточка показывает «в процессе», затем перекрашивается с подсветкой или, при ошибке, встряхивается, откатывается и показывает тост.
- Карточка, уходящая с доски (в другой спринт, в бэклог или с плана), исчезает с анимацией, а не мгновенно.
- Редактор сегментов свимлейна: клик по карточке разрезает её, разрыв можно перетаскивать и менять его длину; в шапке есть подсказка.
- Рукоятки ресайза задач слегка «щёлкают» при переходе кромки на следующую ячейку сетки.
- У каждого участника доски свой цвет присутствия — на аватарах и в обводке карточки, которую он тянет.
- Копирование из контекстного меню подтверждается надписью «Готово» прямо на кнопке.
- Задачи активного спринта тихо обновляются раз в минуту — смена статуса вне планера видна без перезагрузки; несохранённые правки не затираются.
- Jira: каталог полей, фильтр доски и доска спринта кэшируются, а перенос в спринт и смена статуса шлют запросы параллельно — эти действия заметно быстрее.
- Демо-планер: workflow статусов и перенос задач между спринтами работают на фикстурах.
- Образы Docker Hub `dinkimom/beer-tracker` и `dinkimom/beer-tracker-sync-worker`, теги `1.22.1` и `latest` (`linux/amd64`, `linux/arm64`).

## [1.22.0] — 2026-10-22

### English

- Agent skills in the planner chat: type «/» to pick a ready-made scenario (balance load, place tasks, sprint goals, sprint risks) and set its options; the agent gets the instructions with the session.
- The agent can ask a question with 2–5 answer buttons; your pick is sent as the next message.
- Agent replies render as Markdown (tables, lists, checklists); task keys and links stay clickable.
- The agent sees who created each sticky note and retro card and who reacted with which emoji (✅ = marked done).
- Jira: a task's sprint is read from the site's Sprint custom field, so sprints show up for issues loaded through REST v3.
- Planner links and comments no longer load twice when a sprint opens, and switching sprints quickly no longer shows another sprint's list.
- New columns in `agent_session_messages` are added automatically on first use; no manual migration needed.
- Docker Hub images `dinkimom/beer-tracker` and `dinkimom/beer-tracker-sync-worker` tags `1.22.0` and `latest` (`linux/amd64`, `linux/arm64`).

### Русский

- Скиллы агента в чате планера: «/» открывает готовые сценарии (выровнять загрузку, расставить задачи, цели спринта, риски спринта) с параметрами; агент получает инструкцию вместе с сессией.
- Агент может задать вопрос с 2–5 кнопками-вариантами; выбор уходит следующей репликой.
- Ответы агента отображаются как Markdown (таблицы, списки, чекбоксы); ключи задач и ссылки кликабельны.
- Агент видит автора заметок и карточек ретро и кто какой emoji поставил (✅ — отмечено сделанным).
- Jira: спринт задачи берётся из Sprint custom field сайта — спринты видны и у задач, загруженных через REST v3.
- Связи и комментарии планера больше не грузятся дважды при открытии спринта, а при быстром переключении спринтов не подменяются списком другого спринта.
- Новые колонки в `agent_session_messages` добавляются автоматически при первом обращении, ручная миграция не нужна.
- Образы Docker Hub `dinkimom/beer-tracker` и `dinkimom/beer-tracker-sync-worker`, теги `1.22.0` и `latest` (`linux/amd64`, `linux/arm64`).

## [1.21.1] — 2026-10-22

### English

- Swimlane fact timeline: tester-owned tasks in QA projects (AQA, MQA and similar) now show all work phases on the QA lane instead of only the close marker, including tasks estimated in story points. QA copies of developer tasks still show only the testing phases.
- Docker Hub images `dinkimom/beer-tracker` and `dinkimom/beer-tracker-sync-worker` tags `1.21.1` and `latest` (`linux/amd64`, `linux/arm64`).

### Русский

- Таймлайн факта на свимлейне: собственные задачи тестировщика в QA-проектах (AQA, MQA и т.п.) на дорожке QA показывают все рабочие фазы, а не только маркер закрытия, в том числе задачи с оценкой в SP. QA-копии задач разработчиков по-прежнему показывают только фазы тестирования.
- Образы Docker Hub `dinkimom/beer-tracker` и `dinkimom/beer-tracker-sync-worker`, теги `1.21.1` и `latest` (`linux/amd64`, `linux/arm64`).

## [1.21.0] — 2026-10-22

### English

- Plan a task in another sprint: «Plan…» in the task menu opens the target sprint and puts the card on the first day of the lane as a draft. Drag it into place, then confirm or cancel in the move toolbar; the planner returns to the original sprint. Sticky notes can move to another sprint the same way.
- Context menus, submenus, selects and the sprint list share one glass style; the selected item shows a check mark.
- Assignee picker groups people by platform, marks suitable assignees and shows load as «N of M».
- Toasts match the glass menus, and all toast texts are translated.
- Sticky notes render inline **bold**, *italic*, ~~strike~~ and `code` on the swimlane and in retro cards.
- A «+Nd» badge marks cost that grew after work started.
- Tic-tac-toe strikes through the winning line and shows a result banner.
- Submenus and context menus stay on screen near the viewport edges.
- Docker Hub images `dinkimom/beer-tracker` and `dinkimom/beer-tracker-sync-worker` tags `1.21.0` and `latest` (`linux/amd64`, `linux/arm64`).

### Русский

- Запланировать задачу в другом спринте: «Запланировать…» в меню задачи открывает целевой спринт и ставит карточку черновиком в первый день дорожки. Перетащите её на место и подтвердите или отмените в панели переноса — планер вернётся в исходный спринт. Заметки переносятся в другой спринт так же.
- Контекстные меню, сабменю, селекты и список спринтов — в едином стеклянном стиле, выбранный пункт отмечен галочкой.
- Выбор исполнителя группирует людей по платформе, отмечает подходящих и показывает загрузку «N из M».
- Тосты оформлены как стеклянные меню, все тексты тостов переведены.
- Заметки поддерживают инлайн **жирный**, *курсив*, ~~зачёркнутый~~ и `код` на свимлейне и в карточках ретро.
- Значок «+Nд» отмечает стоимость, выросшую после старта работы.
- Крестики-нолики зачёркивают выигрышную линию и показывают плашку итога.
- Сабменю и контекстные меню не уходят за край экрана.
- Образы Docker Hub `dinkimom/beer-tracker` и `dinkimom/beer-tracker-sync-worker`, теги `1.21.0` и `latest` (`linux/amd64`, `linux/arm64`).

## [1.20.0] — 2026-10-21

### English

- Swimlane: cards compare the plan with the plan when work started. Cost added after the start is hatched, and a corner badge marks a task moved earlier or later. Hover a moved task to see its original plan while the other cards dim.
- Task cards: corner badges for planning errors, plan moves and hidden links (the «+N» link badge moved onto the card).
- Dropping a card snaps its left edge to the nearest grid line, so where you grab the card no longer shifts the drop.
- Agent: the ✨ button in the swimlane toolbar opens the session chat, or a new request about the sprint when there is no session. «New session» and «Clear chat» are in the chat header; the separate «Chat» button is gone.
- Agent plan previews can sync to the tracker: approving one adds the issue to the tracker sprint, assigns it and updates other open tabs. **Action required for an existing DB:** run `database/add-plan-patch-previews.sql` (adds `plan_patch_position_previews.sync_to_tracker`).
- Quick add searches the whole tracker, not only the board (Jira). Epic search stays within the board. Searching by an issue key prefix no longer fails when that key does not exist.
- Agent bridge log shows total tokens and cost for each run.
- Availability chips sit at the bottom of the card area, above the fact and calendar tracks.
- Docker Hub images `dinkimom/beer-tracker` and `dinkimom/beer-tracker-sync-worker` tags `1.20.0` and `latest` (`linux/amd64`, `linux/arm64`).

### Русский

- Свимлейн: карточки сравнивают план с планом на старте работы. Стоимость, добавленная после старта, заштрихована, угловой значок показывает перенос раньше или позже. При наведении на перенесённую задачу виден исходный план, остальные карточки приглушаются.
- Карточки задач: угловые значки ошибки планирования, переноса плана и скрытых связей (счётчик «+N» переехал на карточку).
- При дропе левый край карточки снапается к ближайшей линии сетки: место захвата больше не сдвигает позицию.
- Агент: кнопка ✨ в тулбаре свимлейна открывает чат сессии, а без сессии — новую просьбу про спринт. «Новая сессия» и «Очистить чат» — в шапке чата, отдельной кнопки «Чат» больше нет.
- Превью плана от агента может синхронизироваться с трекером: при подтверждении задача добавляется в спринт трекера, назначается исполнитель, другие открытые вкладки обновляются. **Нужно действие для существующей БД:** выполните `database/add-plan-patch-previews.sql` (колонка `plan_patch_position_previews.sync_to_tracker`).
- Быстрое добавление ищет задачи по всему трекеру, а не только на доске (Jira). Поиск эпика — по-прежнему в рамках доски. Поиск по префиксу ключа больше не падает, если такой задачи нет.
- Лог моста агента показывает итоговые токены и стоимость прогона.
- Чипы занятости стоят внизу зоны карточек, над дорожками факта и календаря.
- Образы Docker Hub `dinkimom/beer-tracker` и `dinkimom/beer-tracker-sync-worker`, теги `1.20.0` и `latest` (`linux/amd64`, `linux/arm64`).

## [1.19.1] — 2026-10-21

### English

- Sprint context for agents: notes carry `width` (timeline parts), `height` (swimlane rows) and `color`. `propose_plan_patch` warns `note_overlap` when one assignee's notes overlap in time and names the first free slot.
- Docker Hub images are now built in GitHub Actions on native amd64 and arm64 runners when a release tag is pushed (workflow `docker-hub.yml`, no QEMU emulation). Re-publish an existing version via Run workflow.
- Docker Hub images `dinkimom/beer-tracker` and `dinkimom/beer-tracker-sync-worker` tags `1.19.1` and `latest` (`linux/amd64`, `linux/arm64`).

### Русский

- Контекст спринта для агентов: у заметок есть `width` (части таймлайна), `height` (строки свимлейна) и `color`. `propose_plan_patch` предупреждает `note_overlap`, если заметки одного исполнителя пересекаются по времени, и называет первый свободный слот.
- Образы Docker Hub теперь собираются в GitHub Actions на нативных раннерах amd64 и arm64 при пуше тега релиза (workflow `docker-hub.yml`, без эмуляции QEMU). Перевыпустить существующую версию — через Run workflow.
- Образы Docker Hub `dinkimom/beer-tracker` и `dinkimom/beer-tracker-sync-worker`, теги `1.19.1` и `latest` (`linux/amd64`, `linux/arm64`).

## [1.19.0] — 2026-10-21

### English

- Yandex Tracker sign-in via Yandex ID OAuth: «Sign in with Yandex ID» on `/auth-setup`, `/register` and the tracker tab in settings replaces pasting a token. The code is exchanged on the server (`/api/auth/yandex/start` → `/api/auth/yandex/callback`), the client secret never reaches the browser.
- **Action required for Yandex Tracker instances:** set the new runtime env `YANDEX_OAUTH_CLIENT_SECRET` and use a Yandex ID app of type «user authorization» with Redirect URIs `{origin}/api/auth/yandex/callback` and `https://oauth.yandex.ru/verification_code`. Apps of type «API access» cannot change their Redirect URI — create a new one. See `docs/ISSUE_TRACKERS.md` → «Ветка A».
- Admin → «Tracker»: the organization token for sync is still pasted manually; the «get token» link shows it on the Yandex page.
- Docker Hub images `dinkimom/beer-tracker` and `dinkimom/beer-tracker-sync-worker` tags `1.19.0` and `latest` (`linux/amd64`, `linux/arm64`).

### Русский

- Вход в Яндекс Трекер через OAuth Яндекс ID: кнопка «Войти с Яндекс ID» на `/auth-setup`, `/register` и во вкладке трекера в настройках вместо ручной вставки токена. Код обменивается на сервере (`/api/auth/yandex/start` → `/api/auth/yandex/callback`), секрет приложения в браузер не попадает.
- **Нужно действие для инстансов с Яндекс Трекером:** задайте новую runtime env `YANDEX_OAUTH_CLIENT_SECRET` и используйте приложение Яндекс ID типа «для авторизации пользователей» с Redirect URI `{origin}/api/auth/yandex/callback` и `https://oauth.yandex.ru/verification_code`. У приложений типа «для доступа к API» Redirect URI не меняется — создайте новое. Подробности — `docs/ISSUE_TRACKERS.md` → «Ветка A».
- Админка «Трекер»: токен организации для синхронизации по-прежнему вставляется вручную, ссылка «получить токен» показывает его на странице Яндекса.
- Образы Docker Hub `dinkimom/beer-tracker` и `dinkimom/beer-tracker-sync-worker`, теги `1.19.0` и `latest` (`linux/amd64`, `linux/arm64`).

## [1.18.1] — 2026-10-21

### English

- Swimlane links: new setting «Links visible without hover» — all, important only (blockers and links drawn in the planner) or on hover only. Blockers that break the schedule always stay visible; hidden links show as a «+N» badge on the card.
- Agent sessions: while the Claude CLI bridge works, the «Waiting for agent» bubble shows the current step and elapsed time. Agent replies are signed with the MCP client (Claude, Cursor…); for an existing DB run `database/add-agent-sessions.sql`. «End session» is now «Clear chat».
- Agent bridge: CLI model is set by `AGENT_BRIDGE_MODEL` (default `sonnet`).
- Task card opens for issues outside synced sprints: the API falls back to the live tracker issue when there is no snapshot.
- Docker Hub images `dinkimom/beer-tracker` and `dinkimom/beer-tracker-sync-worker` tags `1.18.1` and `latest` (`linux/amd64`, `linux/arm64`).

### Русский

- Связи свимлейна: новая настройка «Какие связи видны без наведения» — все, только важные (блокировки и связи, нарисованные в планере) или только при наведении. Блокировки, нарушающие план, видны всегда; скрытые связи — бейдж «+N» на карточке.
- Сессии с агентом: пока мост Claude CLI работает, пузырь «Ждёт агента» показывает текущий шаг и сколько прошло времени. Ответы агента подписаны клиентом MCP (Claude, Cursor…); для существующей БД — `database/add-agent-sessions.sql`. «Завершить сессию» стала «Очистить чат».
- Мост агента: модель CLI задаётся `AGENT_BRIDGE_MODEL` (по умолчанию `sonnet`).
- Карточка задачи открывается и для задач вне синкнутых спринтов: без снапшота API берёт живую задачу из трекера.
- Образы Docker Hub `dinkimom/beer-tracker` и `dinkimom/beer-tracker-sync-worker`, теги `1.18.1` и `latest` (`linux/amd64`, `linux/arm64`).

## [1.18.0] — 2026-10-20

### English

- New **Metrics** sprint tab: board dashboard by quarter with say/do, velocity, cycle time, carry-over and bug share, charts, a per-sprint table, team and period filters and CSV export. Facts for finished sprints are frozen in `sprint_metrics`; for an existing DB run `database/add-sprint-metrics.sql`. Also on `/demo/planner`.
- Agent sessions: send the agent a request from the task card menu, the note menu or ✨ in the bottom toolbar. The chat supports `@` mentions of tasks and people, 💬 comments on draft items, «Ask to redo» and a session feed. New MCP tools `list_agent_sessions`, `get_agent_session`, `reply_agent_session`; `propose_plan_patch` accepts `sessionId`, `replies`, `draftMessage`, `intent`.
- Plan drafts are private: card and goal previews, draft notes and the pending proposal are visible only to their owner, one pending draft per user per sprint. For an existing DB run `database/add-agent-sessions.sql`.
- Optional local agent bridge (`pnpm agent-bridge`, settings in `.env.agent-bridge.local`) starts the CLI agent when a session is waiting for it; it may read and propose, never apply.
- Jira: moving an issue into a sprint also sets the simple `field = value` conditions from the board JQL filter (e.g. Team), so the issue shows up on the board.
- Softer sticky note palette in light and dark themes; note reactions are no longer covered by cards in the next row.
- Docker Hub images `dinkimom/beer-tracker` and `dinkimom/beer-tracker-sync-worker` tags `1.18.0` and `latest` (`linux/amd64`, `linux/arm64`).

### Русский

- Новая вкладка спринтов **«Метрики»**: дашборд доски по кварталам — say/do, velocity, cycle time, перенос и доля багов, графики, таблица по спринтам, фильтры команды и периода, выгрузка CSV. Факты закончившихся спринтов замораживаются в `sprint_metrics`; для существующей БД — `database/add-sprint-metrics.sql`. Есть и на `/demo/planner`.
- Сессии с агентом: просьба агенту из меню карточки задачи, меню заметки или кнопкой ✨ в нижнем тулбаре. В чате — `@`-упоминания задач и людей, 💬 к пунктам драфта, «Попросить переделать» и лента сессии. Новые MCP-тулы `list_agent_sessions`, `get_agent_session`, `reply_agent_session`; `propose_plan_patch` принимает `sessionId`, `replies`, `draftMessage`, `intent`.
- Драфты плана приватны: превью карточек и целей, черновые заметки и неподтверждённый драфт видит только владелец, один драфт на пользователя в спринте. Для существующей БД — `database/add-agent-sessions.sql`.
- Опциональный локальный мост агента (`pnpm agent-bridge`, настройки в `.env.agent-bridge.local`) запускает CLI-агента, когда сессия ждёт агента; только чтение и propose, без apply.
- Jira: при переносе задачи в спринт проставляются простые условия `поле = значение` из JQL-фильтра доски (например, Team), чтобы задача была видна на доске.
- Палитра заметок мягче в светлой и тёмной теме; реакции заметки больше не перекрываются карточками следующей строки.
- Образы Docker Hub `dinkimom/beer-tracker` и `dinkimom/beer-tracker-sync-worker`, теги `1.18.0` и `latest` (`linux/amd64`, `linux/arm64`).

## [1.17.5] — 2026-10-20

### English

- Swimlane drag and quick-add keep the card inside the sprint timeline (no drop past the last cell or into the after-sprint rail).
- Issue keys in sticky note text (e.g. `PROJ-12`) render as links.
- A ✅ quick reaction paints the sticky note green; color changes play a short pop (respects reduced motion).
- Issue links batch requests are split into chunks within the API limit, so large boards load all links.
- Docker Hub images `dinkimom/beer-tracker` and `dinkimom/beer-tracker-sync-worker` tags `1.17.5` and `latest` (`linux/amd64`, `linux/arm64`).

### Русский

- Drag и quick-add в свимлейне держат карточку внутри таймлайна спринта (без выезда за последнюю ячейку и в зону после спринта).
- Ключи задач в тексте заметки (например, `PROJ-12`) становятся ссылками.
- Быстрая реакция ✅ красит заметку в зелёный; смена цвета — с коротким подскоком (с учётом reduced motion).
- Batch-запрос связей задач режется на чанки в пределах лимита API, на больших досках подгружаются все связи.
- Образы Docker Hub `dinkimom/beer-tracker` и `dinkimom/beer-tracker-sync-worker`, теги `1.17.5` и `latest` (`linux/amd64`, `linux/arm64`).

## [1.17.4] — 2026-10-19

### English

- `YANDEX_OAUTH_CLIENT_ID` is runtime env on the app container (not a Docker build ARG); the «get token» link goes through `/api/auth/yandex/authorize` so the ClientID is not inlined into the client bundle.
- Docker Hub images `dinkimom/beer-tracker` and `dinkimom/beer-tracker-sync-worker` tags `1.17.4` and `latest` (`linux/amd64`, `linux/arm64`).

### Русский

- `YANDEX_OAUTH_CLIENT_ID` — runtime env контейнера app (не Docker build ARG); ссылка «получить токен» идёт через `/api/auth/yandex/authorize`, ClientID больше не вшивается в клиентский бандл.
- Образы Docker Hub `dinkimom/beer-tracker` и `dinkimom/beer-tracker-sync-worker`, теги `1.17.4` и `latest` (`linux/amd64`, `linux/arm64`).

## [1.17.3] — 2026-10-19

### English

- Org Settings picks a holiday calendar country; planner columns and capacity treat those weekdays as unavailable, and sprint context exposes `holidayCountry` / `holidayDays`.
- A second `propose_plan_patch` does not silently replace an unconfirmed proposal — pass `replacePending=true` (or apply/reject first). `get_sprint_context` includes `pendingProposal` when one is on the board.
- Propose returns clearer `positionChanges` and `contentChanges` (was→became) for moves, splits, notes, and goals.
- Admin team membership can pick people from the tracker roster; members keep role and platform fields.
- Short task cards can keep a slot visible when its row would otherwise hide; segment edit respects gaps between parts.
- Draft plan-patch notes store an MCP client brand mark.
- Docker Hub images `dinkimom/beer-tracker` and `dinkimom/beer-tracker-sync-worker` tags `1.17.3` and `latest` (`linux/amd64`, `linux/arm64`).

### Русский

- В настройках организации выбирается страна календаря праздников; колонки планера и capacity считают эти будни недоступными, а контекст спринта отдаёт `holidayCountry` / `holidayDays`.
- Второй `propose_plan_patch` не подменяет неподтверждённое предложение молча — нужен `replacePending=true` (или сначала apply/reject). В `get_sprint_context` появляется `pendingProposal`, если превью уже на доске.
- Propose возвращает понятнее `positionChanges` и `contentChanges` (было→стало) для сдвигов, разрезов, заметок и целей.
- В админке состав команды можно набирать из ростера трекера; у участников остаются роль и платформы.
- На коротких карточках слот можно оставить видимым, даже если ряд скрыт правилами плотности; правка сегментов учитывает зазоры между частями.
- Черновые заметки патча плана хранят марку MCP-клиента.
- Образы Docker Hub `dinkimom/beer-tracker` и `dinkimom/beer-tracker-sync-worker`, теги `1.17.3` и `latest` (`linux/amd64`, `linux/arm64`).

## [1.17.2] — 2026-10-19

### English

- A plan-patch preview draws each split segment of a task and the arrows between them. Accept writes the move; reject drops that preview.
- Propose can place an already-split task and add it to the tracker sprint with `syncToTracker`, and returns a hint when the issue is not on the sprint yet.
- Sprint context includes the board team roster with role, title, and platforms. MCP adds `whoami` and `resolve_person`.
- Docker Hub images `dinkimom/beer-tracker` and `dinkimom/beer-tracker-sync-worker` tags `1.17.2` and `latest` (`linux/amd64`, `linux/arm64`).

### Русский

- Превью патча плана рисует каждый сегмент разрезанной задачи и стрелки между ними. Принятие записывает сдвиг, отказ убирает это превью.
- Propose может поставить уже разрезанную задачу и добавить её в спринт трекера через `syncToTracker`, и возвращает подсказку, если задачи ещё нет в спринте.
- Контекст спринта включает состав команды доски с ролью, должностью и платформами. В MCP появились `whoami` и `resolve_person`.
- Образы Docker Hub `dinkimom/beer-tracker` и `dinkimom/beer-tracker-sync-worker`, теги `1.17.2` и `latest` (`linux/amd64`, `linux/arm64`).

## [1.17.1] — 2026-10-19

### English

- Planner pattern offset accepts a real DOM `offsetParent`, so the production build typechecks.
- Docker Hub images `dinkimom/beer-tracker` and `dinkimom/beer-tracker-sync-worker` tags `1.17.1` and `latest` (`linux/amd64`, `linux/arm64`).

### Русский

- Сдвиг узора планера принимает настоящий DOM `offsetParent`, и продакшен-сборка проходит проверку типов.
- Образы Docker Hub `dinkimom/beer-tracker` и `dinkimom/beer-tracker-sync-worker`, теги `1.17.1` и `latest` (`linux/amd64`, `linux/arm64`).

## [1.17.0] — 2026-10-19

### English

- An agent plan patch shows proposed task moves on the swimlane and proposed goal text in the sidebar. Accept writes the change; reject drops that preview.
- Sticky notes pick a color from swatches, sit at a slight tilt, and fade out on delete.
- Retro cards show the note author and a compact comment thread.
- Weekend columns share one hatch that stays aligned while the planner scrolls.
- Sprint start no longer uses the old checklist panel; the remaining start checks stay with the goals tab.
- MCP OAuth consent shows the connecting client's brand mark.
- README landing is in English as well, with companies named before install.
- Docker Hub images were not published for this tag; the production build failed typecheck. Images ship as `1.17.1`.

### Русский

- Патч плана от агента показывает сдвиг задач на свимлейне и новый текст целей в сайдбаре. Принятие записывает правку, отказ убирает это превью.
- Стикеры выбирают цвет свотчами, слегка наклонены и гаснут при удалении.
- Карточки ретро показывают автора заметки и компактную ленту комментариев.
- Колонки выходных делят одну штриховку, которая не съезжает при прокрутке планера.
- Старт спринта больше не открывает старую панель чеклиста; оставшиеся проверки старта живут на вкладке целей.
- Согласие MCP OAuth показывает марку клиента, который подключается.
- Посадочная README есть и на английском, компании названы до установки.
- Образы Docker Hub для этого тега не публиковались: продакшен-сборка не прошла проверку типов. Образы вышли как `1.17.1`.

## [1.16.8] — 2026-10-17

### English

- README landing opens on the planner and walks the screens (backlog, burndown, fact, retro, collaboration) before install and MCP.
- Planner copy matches the grid: sprint length follows tracker dates, 2–4 timeslots per day (default three), leave and tech sprints on the lanes, notes with links, checklists, and reactions.
- The header mark is the two-mug Lottie from the app. Planner shots are in English and include the task sidebar.
- Docker Hub images were not republished; compose stays on tag `1.16.7`.

### Русский

- Посадочная README открывается планером и идёт по экранам (бэклог, burndown, факт, ретро, совместная работа) до установки и MCP.
- Текст планера совпадает с сеткой: длина спринта из дат трекера, 2–4 таймслота в дне (по умолчанию три), отпуска и техспринты на дорожках, заметки со ссылками, чеклистами и реакциями.
- Знак в шапке — лотти с двумя кружками из приложения. Кадры планера на английском и с открытым списком задач.
- Образы Docker Hub не публиковались заново; compose остаётся на теге `1.16.7`.

## [1.16.7] — 2026-10-17

### English

- README planner screenshots are retaken in light and dark. Fact timeline and collaboration images are real board captures, not broken placeholders.
- The demo planner serves fixture changelogs and two presence viewers, so the fact bars and collaboration avatars render on `/demo/planner`.
- Open-ended fact durations follow the planner clock, so the demo “today” does not stretch to the wall clock.
- Docker Hub images `dinkimom/beer-tracker` and `dinkimom/beer-tracker-sync-worker` tags `1.16.7` and `latest` (`linux/amd64`, `linux/arm64`).

### Русский

- Скрины планера в README пересняты в светлой и тёмной теме. Таймлайн факта и совместная работа — кадры доски, а не битые плейсхолдеры.
- Демо-планер отдаёт фикстурный changelog и двух зрителей presence, поэтому полосы факта и аватары видны на `/demo/planner`.
- Незакрытые фазы факта считаются по часам планера, и демо-«сегодня» не тянется до настенных часов.
- Образы Docker Hub `dinkimom/beer-tracker` и `dinkimom/beer-tracker-sync-worker`, теги `1.16.7` и `latest` (`linux/amd64`, `linux/arm64`).

## [1.16.6] — 2026-10-17

### English

- Public fixture demo at `/demo/planner` (no tracker login): swimlanes, backlog, burndown, and retro, with a frozen planner clock.
- README is a product landing page with screenshots; install steps live in `docs/INSTALL.md`.
- Swimlane weekend and holiday columns share one hatch (sleep, coffee, home) when the day is not covered by an absence.
- Docker Hub images `dinkimom/beer-tracker` and `dinkimom/beer-tracker-sync-worker` tags `1.16.6` and `latest` (`linux/amd64`, `linux/arm64`).

### Русский

- Публичное демо на фикстурах `/demo/planner` (без логина в трекер): свимлейны, бэклог, burndown и ретро, часы планера зафиксированы.
- README — посадочная страница со скринами; установка вынесена в `docs/INSTALL.md`.
- Выходные и праздники на свимлейне рисуются одной штриховкой (сон, кофе, дом), если день не перекрыт отсутствием.
- Образы Docker Hub `dinkimom/beer-tracker` и `dinkimom/beer-tracker-sync-worker`, теги `1.16.6` и `latest` (`linux/amd64`, `linux/arm64`).

## [1.16.5] — 2026-10-17

### English

- Retro board reactions: per-user votes with counts (legacy string emojis migrate on parse); merge keeps concurrent votes; MCP view returns unique emojis.
- Swimlane in-progress fact timeline hides days with availability events (leave, on-call, sick leave, etc.), not only weekends.
- Docker Hub images `dinkimom/beer-tracker` and `dinkimom/beer-tracker-sync-worker` tags `1.16.5` and `latest` (`linux/amd64`, `linux/arm64`).

### Русский

- Реакции на доске ретро: голоса по пользователям со счётчиками (legacy-строки emoji мигрируют при parse); merge сохраняет одновременные голоса; MCP-view отдаёт уникальные emoji.
- Таймлайн факта In Progress на свимлейне скрывает дни с событиями занятости (отпуск, дежурство, больничный и т.п.), не только выходные.
- Образы Docker Hub `dinkimom/beer-tracker` и `dinkimom/beer-tracker-sync-worker`, теги `1.16.5` и `latest` (`linux/amd64`, `linux/arm64`).

## [1.16.4] — 2026-10-16

### English

- MCP `whoami`, `get_issue` (description/links/comments), and `get_issue_snapshot` (synced `issue_snapshots` dump).
- Planning `statusCategory` on positions and `search_issues` (e.g. Ready for development → not-started); prefer over raw Jira `statusType`.
- MCP retro board: `get_retro_board` / `apply_retro_board` (notes, comments, columns).
- Docker Hub images `dinkimom/beer-tracker` and `dinkimom/beer-tracker-sync-worker` tags `1.16.4` and `latest` (`linux/amd64`, `linux/arm64`).

### Русский

- MCP `whoami`, `get_issue` (описание/связи/комментарии) и `get_issue_snapshot` (снимок из выгрузки `issue_snapshots`).
- Планировочный `statusCategory` на позициях и в `search_issues` (Ready for development → not-started); предпочтительнее сырого Jira `statusType`.
- MCP-доска ретро: `get_retro_board` / `apply_retro_board` (заметки, комментарии, колонки).
- Образы Docker Hub `dinkimom/beer-tracker` и `dinkimom/beer-tracker-sync-worker`, теги `1.16.4` и `latest` (`linux/amd64`, `linux/arm64`).

## [1.16.3] — 2026-10-16

### English

- MCP positions expose tracker `status` / `statusDisplay` / `statusType` / `priority` / `createdAt` and `sprintHistory` for carry-over planning.
- New MCP tool `search_issues` searches board/backlog issues with filters and compact fields for estimation.
- Sticky notes: soft-delete + `updatedAt` / `updatedBy` / `version`; `updateNote.ifVersion`; propose preflight for missing notes/goals; `persistNotes?: false`; apply `onError: stop|continue`.
- Docker Hub images `dinkimom/beer-tracker` and `dinkimom/beer-tracker-sync-worker` tags `1.16.3` and `latest` (`linux/amd64`, `linux/arm64`).

### Русский

- MCP-позиции отдают статус трекера (`status` / `statusDisplay` / `statusType` / `priority` / `createdAt`) и `sprintHistory` для планирования переносов.
- Новый MCP-инструмент `search_issues` — поиск задач на доске/бэклоге с фильтрами и компактными полями для оценки.
- Sticky notes: soft-delete + `updatedAt` / `updatedBy` / `version`; `updateNote.ifVersion`; preflight в propose; `persistNotes?: false`; apply `onError: stop|continue`.
- Образы Docker Hub `dinkimom/beer-tracker` и `dinkimom/beer-tracker-sync-worker`, теги `1.16.3` и `latest` (`linux/amd64`, `linux/arm64`).

## [1.16.2] — 2026-10-16

### English

- MCP sprint context uses the org planner grid (`meta.partsPerDay`); capacity, legends, and plan-patch reject parts outside that grid.
- `propose_plan_patch` / `apply_plan_patch` return a calendar `schedule`; propose warns `issue_not_in_sprint`; `upsertPosition.syncToTracker` can add the issue to the tracker sprint and assign.
- `get_sprint_context` accepts `assigneeId` / `taskIds` filters; positions include `planVsActual` (plan vs actual parts, best-effort `carriedOver`).
- Docker Hub images `dinkimom/beer-tracker` and `dinkimom/beer-tracker-sync-worker` tags `1.16.2` and `latest` (`linux/amd64`, `linux/arm64`).

### Русский

- MCP sprint context берёт сетку дня из настроек орги (`meta.partsPerDay`); capacity, легенда и plan patch отклоняют слоты вне сетки.
- `propose_plan_patch` / `apply_plan_patch` отдают календарный `schedule`; propose предупреждает `issue_not_in_sprint`; `upsertPosition.syncToTracker` может добавить задачу в спринт трекера и назначить исполнителя.
- `get_sprint_context` фильтрует по `assigneeId` / `taskIds`; у позиций есть `planVsActual` (план против факта, best-effort `carriedOver`).
- Образы Docker Hub `dinkimom/beer-tracker` и `dinkimom/beer-tracker-sync-worker`, теги `1.16.2` и `latest` (`linux/amd64`, `linux/arm64`).

## [1.16.1] — 2026-10-16

### English

- MCP OAuth no longer elevates removed users to org admin: a live token without org membership is rejected (401), and deleting a user revokes their MCP tokens.
- Plan-patch tools receive the signed-in user and role; writes require planner access (`canUsePlanner`), and draft notes use that user as author.
- Docker Hub images `dinkimom/beer-tracker` and `dinkimom/beer-tracker-sync-worker` tags `1.16.1` and `latest` (`linux/amd64`, `linux/arm64`).

### Русский

- MCP OAuth больше не повышает удалённых пользователей до org admin: живой токен без членства в org отклоняется (401), при удалении пользователя его MCP-токены отзываются.
- Инструменты plan patch получают пользователя и роль; запись требует доступ к планеру (`canUsePlanner`), черновики заметок пишутся от этого пользователя.
- Образы Docker Hub `dinkimom/beer-tracker` и `dinkimom/beer-tracker-sync-worker`, теги `1.16.1` и `latest` (`linux/amd64`, `linux/arm64`).

## [1.16.0] — 2026-10-16

### English

- **Breaking:** Remote MCP (`/api/mcp`) and agent sprint-context auth use **OAuth 2.1** (PKCE, DCR, consent UI). `SPRINT_CONTEXT_MCP_SECRET` and `X-Sprint-Context-Secret` are removed — connect with URL only; Cursor/Claude complete browser login.
- Consent screen shows agent ↔ Beer Tracker branding; POST consent redirects with HTTP 303 so desktop callbacks receive GET.
- Plan-patch `applyToken` HMAC uses `AUTH_SESSION_SECRET`.
- Sprint planner presence reports idle/active attention (tab hidden or no pointer/keyboard for 90s).
- Docker Hub images `dinkimom/beer-tracker` and `dinkimom/beer-tracker-sync-worker` tags `1.16.0` and `latest` (`linux/amd64`, `linux/arm64`).

### Русский

- **Breaking:** Remote MCP (`/api/mcp`) и агентский sprint-context — **OAuth 2.1** (PKCE, DCR, consent UI). `SPRINT_CONTEXT_MCP_SECRET` и `X-Sprint-Context-Secret` убраны — в конфиге достаточно URL; логин в браузере.
- Экран согласия с брендами агента и Beer Tracker; после POST consent редирект **303**, чтобы desktop-callback получал GET.
- HMAC `applyToken` для plan patch — через `AUTH_SESSION_SECRET`.
- Presence в планере: idle/active (скрытая вкладка или нет pointer/keyboard 90 с).
- Образы Docker Hub `dinkimom/beer-tracker` и `dinkimom/beer-tracker-sync-worker`, теги `1.16.0` и `latest` (`linux/amd64`, `linux/arm64`).

## [1.15.1] — 2026-10-15

### English

- Inline full-rescan no longer sticks forever on a `running` sync_runs row after Cloud Run timeout or a mid-sync deploy: runs older than 40 minutes are marked failed so the next Scheduler call can proceed.
- Docker Hub images `dinkimom/beer-tracker` and `dinkimom/beer-tracker-sync-worker` tags `1.15.1` and `latest` (`linux/amd64`, `linux/arm64`).

### Русский

- Inline full-rescan больше не блокируется навечно записью `running` в sync_runs после таймаута Cloud Run или деплоя посреди прогона: прогоны старше 40 минут помечаются failed, и следующий вызов Scheduler снова проходит.
- Образы Docker Hub `dinkimom/beer-tracker` и `dinkimom/beer-tracker-sync-worker`, теги `1.15.1` и `latest` (`linux/amd64`, `linux/arm64`).

## [1.15.0] — 2026-10-15

### English

- Cloud Scheduler can run a full tracker rescan via `POST /api/internal/sync/full-rescan` (shared `SYNC_CRON_SECRET`) inline in the HTTP request — no Redis or sync-worker required.
- Standalone QA tasks (`hideTestPointsByIntegration`) count story points like other work; header and velocity readout prefer SP instead of TP in that mode.
- Docker Hub images `dinkimom/beer-tracker` and `dinkimom/beer-tracker-sync-worker` tags `1.15.0` and `latest` (`linux/amd64`, `linux/arm64`).

### Русский

- Google Cloud Scheduler может запустить полный rescan трекера через `POST /api/internal/sync/full-rescan` (общий `SYNC_CRON_SECRET`) прямо в HTTP-запросе — без Redis и sync-worker.
- Отдельные QA-задачи (`hideTestPointsByIntegration`) учитывают story points как обычная работа; в шапке и velocity в этом режиме приоритет у SP, а не TP.
- Образы Docker Hub `dinkimom/beer-tracker` и `dinkimom/beer-tracker-sync-worker`, теги `1.15.0` и `latest` (`linux/amd64`, `linux/arm64`).

## [1.14.2] — 2026-10-15

### English

- Swimlane drag-and-drop picks the row under the pointer by Y instead of `closestCenter`, so tasks no longer jump between full-width rows or fight the unassigned sidebar at the right edge.
- Sidebar drop targeting uses a dedicated pointer store; drop preview and position math stay in sync while dragging onto unassigned.
- Docker Hub images `dinkimom/beer-tracker` and `dinkimom/beer-tracker-sync-worker` tags `1.14.2` and `latest` (`linux/amd64`, `linux/arm64`).

### Русский

- DnD на свимлейне выбирает полосу под курсором по Y вместо `closestCenter`, поэтому задачи больше не скачут между full-width рядами и не конкурируют с сайдбаром «не назначено» у правого края.
- Цель сброса в сайдбар идёт через отдельный store указателя; превью слота и расчёт позиции остаются согласованными при перетаскивании в неназначенные.
- Образы Docker Hub `dinkimom/beer-tracker` и `dinkimom/beer-tracker-sync-worker`, теги `1.14.2` и `latest` (`linux/amd64`, `linux/arm64`).

## [1.14.1] — 2026-10-15

### English

- Docker image build includes `CHANGELOG.md` again so What’s new can be embedded at build time.
- Docker Hub images `dinkimom/beer-tracker` and `dinkimom/beer-tracker-sync-worker` tags `1.14.1` and `latest` (`linux/amd64`, `linux/arm64`).

### Русский

- В Docker-сборку снова попадает `CHANGELOG.md`, чтобы «Что нового» встраивалось на этапе build.
- Образы Docker Hub `dinkimom/beer-tracker` и `dinkimom/beer-tracker-sync-worker`, теги `1.14.1` и `latest` (`linux/amd64`, `linux/arm64`).

## [1.14.0] — 2026-10-15

### English

- Settings opens What’s new from the version label: recent releases from `CHANGELOG.md`, without the Docker Hub publish lines.
- The swimlane cards tool lets you pick which card types appear when placing sticky notes and widgets.
- The participants feature column remembers its width; a new default applies when nothing is stored yet.
- Admin tracker catalog and metadata responses share a fresher cache so integration setup reloads fields without stale boards.
- Docker Hub images `dinkimom/beer-tracker` and `dinkimom/beer-tracker-sync-worker` tags `1.14.0` and `latest` (`linux/amd64`, `linux/arm64`).

### Русский

- В настройках по подписи версии открывается «Что нового»: последние релизы из `CHANGELOG.md`, без строк про публикацию образов Docker Hub.
- В инструменте карточек свимлейна можно выбрать, какие типы карточек показывать при размещении стикеров и виджетов.
- Ширина колонки фич у участников запоминается; если значения ещё нет, применяется новый default.
- Ответы каталога и метаданных трекера в админке делят более свежий кэш, чтобы настройка интеграции подтягивала поля без устаревших досок.
- Образы Docker Hub `dinkimom/beer-tracker` и `dinkimom/beer-tracker-sync-worker`, теги `1.14.0` и `latest` (`linux/amd64`, `linux/arm64`).

## [1.13.1] — 2026-10-14

### English

- Opening a sprint board no longer asks Jira for issue links one task at a time. Links are taken from the sprint search that already loaded the board, and a cold batch is a single `key in (...)` search.
- Sprint issue search, sprint info, score, and assignee velocity share an in-memory cache on the instance, so a second open does not repeat the same Jira calls.
- Docker Hub images `dinkimom/beer-tracker` and `dinkimom/beer-tracker-sync-worker` tags `1.13.1` and `latest` (`linux/amd64`, `linux/arm64`).

### Русский

- Открытие доски спринта больше не ходит в Jira за связями по одной задаче. Связи берутся из поиска спринта, которым уже загружена доска, а холодный batch — один поиск `key in (...)`.
- Поиск задач спринта, сведения о спринте, score и velocity делят кэш в памяти инстанса, поэтому повторное открытие не повторяет те же запросы в Jira.
- Образы Docker Hub `dinkimom/beer-tracker` и `dinkimom/beer-tracker-sync-worker`, теги `1.13.1` и `latest` (`linux/amd64`, `linux/arm64`).

## [1.13.0] — 2026-10-14

### English

- Swimlane cards include a tic-tac-toe widget, placed from the cards tool. A finished game bursts confetti. Existing databases add the `widget` comment kind with `database/add-comment-widget-kind.sql`.
- Hovering a link arrow shows the relationship: blocks, relates, and the tracker’s own phrase for custom Jira or Yandex Tracker links.
- The overdue baseline chip sits on the card side opposite the incoming link arrow.
- Docker Hub images `dinkimom/beer-tracker` and `dinkimom/beer-tracker-sync-worker` tags `1.13.0` and `latest` (`linux/amd64`, `linux/arm64`).

### Русский

- На свимлейне можно поставить карточку крестиков-ноликов из инструмента карточек. Законченная партия сыплет конфетти. Для уже существующей БД тип комментария `widget` добавляется скриптом `database/add-comment-widget-kind.sql`.
- При наведении на стрелку связи показывается её тип: блокирует, связана, а для своих фраз Jira и Яндекс Трекера — текст трекера.
- Чип просроченного бейзлайна встаёт на сторону карточки, противоположную входящей стрелке.
- Образы Docker Hub `dinkimom/beer-tracker` и `dinkimom/beer-tracker-sync-worker`, теги `1.13.0` и `latest` (`linux/amd64`, `linux/arm64`).

## [1.12.0] — 2026-10-13

### English

- Task card fields sit in slots: drag them into place, hide them, and choose how each one is drawn. Narrow cards can drop the header, the title lead, or the footer by width.
- Tracker fields can be added to the card by name, with short labels for their values.
- When a plan runs past the last sprint cell, the timeline grows and the overflow is marked as an overtime graveyard.
- Docker Hub images `dinkimom/beer-tracker` and `dinkimom/beer-tracker-sync-worker` tags `1.12.0` and `latest` (`linux/amd64`, `linux/arm64`).

### Русский

- Поля карточки задачи лежат в слотах: их можно перетаскивать, скрывать и выбирать способ отрисовки. На узких карточках шапка, начало заголовка и подвал прячутся по ширине.
- Поля трекера добавляются на карточку по имени, с короткими подписями значений.
- Если план вылезает за последнюю ячейку спринта, шкала растягивается, а хвост помечается как кладбище переработок.
- Образы Docker Hub `dinkimom/beer-tracker` и `dinkimom/beer-tracker-sync-worker`, теги `1.12.0` и `latest` (`linux/amd64`, `linux/arm64`).

## [1.11.1] — 2026-10-12

### English

- The planner browser tab keeps the sprint name and team label; a short sprint number is no longer the whole title. Next.js no longer overwrites it with the static «Sprints» title after navigation.
- The backlog tab shows the backlog label.
- Docker Hub images `dinkimom/beer-tracker` and `dinkimom/beer-tracker-sync-worker` tags `1.11.1` and `latest` (`linux/amd64`, `linux/arm64`).

### Русский

- Вкладка браузера в планере держит имя спринта и подпись команды; короткий номер спринта больше не остаётся единственным текстом. Next.js больше не затирает его статическим «Спринты» после перехода.
- На вкладке бэклога показывается подпись бэклога.
- Образы Docker Hub `dinkimom/beer-tracker` и `dinkimom/beer-tracker-sync-worker`, теги `1.11.1` и `latest` (`linux/amd64`, `linux/arm64`).

## [1.11.0] — 2026-10-11

### English

- Task cards show a due-date chip; a past date is marked overdue until the task is completed.
- Dropping a task onto a kanban column that maps to several statuses opens a choice of the available transitions.
- Swimlane arrows are drawn only when both ends are placed on the board, and they redraw after a card moves to another lane.
- The overdue baseline chip shifts down when a link arrow crosses the card center.
- Docker Hub images `dinkimom/beer-tracker` and `dinkimom/beer-tracker-sync-worker` tags `1.11.0` and `latest` (`linux/amd64`, `linux/arm64`).

### Русский

- На карточке задачи показывается срок; прошедшая дата помечается как просроченная, пока задача не закрыта.
- Если колонка канбана соответствует нескольким статусам, при дропе открывается выбор доступного перехода.
- Стрелки свимлейна рисуются только когда оба конца стоят на доске и перерисовываются после переноса карточки в другую дорожку.
- Чип просроченного бейзлайна сдвигается вниз, если стрелка связи проходит через центр карточки.
- Образы Docker Hub `dinkimom/beer-tracker` и `dinkimom/beer-tracker-sync-worker`, теги `1.11.0` и `latest` (`linux/amd64`, `linux/arm64`).

## [1.10.0] — 2026-10-11

### English

- Tracker provider and API URL are chosen per organization on registration and in admin «Tracker», and stored in the database instead of instance-wide `ISSUE_TRACKER_PROVIDER` and `TRACKER_API_URL`.
- The organization tracker token is stored encrypted in the database; there is no `TRACKER_OAUTH_TOKEN` environment fallback.
- The tracker type can be changed until the first sync, then it is locked.
- Existing databases can copy the previous env provider and API URL with `database/add-organization-issue-tracker-settings.sql`.
- Docker Hub images `dinkimom/beer-tracker` and `dinkimom/beer-tracker-sync-worker` tags `1.10.0` and `latest` (`linux/amd64`, `linux/arm64`).

### Русский

- Тип трекера и URL API выбираются на организацию при регистрации и в админке «Трекер» и хранятся в БД вместо общих `ISSUE_TRACKER_PROVIDER` и `TRACKER_API_URL`.
- Токен организации хранится в БД в зашифрованном виде; переменной окружения `TRACKER_OAUTH_TOKEN` больше нет.
- Тип трекера можно менять до первой синхронизации, после неё он фиксируется.
- Для уже существующей БД прежние значения из env переносятся скриптом `database/add-organization-issue-tracker-settings.sql`.
- Образы Docker Hub `dinkimom/beer-tracker` и `dinkimom/beer-tracker-sync-worker`, теги `1.10.0` и `latest` (`linux/amd64`, `linux/arm64`).

## [1.9.0] — 2026-10-11

### English

- Swimlane drag-and-drop shows a drop preview of where the task will land; cell hover lives in a per-frame store so untouched rows do not re-render.
- Availability events (vacation, sick leave, duty, tech sprint) are created and edited in a popover on the lane instead of a modal.
- Availability cards and hatched cells get an emoji pattern per absence type that scales with row height.
- Sprint score mugs are shown in the sprint planner controls bar.
- Overdue baseline strips and task card layout polish.
- App version label shows the semver only (git SHA removed).
- Docker Hub images `dinkimom/beer-tracker` and `dinkimom/beer-tracker-sync-worker` tags `1.9.0` and `latest` (`linux/amd64`, `linux/arm64`).

### Русский

- При перетаскивании в свимлейне показывается превью места дропа; ячейка под курсором хранится в сторе с обновлением раз в кадр, незатронутые строки не перерисовываются.
- События отсутствия (отпуск, больничный, дежурство, техспринт) заводятся и правятся в поповере на дорожке вместо модалки.
- Карточки отсутствия и заштрихованные ячейки получили эмодзи-узор по типу отсутствия, масштабируемый по высоте строки.
- Кружки скора спринта отображаются на панели управления планера.
- Полировка полос просроченного baseline и раскладки карточек задач.
- Метка версии приложения показывает только semver (git SHA убран).
- Образы Docker Hub `dinkimom/beer-tracker` и `dinkimom/beer-tracker-sync-worker`, теги `1.9.0` и `latest` (`linux/amd64`, `linux/arm64`).

## [1.8.0] — 2026-10-11

### English

- Task info sidebar shows assignee, priority, story/test points, and type as meta fields.
- Runtime S3 object-storage detection (`isS3Configured`) exposed to the client for upload UI.
- Hide the tracker token settings tab for Jira Cloud; users reconnect via «Continue with Atlassian».
- Planner onboarding is tour-only (tip layer removed); shared planner clock replaces now-line helpers.
- Swimlane placement toolbar, quick-add menu, and settings modal polish.
- Docker Hub images `dinkimom/beer-tracker` and `dinkimom/beer-tracker-sync-worker` tags `1.8.0` and `latest` (`linux/amd64`, `linux/arm64`).

### Русский

- В сайдбаре задачи — метаполя: исполнитель, приоритет, story/test points и тип.
- Определение S3 object storage в runtime (`isS3Configured`) доступно клиенту для UI загрузок.
- Вкладка токена трекера в настройках скрыта для Jira Cloud; переподключение через «Продолжить с Atlassian».
- Онбординг планера только как тур (слой tip убран); общий planner clock вместо хелперов now-line.
- Полировка тулбара размещения свимлейнов, quick-add меню и модалки настроек.
- Образы Docker Hub `dinkimom/beer-tracker` и `dinkimom/beer-tracker-sync-worker`, теги `1.8.0` и `latest` (`linux/amd64`, `linux/arm64`).

## [1.7.2] — 2026-10-11

### English

- Fix planner task links overlapping pinned swimlane rows while scrolling: clip-layer arrows only for links that touch the pinned assignee; denser glass so the global arrow layer does not show through.
- Docker Hub images `dinkimom/beer-tracker` and `dinkimom/beer-tracker-sync-worker` tags `1.7.2` and `latest` (`linux/amd64`, `linux/arm64`).

### Русский

- Исправление связей в планере поверх закреплённых строк при скролле: в clip-слое только связи, касающиеся задач этой строки; плотнее стекло, чтобы общий слой стрелок не просвечивал.
- Образы Docker Hub `dinkimom/beer-tracker` и `dinkimom/beer-tracker-sync-worker`, теги `1.7.2` и `latest` (`linux/amd64`, `linux/arm64`).

## [1.7.1] — 2026-10-11

### English

- Fix Atlassian OAuth credentials: read `ATLASSIAN_OAUTH_CLIENT_ID` / `SECRET` at runtime so Docker Hub images are not stuck with empty build-time values.
- Clarify Jira Cloud docs and copy: user «Continue with Atlassian»; org admin still uses email + API token.
- Docker Hub images `dinkimom/beer-tracker` and `dinkimom/beer-tracker-sync-worker` tags `1.7.1` and `latest` (`linux/amd64`, `linux/arm64`).

### Русский

- Исправление учёток Atlassian OAuth: `ATLASSIAN_OAUTH_CLIENT_ID` / `SECRET` читаются в runtime, чтобы образы Docker Hub не залипали с пустыми значениями со сборки.
- Уточнены docs и копирайт Jira Cloud: пользователь — «Продолжить с Atlassian»; орг — email + API-токен.
- Образы Docker Hub `dinkimom/beer-tracker` и `dinkimom/beer-tracker-sync-worker`, теги `1.7.1` и `latest` (`linux/amd64`, `linux/arm64`).

## [1.7.0] — 2026-10-11

### English

- Atlassian OAuth for Jira Cloud: «Continue with Atlassian» on auth-setup and register; token refresh; org still uses email + API token for sync.
- Registration and session flows accept OAuth-backed Jira Cloud identity; token paste remains for on-prem / PAT and org admin.
- Retro board horizontal scroll via mouse wheel; planner and admin UI polish around tracker connection.
- Docker Hub images `dinkimom/beer-tracker` and `dinkimom/beer-tracker-sync-worker` tags `1.7.0` and `latest` (`linux/amd64`, `linux/arm64`).

### Русский

- Atlassian OAuth для Jira Cloud: «Продолжить с Atlassian» на auth-setup и register; обновление токена; орг по-прежнему email + API-токен для sync.
- Регистрация и сессии принимают OAuth-идентичность Jira Cloud; вставка токена остаётся для on-prem / PAT и админки организации.
- Горизонтальный скролл доски ретро колесом мыши; полировка UI планера и админки вокруг подключения трекера.
- Образы Docker Hub `dinkimom/beer-tracker` и `dinkimom/beer-tracker-sync-worker`, теги `1.7.0` и `latest` (`linux/amd64`, `linux/arm64`).

## [1.6.0] — 2026-10-08

### English

- Planner sync with Tracker: clear schedule dates when a task leaves the plan; issue-link overlay and batch fetch for sprint links.
- Kanban chrome polish; DB migrations respect `BEER_TRACKER_SCHEMA` via `scripts/db/psql-with-schema.sh`.
- Docker Hub images `dinkimom/beer-tracker` and `dinkimom/beer-tracker-sync-worker` tags `1.6.0` and `latest` (`linux/amd64`, `linux/arm64`).

### Русский

- Синхронизация планера с Tracker: очистка дат расписания при снятии задачи с плана; оверлей связей и batch-загрузка ссылок спринта.
- Полировка chrome канбана; миграции БД учитывают `BEER_TRACKER_SCHEMA` через `scripts/db/psql-with-schema.sh`.
- Образы Docker Hub `dinkimom/beer-tracker` и `dinkimom/beer-tracker-sync-worker`, теги `1.6.0` и `latest` (`linux/amd64`, `linux/arm64`).

## [1.5.0] — 2026-10-08

### English

- Issue links in the task sidebar (list, add, remove) with Tracker provider support.
- Kanban and backlog UI chrome polish; board columns cached on server and client (they change rarely).
- Docker Hub images `dinkimom/beer-tracker` and `dinkimom/beer-tracker-sync-worker` tags `1.5.0` and `latest` (`linux/amd64`, `linux/arm64`).

### Русский

- Связи задач в сайдбаре задачи (список, добавление, удаление) с поддержкой провайдера Tracker.
- Полировка chrome канбана и бэклога; колонки доски кэшируются на сервере и клиенте (меняются редко).
- Образы Docker Hub `dinkimom/beer-tracker` и `dinkimom/beer-tracker-sync-worker`, теги `1.5.0` и `latest` (`linux/amd64`, `linux/arm64`).

## [1.4.2] — 2026-10-08

### English

- Planner and task card UI polish: resize handles, overdue baseline strips, timeline scale, and status mapping.
- Docker Hub images `dinkimom/beer-tracker` and `dinkimom/beer-tracker-sync-worker` tags `1.4.2` and `latest` (`linux/amd64`, `linux/arm64`).

### Русский

- Полировка UI планера и карточки задачи: ресайз-ручки, полоски overdue baseline, шкала таймлайна, маппинг статусов.
- Образы Docker Hub `dinkimom/beer-tracker` и `dinkimom/beer-tracker-sync-worker`, теги `1.4.2` и `latest` (`linux/amd64`, `linux/arm64`).

## [1.4.0] — 2026-10-06

### English

**Install**
- Images on Docker Hub: [`dinkimom/beer-tracker`](https://hub.docker.com/r/dinkimom/beer-tracker) and [`dinkimom/beer-tracker-sync-worker`](https://hub.docker.com/r/dinkimom/beer-tracker-sync-worker). Tags `1.4.0` and `latest` each include `linux/amd64` and `linux/arm64`.
- `docker compose -f docker-compose.yml -f docker-compose.hub.yml up -d` runs those images with Postgres and Redis from the existing compose file. `latest` tracks the newest publish; pin `1.4.0` for this release.

**Planner**
- Planner, sidebar, and shared controls use the glass / island layout.
- A swimlane header shows average velocity from recent sprints (completed story points and test points).
- Plan edits can stay a draft, then be saved or discarded. The plan from when work started remains as an anchor on the lane.
- The current timeslot is marked on the day header.
- Moving to blocked, when the workflow asks for a transition screen, opens that dialog.

**Retro and admin**
- Sprint retrospective board.
- Staff registry updates. Legacy admin tabs are removed. Tracker integration, including the Jira platform field, lives in the integration section.
- Admin pages require an authorized session.

**Fixes**
- A new sprint goal and a card color update arrive over the live stream.
- Nested menus stay open while the pointer moves into the submenu.

### Русский

**Установка**
- Образы на Docker Hub: [`dinkimom/beer-tracker`](https://hub.docker.com/r/dinkimom/beer-tracker) и [`dinkimom/beer-tracker-sync-worker`](https://hub.docker.com/r/dinkimom/beer-tracker-sync-worker). Теги `1.4.0` и `latest` содержат `linux/amd64` и `linux/arm64`.
- `docker compose -f docker-compose.yml -f docker-compose.hub.yml up -d` поднимает эти образы вместе с Postgres и Redis из текущего compose-файла. `latest` — последняя публикация; `1.4.0` фиксирует этот релиз.

**Планер**
- Планер, сайдбар и общие контролы переведены на стеклянный и островной вид.
- В шапке свимлейна видно средний велосити по недавним спринтам (закрытые story points и test points).
- Правки плана можно держать черновиком, затем сохранить или отменить. План на момент старта работы остаётся якорем на дорожке.
- Текущий таймслот отмечен в шапке дней.
- Переход в blocked, если workflow просит экран перехода, открывает этот диалог.

**Ретро и админка**
- Доска ретроспективы спринта.
- Доработан реестр сотрудников. Легаси-вкладки админки убраны. Интеграция с трекером, включая поле платформы в Jira, живёт в разделе интеграции.
- Страницы админки открываются только с авторизованной сессией.

**Исправления**
- Новая цель спринта и смена цвета карточки приходят по живому потоку.
- Вложенные меню не закрываются, пока указатель переходит в подменю.

## [1.3.0] — 2026-09-25

### English

**Planner onboarding**
- The first visit to the planner (by people, by features, or compact) opens a short welcome. The tour walks through rows, sprint days, the task card, resize, drag, moving a card between people, links, and the context menu. A sample card (“Onboarding”) sits on a demo row for the steps that need it. The row and the card exist only during the tour and are not saved to the sprint.
- In “By features”, a row is a parent and the assignee stays on the card. The same tour follows that layout.
- After the tour, a one-time tip appears the first time you use the task tool, links, the features view, or layers.
- The toolbar control “How the planner works” starts the tour again. Skip closes it. Progress stays in the browser.

**Synchronization**
- Admin → Synchronization (`/admin/sync`): team queues stay in the export. Search adds extra queues and projects, and those are exported too. The raw debug block is gone.
- Jira Cloud issue search uses `/search/jql` (Cloud removed `POST /rest/api/3/search`). The import count comes from approximate-count, and pages follow `nextPageToken`. Jira Data Center still uses `/search`.
- Jira Cloud comments stored as ADF are turned into markdown, so the fact timeline and comment text stay readable.
- A status change whose workflow marks fields required, but has no transition screen, shows those empty fields in the planner. They are written on the issue before the transition. Fields that already have a value are left as they are.

**Planner**
- Durations on the fact timeline use the UI language (`d` / `h` / `m` in English, `д` / `ч` / `м` in Russian).
- The company setup page has a language switch.

### Русский

**Онбординг планера**
- Первый заход в планер (по людям, по фичам или компактный) открывает короткое приветствие. Тур показывает строки, дни спринта, карточку задачи, ресайз, перетаскивание, перенос между людьми, связи и контекстное меню. Для шагов, которым нужна карточка, на демо-строку кладётся пример «Онбординг». Строка и карточка живут только во время тура и в спринт не сохраняются.
- В режиме «По фичам» строка — родитель, исполнитель остаётся на карточке. Тур идёт по этой раскладке.
- После тура одноразовая подсказка появляется при первом использовании инструмента задачи, связей, вида по фичам или слоёв.
- Кнопка «Как устроен планер» в тулбаре запускает тур снова. «Пропустить» закрывает его. Прогресс хранится в браузере.

**Синхронизация**
- Админка → Синхронизация (`/admin/sync`): очереди команд по-прежнему входят в выгрузку. Поиском можно добавить ещё очереди и проекты — они тоже выгружаются. Сырой отладочный блок убран.
- Поиск задач Jira Cloud идёт через `/search/jql` (Cloud снял `POST /rest/api/3/search`). Число задач берётся из approximate-count, страницы идут по `nextPageToken`. Jira Data Center по-прежнему ходит в `/search`.
- Комментарии Jira Cloud в формате ADF переводятся в markdown, чтобы факт и текст комментария оставались читаемыми.
- Смена статуса, у которой в workflow есть обязательные поля, но нет экрана перехода, показывает в планере пустые из этих полей. Они записываются в задачу до перехода. Уже заполненные поля не трогаются.

**Планер**
- Длительность на таймлайне факта берёт подписи из языка интерфейса (`d` / `h` / `m` по-английски, `д` / `ч` / `м` по-русски).
- На странице настройки компании есть переключатель языка.

## [1.2.0] — 2026-09-24

### English

**Planner grid**
- Each organization chooses how the working day (09:00–18:00) is split: 2, 3, or 4 equal timeslots. The default stays 3, with the previous story-point ladder (1 SP is one timeslot).
- Admin → Planner (`/admin/planner`): one SP can mean one timeslot, one working day, or a custom table. In the custom table, card length in timeslots maps to story points, and the next step does not have to be a multiple of the previous one. A preview shows story points, timeslots, and days.
- Changing the slot count rescales planned cards, phase segments, and stickers by the fraction of the day. Whole days stay whole days. Estimates in Tracker and Jira are not rewritten. Save asks for confirmation and shows how many items will move.
- A card sized on the previous scale keeps its estimate while you resize it, until its length matches the new scale.
- Saving a new slot count widens the day-part checks in the database. The same statements are in `database/widen-planner-part-checks.sql` for an existing database.

### Русский

**Сетка планера**
- Организация сама задаёт, как делится рабочий день (09:00–18:00): на 2, 3 или 4 равных таймслота. По умолчанию по-прежнему 3 и прежняя лестница оценок (1 SP — один таймслот).
- Админка → Планер (`/admin/planner`): один SP может быть одним таймслотом, одним рабочим днём или своей таблицей. В своей таблице длина карточки в таймслотах задаёт сторипоинты, и следующий шаг не обязан быть кратным предыдущему. Превью показывает SP, таймслоты и сутки.
- Смена числа слотов пересчитывает запланированные карточки, отрезки фаз и стикеры по доле дня. Целые сутки остаются целыми сутками. Оценки в Tracker и Jira не переписываются. Перед сохранением видно, сколько позиций сдвинется, и нужно подтверждение.
- Карточка, длина которой снята со старой шкалы, при ресайзе сохраняет оценку, пока длина не совпадёт с новой шкалой.
- Сохранение новой сетки само расширяет проверки части дня в БД. Те же операторы — в `database/widen-planner-part-checks.sql` для уже существующей базы.

## [1.1.0] — 2026-09-22

### English

**MCP and agent planning**
- Remote MCP at `/api/mcp` (Streamable HTTP) plus a stdio helper in `apps/mcp-sprint-context`.
- Agents can search sprints, load the planning graph (`get_sprint_context` / `get_feature_context`), inspect capacity, and resolve people by name or email.
- Write path is explicit: `propose_plan_patch` (dry-run + HMAC token) then `apply_plan_patch` with confirm. No silent writes; Tracker/Jira tickets are not mutated.
- `createNote` in a propose lands on the board immediately as a **draft** (translucent sticker, “Agent” badge, 30 min TTL). Approve or reject in the UI; apply confirms remaining drafts.

**Planner**
- Mode toolbar shortcuts: `Ctrl` / `⌘` + `1`…`7` (cursor, link, task, note, photo, diagram, time off). Escape still returns to the cursor.
- Hovering a mode or undo/redo control shows the shortcut in a custom tooltip (delayed so it does not flicker during fast clicks). The tooltip slides in and out.
- Undo / redo of the plan still uses `Ctrl` / `⌘+Z` and `Ctrl+Shift+Z` / `⇧⌘Z`, including note layout and feature-lane parents.
- Per-sticker and bulk approve/reject for agent draft notes; pending-approval chrome on the card.

**Platform**
- Pushing tag `vX.Y.Z` creates a GitHub Release when `package.json` matches the tag.
- CI runs on `main` / `master`.
- Tracker client id is configured via environment variables.
- Docs for sprint-context MCP and public distribution.

Setup: [docs/SPRINT_CONTEXT.md](./docs/SPRINT_CONTEXT.md), `.cursor/mcp.json.example`, `SPRINT_CONTEXT_MCP_SECRET` in `env.example`.

### Русский

**MCP и агентское планирование**
- Удалённый MCP на `/api/mcp` (Streamable HTTP) и stdio-клиент в `apps/mcp-sprint-context`.
- Агент ищет спринты, читает planning graph (`get_sprint_context` / `get_feature_context`), смотрит capacity и резолвит людей по имени или email.
- Запись только явно: `propose_plan_patch` (dry-run + HMAC-токен), затем `apply_plan_patch` с confirm. Тихих записей нет; тикеты Tracker/Jira не меняются.
- `createNote` при propose сразу кладёт на доску **драфт** (полупрозрачный стикер, бейдж «Агент», TTL 30 мин). В UI можно принять или отклонить; apply подтверждает оставшиеся драфты.

**Планер**
- Шорткаты тулбара режимов: `Ctrl` / `⌘` + `1`…`7` (курсор, связь, задача, заметка, фото, схема, отсутствие). Escape по-прежнему возвращает курсор.
- Наведение на режим или назад/вперёд показывает сочетание в кастомном тултипе (с задержкой, без мелькания при быстрых кликах). Появление и исчезновение анимированы.
- Отмена / повтор плана — `Ctrl` / `⌘+Z` и `Ctrl+Shift+Z` / `⇧⌘Z`, включая раскладку заметок и parent в режиме «По фичам».
- Принятие и отклонение агентских драфт-заметок по одной и пачкой; индикация «ожидает апрув» на карточке.

**Платформа**
- Push тега `vX.Y.Z` создаёт GitHub Release, если версия в `package.json` совпадает с тегом.
- CI на `main` / `master`.
- Client id трекера задаётся переменными окружения.
- Документация по sprint-context MCP и публичной поставке.

Настройка: [docs/SPRINT_CONTEXT.md](./docs/SPRINT_CONTEXT.md), `.cursor/mcp.json.example`, `SPRINT_CONTEXT_MCP_SECRET` в `env.example`.

## [1.0.0] — 2026-09-21

### English

Initial public snapshot: Apache-2.0 self-hosted Beer Tracker (sprint planner on Yandex Tracker or Jira).

### Русский

Первый публичный снимок: self-hosted Beer Tracker (планер спринтов поверх Яндекс Трекера или Jira), лицензия Apache-2.0.
