# Каталог тест-кейсов

Источник правды для регресса: что пользователь может сделать в продукте и что должно получиться. По этому каталогу пишутся автотесты в [`e2e/`](../e2e/) и проводится ручная проверка на боевом контуре. Как запускать и как работать с каталогом — [AGENT_TESTING_GUIDE.md](./AGENT_TESTING_GUIDE.md).

Формат проверяет `pnpm check:e2e-cases` (входит в `pnpm test`), поэтому держите его строго:

```markdown
### TC-NNN: Короткое название
- Контур: демо | боевой
- Код: путь/к/папке/, путь/к/файлу.tsx
- Шаги: что сделать.
- Ожидаемо: что должно получиться.
- Автотест: e2e/functional/файл.spec.ts | нет — причина
```

- **Контур.** `демо` — проходит целиком на `/demo/planner` (фикстуры, без логина). `боевой` — пишет в трекер или PostgreSQL, нужен логин.
- **Код.** Папки (со `/` на конце) или файлы, которые реализуют поведение. Сопоставление идёт по префиксу пути. По этому полю `pnpm e2e:affected` находит кейсы, которые задевает текущий diff. Путей должно быть столько, чтобы правка поведения попадала в кейс, но не вся папка `features/`.
- **Автотест.** Спека, в которой есть тест с названием, начинающимся с `TC-NNN`. Один тест может закрывать несколько кейсов: `TC-040/041: …`. Если демо-кейс не автоматизирован, причина обязательна.
- Номера не переиспользуются: у удалённого кейса номер не занимать.

---

## 1. Выбор доски

### TC-001: Страница выбора доски
- Контур: боевой
- Код: app/select-board/
- Шаги: открыть приложение без сохранённой доски или перейти на `/select-board`.
- Ожидаемо: карточка «Выберите команду» на той же оболочке, что вход (логотип слева вверху, язык справа): команды организации списком по алфавиту, у каждой — доска трекера и её ID, текущая команда выделена; длинный список прокручивается внутри карточки. Нет доступных команд — пояснение и «Обновить список».
- Автотест: нет — боевой контур

### TC-002: Выбор доски
- Контур: боевой
- Код: app/select-board/
- Шаги: кликнуть на доску, дождаться загрузки.
- Ожидаемо: переход на `/planner/:boardId/sprint/:sprintId`, открыта «Доска»; выбран спринт `in_progress`, иначе первый в списке; в шапке название доски. Пока грузятся спринты, в строке команды индикатор, остальные строки недоступны; не загрузились — «Не удалось загрузить спринты» над списком, выбор можно повторить.
- Автотест: нет — боевой контур

### TC-003: Смена доски
- Контур: демо
- Код: components/PageHeaderBoardSelector.tsx
- Шаги: в шапке открыть селектор доски, выбрать другую.
- Ожидаемо: загружаются спринты новой доски, выбранный спринт обновляется.
- Автотест: нет — очередь автоматизации

## 2. Спринты и вкладки

### TC-010: Переключение вкладок
- Контур: демо
- Код: components/PageHeaderMainPageTabs.tsx, components/PageHeaderBoardToolbar.tsx, app/demo/
- Шаги: по очереди открыть «Бэклог», «Роадмап», «Диаграмма сгорания», «Ретро», «Метрики», «Доска»; открыть «Метрики» и перезагрузить страницу.
- Ожидаемо: открывается экран вкладки, вкладка отмечена текущей (`aria-current="page"`); вкладка пишется в адрес (`?tab=`, доска — без параметра, остальные параметры адреса сохраняются); по ссылке с `?tab=` и после перезагрузки открывается та же вкладка.
- Автотест: e2e/functional/tabs.spec.ts

### TC-011: Выбор спринта
- Контур: демо
- Код: features/sprint/components/SprintPlanner/components/
- Шаги: на «Доске» в селекторе спринта выбрать другой спринт.
- Ожидаемо: загружаются задачи спринта, перестраиваются свимлейны и сайдбар.
- Автотест: нет — очередь автоматизации

### TC-012: Режимы доски
- Контур: демо
- Код: features/sprint/components/SprintPlanner/kanban/, features/sprint/components/SprintPlanner/feature-lanes/, features/swimlane/
- Шаги: в переключателе режима выбрать «Канбан», затем «По фичам».
- Ожидаемо: по исполнителям — строки людей; канбан — колонки статусов и нет кнопок отмены/повтора плана; по фичам — строки фич.
- Автотест: e2e/functional/boardModes.spec.ts

### TC-176: По фичам — название фичи и исполнитель карточки
- Контур: демо
- Код: features/swimlane/components/FeatureLaneRowTitle.tsx, features/swimlane/components/SwimlaneDeveloperSummary.tsx, features/task/components/TaskCard/slots/, features/task/components/TaskCard/components/TaskCardBody.tsx
- Шаги: открыть демо на стресс-данных (`?fixture=stress`), выбрать режим «По фичам».
- Ожидаемо: длинное название фичи в шапке строки идёт на всю ширину колонки вместе с ключом и видно целиком; исполнитель стоит в подвале карточки слева, рядом со статусом и оценкой, и виден у карточки, правый край которой ушёл за экран; у задачи без исполнителя в трекере там же написано «Нет исполнителя».
- Автотест: e2e/functional/featureLaneReadability.spec.ts

### TC-177: По фичам — нагрузка людей
- Контур: демо
- Код: features/sprint/components/SprintPlanner/feature-lanes/FeatureLanePeopleLoad.tsx, features/sprint/model/sprintPeopleLoad.ts, features/swimlane/utils/personLoadReadout.ts, features/swimlane/hooks/useAssigneeVelocity.tsx
- Шаги: выбрать режим «По фичам»; нажать на человека в полосе «Занято из велосити» под панелью контролов; нажать на него ещё раз; вернуться в режим «По исполнителям».
- Ожидаемо: в полосе — все люди доски, у каждого занятые очки из его велосити (разработчик — SP, тестировщик — TP), перегруз отмечен красным и разницей «+N»; по клику карточки остальных людей гаснут, повторный клик возвращает их; в других режимах полосы нет и карточки не погашены.
- Автотест: e2e/functional/featureLanePeopleLoad.spec.ts

### TC-178: По фичам — срок по роадмэпу и строки, которых ждёт план
- Контур: демо
- Код: lib/quarterlyPlans/quarterlyPlanSprintFeatures.ts, features/swimlane/components/FeatureLanePlanTerm.tsx, features/swimlane/hooks/useFeatureLaneRoadmap.ts, features/sprint/components/SprintPlanner/feature-lanes/FeatureLanePlanSuggestions.tsx, features/sprint/components/SprintPlanner/feature-lanes/FeatureLaneAddRow.tsx
- Шаги: выбрать режим «По фичам»; посмотреть шапку строки фичи, привязанной к строке роадмэпа; в строке «Добавить фичу» нажать на предложенную строку роадмэпа.
- Ожидаемо: в шапке строки — «По плану до ДД.ММ» по последней полосе строки роадмэпа (срок в этом спринте или уже прошёл — это сказано рядом); рядом с «Добавить фичу» — эпики роадмэпа команды, чьи полосы задевают спринт, а на доске их нет; клик ставит строку фичи (непривязанную — черновой), и предложение пропадает.
- Автотест: e2e/functional/featureLaneRoadmap.spec.ts

### TC-179: По фичам — отметка срока на сетке
- Контур: демо
- Код: features/swimlane/components/FeatureLanePlanDeadlineMark.tsx, features/swimlane/hooks/useFeatureLaneRoadmap.ts, features/swimlane/components/Swimlane.tsx
- Шаги: открыть демо на стресс-данных (`?fixture=stress`), выбрать режим «По фичам», найти строку фичи «Receipts & invoices».
- Ожидаемо: в шапке строки — «По плану до 23.10 · в этом спринте»; на сетке этой строки, на конце дня 23.10, — черта с подписью «План: 23.10»; у строки, срок которой позже спринта, черты нет; в режиме «По исполнителям» черт нет.
- Автотест: e2e/functional/featureLaneDeadlineMark.spec.ts

### TC-013: Канбан — статус без колонки доски
- Контур: демо
- Код: features/sprint/components/SprintPlanner/kanban/kanbanGroupTasksHelpers.ts, features/sprint/components/SprintPlanner/kanban/KanbanView.tsx
- Шаги: открыть «Канбан»; найти задачу в статусе, для которого у доски нет колонки («Need info»); перетащить в эту колонку другую задачу.
- Ожидаемо: у статуса своя колонка с его названием после колонок доски, а не «Без статуса»; «Без статуса» — только для задач без статуса; перенос в колонку меняет статус задачи.
- Автотест: e2e/functional/kanban.spec.ts

### TC-014: Поиск по доске при смене режима
- Контур: демо
- Код: features/task/utils/taskMatchesNameFilter.ts, features/sprint/components/SprintPlanner/kanban/, features/task/components/TaskBar/taskBarHelpers.ts, features/sprint/components/SprintPlanner/components/SprintPlannerControlsBar.tsx, features/swimlane/components/TaskLayerOverdueBaselineStrips.tsx
- Шаги: на свимлейне ввести поиск, который ни с чем не совпадает; затем поиск по названию, переключиться на «Канбан».
- Ожидаемо: без совпадений рядом с полем — «Ничего не найдено»; в обоих режимах карточки, не подходящие под поиск, приглушены, но не пропадают, вместе с линией просрочки и чипом «Отстаёт»; счётчики колонок канбана — по всем задачам. Правило совпадения одно: название, ключ или имя исполнителя.
- Автотест: e2e/functional/kanban.spec.ts

## 3. Планирование на свимлейне

### TC-020: Отображение свимлейна
- Контур: демо
- Код: features/swimlane/
- Шаги: открыть «Доску» в режиме «По исполнителям».
- Ожидаемо: строка на каждого исполнителя, 10 рабочих дней по 3 ячейки; выходные заштрихованы; хвост просрочки занимает свой ряд, другие карточки на него не ложатся. Выбора раскладки в меню «Слои» нет.
- Автотест: нет — покрыт визуальным снимком `board`, функциональная проверка в очереди

### TC-021: Перетаскивание задачи из сайдбара
- Контур: демо
- Код: features/sprint/components/SprintPlanner/sprintPlannerDndHelpers.ts, features/sidebar/, features/task/components/DraggableTask/
- Шаги: на вкладке сайдбара «Задачи» перетащить задачу в ячейку исполнителя.
- Ожидаемо: карточка появляется в выбранной ячейке, задача уходит из списка незапланированных, счётчик вкладки «Задачи» уменьшается.
- Автотест: e2e/functional/swimlaneDnd.spec.ts

### TC-022: Перемещение между исполнителями и днями
- Контур: демо
- Код: features/sprint/components/SprintPlanner/sprintPlannerDndHelpers.ts, features/sprint/components/SprintPlanner/SprintPlannerDndShell.tsx, features/sprint/components/SprintPlanner/SprintPlannerDragOverlayPreview.tsx, features/task/components/TaskBar/
- Шаги: перетащить карточку в строку другого исполнителя, затем на другой день.
- Ожидаемо: при захвате превью приподнимается (наклон и тень), после отпускания карточка плавно «приземляется» из точки отпускания в свою ячейку; при `prefers-reduced-motion` — без анимации. Карточка перемещается, позиция обновляется.
- Автотест: e2e/functional/swimlaneDnd.spec.ts

### TC-023: Изменение длительности
- Контур: демо
- Код: features/task/components/TaskBar/
- Шаги: потянуть за край карточки.
- Ожидаемо: правый край меняет длительность, левый — начало и длительность; карточка у конца спринта за его границу не растягивается.
- Автотест: e2e/functional/swimlaneDnd.spec.ts

### TC-024: Возврат в сайдбар
- Контур: демо
- Код: features/sprint/components/SprintPlanner/sprintPlannerDndHelpers.ts, features/context-menu/
- Шаги: в контекстном меню карточки выбрать «Удалить из плана»; другую карточку перетащить со свимлейна на сайдбар.
- Ожидаемо: карточка исчезает со свимлейна, задача снова в списке незапланированных, счётчик вкладки «Задачи» растёт.
- Автотест: e2e/functional/swimlaneDnd.spec.ts

### TC-190: Призрак задачи, взятой в работу мимо доски
- Контур: демо
- Код: features/task/components/TaskBar/TaskBarTakenInWorkOffer.tsx, features/task/components/TaskBar/useTaskBarBoard.ts, features/sprint/model/SprintBoard.ts, features/sprint/model/sprintPlan.ts, features/sprint/components/SprintPlanner/hooks/useSprintPlannerSwimlaneData.ts
- Шаги: открыть свимлейн спринта, где задача уже в работе, но в плане её нет (в демо — DEMO-113, John Carmack, взята в четверг 15.10); нажать «Добавить в план» в капсуле под карточкой; нажать «Отменить».
- Ожидаемо: задача стоит полупрозрачной карточкой в строке исполнителя с того дня, когда её взяли в работу (в демо — четверг 15.10, а не «сегодня» 16.10; взята до спринта — с его первого дня); появляется сразу на этом месте, когда загрузилась история статусов, — не встаёт сначала на «сегодня» и не мелькает в сайдбаре, под ней капсула «В работе, не в плане» с кнопкой «Добавить в план»; в списке незапланированных сайдбара её нет, в нагрузке человека она учтена. Задачи не в работе и задачи без исполнителя на доске призраком не показываются. «Добавить в план» делает карточку обычной на том же месте, капсула пропадает. «Отменить» возвращает призрак.
- Автотест: e2e/functional/swimlaneDnd.spec.ts

### TC-025: Отмена и повтор
- Контур: демо
- Код: features/sprint/components/SprintPlanner/components/, features/sprint/components/SprintPlanner/utils/reconcileTasksAfterPlanHistoryStep.ts, features/sprint/components/SprintPlanner/utils/reconcileTasksAfterPlanHistoryStepHelpers.ts
- Шаги: переместить карточку, нажать «Отменить», затем «Повторить».
- Ожидаемо: позиция откатывается и возвращается; оценки перенесённой и остальных карточек не меняются (оценку меняет только отмена смены длительности).
- Автотест: e2e/functional/swimlaneDnd.spec.ts

### TC-182: Масштаб доски колесом и кнопками
- Контур: демо
- Код: features/sprint/components/SprintPlanner/components/PlannerBoardZoom.tsx, lib/layers/application/mobx/stores/plannerZoomView.ts, lib/planner/plannerZoomAnchor.ts, features/sprint/components/DaysHeader.tsx, features/sprint/components/SprintPlanner/utils/swimlanesSectionHelpers.ts, features/swimlane/utils/task-arrows/taskArrowsLayerStyle.ts
- Шаги: на свимлейне навести курсор на доску и прокрутить колесо с зажатым Ctrl (⌘ на Mac) вниз; то же щипком тачпада в Chrome и в Safari; перенести карточку в другую ячейку; нажать на процент в плашке масштаба; навести курсор на «−» и «+» в плашке и нажать их по нескольку раз; нажать Ctrl/⌘ + `−`, Ctrl/⌘ + `=`, Ctrl/⌘ + `0` — на доске и в поле поиска.
- Ожидаемо: на свимлейне плашка масштаба «− 100% +» в правом нижнем углу доски видна сразу, ещё до любого масштаба; подсказка у «−» и «+» называет клавишу и жест (⌘− / ⌘= и ⌘ + колесо на Mac, Ctrl на остальных), у процента в увеличенном масштабе — ⌘0. Колесом доска плавно уменьшается целиком, без шагов; шапка дней остаётся над своими колонками, стрелки связей — у своих карточек и уменьшаются вместе с ними (толщина, наконечники, подписи, кнопки удаления); в плашке процент меньше 100%; пока крутят колесо, доска растягивается без рывков, колонка участников и закреплённые строки остаются у края, а когда колесо отпустили, ничего не сдвигается; перенос кладёт карточку в ячейку под курсором; клик по проценту возвращает 100% (при 100% процент не нажимается). «−» и «+» меняют масштаб ступенями (50, 67, 75, 90, 100, 110, 125, 150%) вокруг центра видимой доски, на краю диапазона кнопка неактивна. Ctrl/⌘ + `−` и `=` делают то же, что «−» и «+», Ctrl/⌘ + `0` возвращает 100% — в любой раскладке, а браузер страницу при этом не масштабирует; в полях ввода и в редакторе схемы клавиши работают как обычно. Щипок в Safari масштабирует доску так же, а не растягивает всю страницу браузерным масштабом. На канбане масштаба нет.
- Автотест: e2e/functional/swimlaneZoom.spec.ts

### TC-183: Масштаб и место на доске после перезагрузки
- Контур: демо
- Код: features/sprint/hooks/useInitialBoardScroll.ts, features/sprint/hooks/useScrollToCurrentDayHelpers.ts, lib/planner/plannerBoardScrollMemory.ts, features/sprint/components/SprintPlanner/components/PlannerBoardZoom.tsx
- Шаги: на свимлейне уменьшить масштаб (Ctrl/⌘ + колесо), прокрутить доску вправо и вниз, перезагрузить страницу.
- Ожидаемо: доска открывается в том же масштабе (плашка с тем же процентом) и на том же месте, даже если данные трекера грузятся долго; если пока доска грузилась, пользователь начал её листать — остаётся там, куда он долистал. Место запоминается для каждого спринта отдельно. В спринте, где ещё не были, — прокрутка к сегодняшнему дню, как раньше.
- Автотест: e2e/functional/swimlaneZoom.spec.ts

### TC-184: Размеры элементов в другом масштабе
- Контур: демо
- Код: features/task/hooks/useStickyNoteVerticalResize.ts, features/swimlane/hooks/useSwimlaneRowBorderResize.ts, features/sprint/components/SprintPlanner/hooks/useParticipantsColumnWidthResize.ts, features/sprint/components/SprintPlanner/components/ParticipantsColumnResizeHandle.tsx, features/sprint/components/SprintPlanner/hooks/useParticipantsColumnResizeGeometry.ts
- Шаги: уменьшить масштаб доски (Ctrl/⌘ + колесо); потянуть нижнюю ручку заметки, нижнюю границу строки участника и правую границу колонки участников.
- Ожидаемо: заметка, строка и колонка меняют размер вслед за курсором, как в 100%; ручка колонки стоит на границе колонки при любом масштабе. Автотест проверяет заметку.
- Автотест: e2e/functional/swimlaneZoom.spec.ts

### TC-196: Ряд при переносе карточки в другом масштабе
- Контур: демо
- Код: lib/swimlane/swimlaneLayerGeometry.ts, lib/layers/application/swimlaneDrag/swimlaneDragPositionCalculation.ts
- Шаги: в меню «Слои» выключить «Автосортировка»; уменьшить масштаб доски до 50% и перетащить карточку во второй ряд строки с двумя рядами; повторить на 150%.
- Ожидаемо: и превью, и карточка после отпускания встают в тот ряд, над которым её держат, как в 100%.
- Автотест: e2e/functional/swimlaneZoom.spec.ts

### TC-187: Масштаб большой доски без тормозов
- Контур: демо
- Код: features/sprint/components/SprintPlanner/components/PlannerBoardZoom.tsx, lib/planner/observeLayoutSize.ts, features/task/components/TaskCard/components/taskCardTitleFitQueue.ts, features/task/components/TaskCard/components/useTaskCardTitleEditorEffects.ts, components/OverflowTooltip.tsx, lib/demo/demoFixtureLoad.ts
- Шаги: открыть `/demo/planner?fixture=load` (30 человек, ~250 карточек, ~200 связей) в Chrome и в Safari; уменьшить доску Ctrl/⌘ + колесом до 50% и вернуть.
- Ожидаемо: пока крутят колесо, доска тянется плавно (в Chrome — каждый кадр, в Safari — без заметных рывков); когда колесо отпустили, доска за долю секунды встаёт в новый масштаб и отвечает на клики и прокрутку. Замер — `pnpm e2e:perf` (Chromium и WebKit, пороги в спеке).
- Автотест: e2e/perf/zoomPerf.spec.ts

### TC-188: Стрелки скрыты, пока меняется размер
- Контур: демо
- Код: features/swimlane/SwimlaneArrowRedrawContext.tsx, features/task/components/TaskBar/useTaskBarLifecycle.ts, features/swimlane/components/task-arrows/TaskArrowLayer.tsx, app/globals.css
- Шаги: на свимлейне со связями покрутить Ctrl/⌘ + колесо — быстро и медленно, с остановками; щипнуть тачпадом; нажать «−» и «+» в плашке масштаба несколько раз подряд; потянуть за край карточку со связью (или ручку высоты заметки со связью) и отпустить.
- Ожидаемо: с первого шага масштаба и всё время, пока тянут карточку, стрелок связей нет — они не висят на старых местах и не пересчитываются; при масштабе они не мигают и между остановками медленного жеста или нажатиями кнопок — появляются один раз, когда масштаб постоял ~0,4 с; после ресайза — сразу. Появляются уже у своих карточек, с новой толщиной и концами.
- Автотест: e2e/functional/swimlaneZoom.spec.ts

### TC-185: Подсказка фазы факта закрепляется кликом
- Контур: демо
- Код: components/TextTooltip.tsx, features/swimlane/components/in-progress-fact/
- Шаги: на свимлейне включить слой «Таймлайн факта» в меню «Слои»; навести курсор на полоску фазы, кликнуть по ней, увести курсор; кликнуть по полоске ещё раз; снова закрепить и кликнуть мимо; снова закрепить и нажать Esc.
- Ожидаемо: наведение показывает подсказку фазы; клик закрепляет её на месте без мигания — она не пропадает, когда курсор уходит, внутри можно прокрутить комментарии и выделить текст. Повторный клик по полоске, клик мимо и Esc закрывают подсказку.
- Автотест: e2e/functional/swimlaneFactPin.spec.ts

### TC-026: Сохранение позиций
- Контур: боевой
- Код: lib/layers/application/mobx/stores/, hooks/useTaskPositionsApi.ts
- Шаги: переместить карточку, перезагрузить страницу.
- Ожидаемо: карточка на новом месте (позиции хранятся в PostgreSQL).
- Автотест: нет — боевой контур

### TC-027: Фото-карточка — отмена обрезки
- Контур: демо
- Код: features/task/components/TaskBar/components/quickAddMenu/usePlannerImageDraftFile.ts, features/task/components/TaskBar/components/quickAddMenu/PlannerImageCropperDialog.tsx, features/task/components/TaskCard/components/TaskCardSwimlaneImageDraftEditor.tsx
- Шаги: в панели инструментов выбрать «Карточки», кликнуть по свободной ячейке, выбрать картинку; в окне обрезки нажать «Отмена» (или Escape).
- Ожидаемо: окно закрывается, картинка остаётся в черновике без обрезки, её можно обрезать позже кнопкой на фото.
- Автотест: e2e/functional/swimlanePhoto.spec.ts

### TC-146: Вставка из буфера в ячейку под курсором
- Контур: демо
- Код: features/swimlane/hooks/useSwimlaneHoverCellPaste.ts, lib/planner/plannerCellPaste.ts, features/sprint/components/SprintPlanner/hooks/pasteQuickAddNoteDraft.ts, features/sprint/components/SprintPlanner/hooks/createQuickAddDraftInSwimlaneCell.ts
- Шаги: не выбирая инструмент (курсор), навести указатель на ячейку свимлейна и нажать Ctrl+V: с текстом в буфере; после «Копировать» на заметке; с картинкой в буфере. Повторить с фокусом в поле ввода.
- Ожидаемо: в ячейке под указателем появляется заметка с текстом из буфера (цвет — текущий цвет стикера), копия заметки с её цветом и размером или черновик фото. У конца спринта карточка сдвигается влево, чтобы поместиться. При фокусе в поле ввода, открытом черновике, перетаскивании и выключенном слое («Заметки» / «Фото») на доску ничего не ставится.
- Автотест: e2e/functional/swimlanePaste.spec.ts

### TC-147: Видео-карточка по ссылке
- Контур: демо
- Код: lib/planner/plannerVideoLink.ts, features/task/components/TaskCard/components/TaskCardSwimlaneImageContent.tsx, features/task/components/TaskCard/components/TaskCardSwimlaneVideoWell.tsx, features/task/components/TaskCard/components/PlannerVideoPlayer.tsx, features/task/components/TaskCard/components/SwimlaneImageLightbox.tsx, features/task/components/TaskCard/components/SwimlaneVideoLightboxBody.tsx, features/task/components/TaskBar/useTaskBarPhotoCardInteractions.ts, features/sprint/components/SprintPlanner/components/SwimlanePhotoLightboxHost.tsx, features/comments/utils/swimlaneCommentTaskBridge.ts
- Шаги: скопировать ссылку на видео (YouTube, Rutube, VK Видео, Vimeo, Loom или прямую ссылку на mp4/webm), навести указатель на ячейку и нажать Ctrl+V; кликнуть по карточке.
- Ожидаемо: в ячейке — фотокарточка шириной в день с кнопкой воспроизведения; у YouTube и Rutube — кадр видео, у остальных — тёмный экран. Клик запускает видео прямо в карточке (играет одна карточка на доске); в углу плеера — «Развернуть» (плеер поверх доски с подписью, автором и ссылкой «Открыть оригинал», Escape закрывает) и «Закрыть видео». Карточку можно двигать, растягивать и удалять как фото; после перезагрузки она на месте.
- Автотест: e2e/functional/swimlanePaste.spec.ts

### TC-148: Ссылка на видео в черновике фото
- Контур: демо
- Код: features/task/components/TaskBar/components/quickAddMenu/usePlannerImageDraftFile.ts, features/task/components/TaskCard/components/TaskCardSwimlaneImageDraftEditor.tsx, features/sprint/components/SprintPlanner/hooks/useSprintPlannerQuickAddImageActions.ts
- Шаги: выбрать «Карточки», кликнуть по свободной ячейке, ввести подпись и нажать Ctrl+V со ссылкой на видео в буфере.
- Ожидаемо: черновик фото сразу становится видео-карточкой с введённой подписью, файл выбирать не нужно.
- Автотест: e2e/functional/swimlanePaste.spec.ts

### TC-028: Бросок мимо доски
- Контур: демо
- Код: features/sprint/components/SprintPlanner/sprintPlannerCollisionDetection.ts
- Шаги: взять карточку со свимлейна и отпустить над шапкой страницы, выше доски.
- Ожидаемо: карточка остаётся на прежнем месте и у прежнего исполнителя, в историю правок ничего не пишется.
- Автотест: e2e/functional/swimlaneDnd.spec.ts

### TC-029: Пустой черновик заметки не пропадает сам
- Контур: демо
- Код: features/task/hooks/pendingTaskStatus.ts, features/task/hooks/useSprintTasksBackgroundRefresh.ts, features/task/hooks/useTasks.ts, features/task/hooks/useTaskMutations.ts, lib/layers/application/mobx/stores/taskPositionsStoreLoadHelpers.ts
- Шаги: выбрать «Заметка», кликнуть по свободной ячейке, ничего не вводить; подождать дольше минуты (фоновое обновление задач), дождаться правки коллеги (realtime) или нажать «Обновить задачи» в панели доски.
- Ожидаемо: черновик остаётся на месте, пока его не сохранят, не удалят или не нажмут Escape.
- Автотест: e2e/functional/swimlaneNotes.spec.ts

### TC-104: Заметка из быстрого добавления сохраняется
- Контур: демо
- Код: features/sprint/components/SprintPlanner/hooks/useSprintPlannerQuickAddDraft.ts, features/sprint/components/SprintPlanner/hooks/useSprintPlannerQuickAddIssueActions.ts, features/sprint/components/SprintPlanner/hooks/useSprintPlannerViewModelInteractions.ts, features/sprint/components/SprintPlanner/SprintPlannerView.tsx, features/sprint/components/SprintPlanner/utils/swimlanesSectionSwimlanePropsHelpers.ts, features/swimlane/components/TaskLayerPlanSegmentItem.tsx, features/task/components/TaskBar/components/quickAddMenu/types.ts
- Шаги: выбрать «Заметка», кликнуть по свободной ячейке, ввести текст в черновик и нажать «Подтвердить» на панели черновика.
- Ожидаемо: на месте черновика появляется сохранённая заметка с введённым текстом, черновик исчезает.
- Автотест: e2e/functional/swimlaneNotes.spec.ts

### TC-133: Встроенный трекер — ключи задач без ссылок
- Контур: демо
- Код: lib/issueTrackerProvider/issueTrackerUi.ts, features/task/components/TaskCard/slots/TaskCardSlotItem.tsx, features/task/components/TaskCard/components/TaskCardSidebarContent.tsx, features/task/components/TaskInfoSidebar/TaskInfoSidebarHeader.tsx, features/context-menu/components/ContextMenu/components/ContextMenuCopyQuickActions.tsx, features/swimlane/components/FeatureLaneRowTitle.tsx, features/sprint/components/SprintPlanner/kanban/KanbanLaneHeaderTitle.tsx, features/sidebar/components/tabs/InvalidTab.tsx, app/demo/planner/DemoPlannerClient.tsx
- Шаги: открыть `/demo/planner?tracker=otorva` (экраны как при встроенном трекере), посмотреть ключ на карточке, открыть меню карточки; затем то же в обычном демо.
- Ожидаемо: при встроенном трекере ключ задачи — текст, а не ссылка «открыть в трекере» (у трекера нет веб-интерфейса), в меню карточки есть «скопировать ключ», но нет «скопировать ссылку»; очередь и родитель в панели задачи — текстом. В обычном демо (Яндекс Трекер) ключ — ссылка, «скопировать ссылку» есть.
- Автотест: e2e/functional/builtInTracker.spec.ts

### TC-134: Встроенный трекер — онбординг и вход по email и паролю
- Контур: боевой
- Код: app/register/RegisterForm.tsx, app/register/RegisterFormFields.tsx, app/register/RegisterTrackerCredentials.tsx, app/auth-setup/page.tsx, app/auth-setup/AuthSetupCardInner.tsx, app/auth-setup/AuthSetupOtorvaSection.tsx, components/AuthBackground.tsx, components/AuthCard.tsx, components/AuthPageLoadingFallback.tsx, components/OtorvaCredentialsFields.tsx, components/IssueTrackerConnectionFields.tsx, hooks/useBuiltInTrackerEnabled.ts, app/api/onprem/setup-state/route.ts, app/api/auth/otorva/session/route.ts, lib/auth/otorvaCredentials.ts, lib/api/auth.ts
- Шаги: на пустой установке с `OTORVA_ENABLED=1` открыть `/register`, выбрать «Встроенный трекер», указать организацию, имя, email и пароль; в новом браузере войти на `/auth-setup` по тем же email и паролю, сначала с неверным паролем.
- Ожидаемо: при регистрации поля адреса API и токена нет — только имя, email и пароль; создаётся организация, её администратор и первый администратор встроенного трекера, открывается админка; неверный пароль — «Неверный email или пароль» на языке интерфейса (в английском — «Wrong email or password»), без входа; верный — выбор команды. Без `OTORVA_ENABLED=1` варианта «Встроенный трекер» в списке нет, а вход в него отклоняется («Встроенный трекер выключен на этом сервере»; проверяет unit-тест lib/auth/otorvaCredentials.test.ts).
- Автотест: e2e/stand/onboarding.spec.ts

### TC-144: Вход через Яндекс ID или Atlassian — подключение и повтор
- Контур: боевой
- Код: app/auth-setup/AuthSetupOAuthSection.tsx, app/auth-setup/AuthSetupTokenPasteSection.tsx, app/register/RegisterFormClosedView.tsx, components/TrackerOAuthConnectButton.tsx, components/TrackerOAuthConnectedNote.tsx
- Шаги: на установке с Яндекс Трекером или Jira Cloud открыть `/auth-setup`, нажать кнопку входа и вернуться с OAuth; повторить под аккаунтом без доступа к организации. На первичной настройке (`/register`) подключить тот же аккаунт.
- Ожидаемо: экран — на холсте приложения, логотип в левом верхнем углу, язык — в правом; в карточке заголовок, пояснение и одна кнопка входа. После возврата с OAuth на месте кнопки строка «…подключён — выполняем вход…» с индикатором, затем открывается планер. Если вход не удался — ошибка под кнопкой, кнопка снова активна и по ней можно подключиться заново. На первичной настройке подключённый аккаунт — строка с галочкой (у Jira Cloud — с адресом сайта), кнопка создания организации становится активной.
- Автотест: нет — боевой контур

### TC-145: Согласие на подключение MCP-клиента
- Контур: боевой
- Код: app/mcp/oauth/consent/, components/McpOAuthClientMark.tsx
- Шаги: из MCP-клиента (Claude, Cursor) начать подключение к Beer Tracker; на экране согласия нажать «Отклонить», повторить и нажать «Разрешить». Открыть `/mcp/oauth/consent` без параметров.
- Ожидаемо: знаки клиента и Beer Tracker со стрелкой между ними, название клиента в тексте, что именно получает клиент — отдельным блоком; «Отклонить» и «Разрешить» в один ряд, обе возвращают в клиент (отказ — без доступа). Длинное название клиента под знаком обрезается, в тексте — целиком. Без параметров — «Некорректный запрос авторизации» без кнопок.
- Автотест: нет — боевой контур

### TC-131: Упоминания в заметке
- Контур: демо
- Код: features/comments/hooks/useStickyNoteRichEditorMentions.ts, features/task/components/TaskBar/components/quickAddMenu/CommentMentionSelector.tsx, features/comments/components/StickyNoteRichEditor.tsx
- Шаги: в черновике заметки набрать «@»; нажать Escape; развернуть заметку в режим фокуса, набрать «@», выбрать человека мышью; вернуть заметку на доску, кликнуть по упоминанию и набрать текст.
- Ожидаемо: список людей один, имена видны целиком даже у узкой заметки; Escape закрывает список, черновик и текст остаются; выбранный человек вставляется упоминанием, список закрывается; после клика по упоминанию набор появляется сразу за ним.
- Автотест: e2e/functional/swimlaneNotes.spec.ts

### TC-132: Меню быстрого добавления — новая задача и задача из трекера
- Контур: демо
- Код: features/task/components/TaskBar/components/quickAddMenu/SwimlaneQuickAddMenu.tsx, features/task/components/TaskBar/components/quickAddMenu/QuickAddMenuNewPanel.tsx, features/task/components/TaskBar/components/quickAddMenu/QuickAddMenuExistingPanel.tsx, features/task/components/TaskBar/components/quickAddMenu/useQuickAddMenuNavigation.ts, features/task/components/TaskBar/components/quickAddMenu/types.ts, features/swimlane/components/taskLayerPlanSegmentQuickAddMenu.ts, components/CustomSelect.tsx, components/CustomSelectMenu.tsx, components/CustomSelectOptionsList.tsx
- Шаги: выбрать инструмент «Задача», кликнуть по свободной ячейке; в меню выбрать «Новая задача», открыть список очередей, набрать в поиске несуществующую очередь, очистить поиск и выбрать очередь; ввести название; нажать «Назад», выбрать «Из трекера», набрать запрос; закрыть меню.
- Ожидаемо: список очередей открывается с фокусом в поле поиска, поиск без совпадений прячет опции, выбор опции закрывает список; меню предлагает новую задачу и задачу из трекера; в форме новой задачи есть тип, очередь доски и родитель, «Создать» неактивна до ввода названия; введённое название сразу видно на карточке-черновике; «Назад» возвращает к выбору и очищает черновик; в виде «Из трекера» — поле поиска с запросом; «Закрыть» убирает черновик с доски. Создание задачи в трекере на демо не проверяется — трекера там нет.
- Автотест: e2e/functional/swimlaneQuickAdd.spec.ts

### TC-141: Задачи без оценки в итогах
- Контур: демо
- Код: features/sprint/components/UnestimatedTasksCount.tsx, features/swimlane/components/DeveloperHeaderPoints.tsx, features/swimlane/components/SwimlaneDeveloperHeader.tsx, features/sprint/components/SprintPlanner/kanban/KanbanColumnHeader.tsx, features/burndown/components/BurndownChartMetricsPanel.tsx, features/sidebar/components/tabs/SprintScoreBlock.tsx
- Шаги: открыть демо на стресс-данных (`?fixture=stress`), где у части задач нет оценки; посмотреть колонку «Команда», вкладку сайдбара «Метрики», канбан и диаграмму сгорания.
- Ожидаемо: у человека, все задачи которого без оценки, в шапке строки — «Без оценки: N», а не «?sp»; у остальных рядом с «сделано/всего» — тот же счётчик, если неоценённые есть; скор, колонки канбана и плитки диаграммы сгорания показывают, сколько задач не оценено.
- Автотест: e2e/functional/unestimatedTasks.spec.ts

### TC-180: Занято из велосити в шапке строки человека
- Контур: демо
- Код: features/swimlane/components/DeveloperHeaderPoints.tsx, features/swimlane/components/SwimlaneDeveloperSummary.tsx, features/swimlane/components/PersonLoadBar.tsx, features/swimlane/components/PersonLoadOverBadge.tsx, features/swimlane/utils/personLoadReadout.ts
- Шаги: открыть доску в режиме «По исполнителям»; посмотреть шапки строк людей; выбрать режим «По фичам».
- Ожидаемо: в строке велосити, сразу после числа, — короткая шкала, заполненная на долю занятых очков от велосити человека (разработчик — SP, тестировщик — TP); занято больше велосити — шкала красная и за ней разница «+N»; в пределах велосити — зелёная, разницы нет; в шапках строк фич шкалы нет.
- Автотест: e2e/functional/swimlaneLoadInHeader.spec.ts

### TC-153: Пивскор — прогноз и разбор по компонентам
- Контур: демо
- Код: features/sidebar/components/tabs/SprintScoreBlock.tsx, features/sidebar/components/tabs/SprintScoreInfoButton.tsx, features/sprint/components/SprintScoreComponentRow.tsx, features/sprint/components/SprintScoreMarkInline.tsx, features/sprint/components/SprintPlanner/components/SprintPlannerScoreMark.tsx, features/sprint/hooks/useSprintBeerScore.ts, lib/sprintMetrics/beerScore.ts
- Шаги: на «Доске» нажать кружки скора в панели спринта; в сайдбаре на вкладке «Метрики» посмотреть блок «Скор»; на вкладке «Спринт» отметить цель и вернуться в «Метрики».
- Ожидаемо: у идущего спринта кружки помечены «≈» и подписаны как прогноз; в блоке — очки из 100, пометка прогноза и шесть компонентов с очками из максимума и пояснением; после отметки цели строка «Цели» показывает на одну цель больше, очки растут.
- Автотест: e2e/functional/sprintScore.spec.ts

### TC-154: Ачивки спринта
- Контур: демо
- Код: features/sprint/components/SprintAchievements.tsx, features/sprint/components/sprintAchievementText.ts, features/sidebar/components/tabs/SprintScoreBlock.tsx, lib/sprintMetrics/sprintAchievements.ts
- Шаги: на «Доске» открыть вкладку сайдбара «Метрики» у идущего спринта; в селекторе спринта выбрать закрытый спринт 14.
- Ожидаемо: у идущего спринта все семь ачивок не получены и подписано, что они выдаются после закрытия; у спринта 14 получены «Ровный налив» и «Рекорд потока» — они цветные и стоят первыми, счётчик 2/7, в подсказке полученной — факт, у остальных — условие получения.
- Автотест: e2e/functional/sprintScore.spec.ts

### TC-155: Итоги спринта — момент выдачи
- Контур: демо
- Код: features/sprint/components/SprintFinishedResults.tsx, features/sprint/components/SprintResultsModal.tsx, features/sprint/components/SprintResultsButton.tsx, features/sidebar/components/tabs/GoalsTab.tsx, lib/sprintMetrics/sprintResultsMoment.ts
- Шаги: на «Доске» на вкладке сайдбара «Спринт» нажать «Завершить спринт» и подтвердить; закрыть окно итогов; выбрать давно закрытый спринт 14, на вкладке «Метрики» нажать «Итоги спринта».
- Ожидаемо: после закрытия спринта открывается окно «Итоги спринта» — название спринта, кружки, оценка словом, очки, полученные ачивки; у спринта 14 окно само не открывается, по ссылке в блоке скора — открывается с двумя ачивками и их фактами.
- Автотест: e2e/functional/sprintScore.spec.ts

### TC-142: Фильтр канбана по исполнителю — по строке доски
- Контур: демо
- Код: features/sprint/model/SprintBoard.ts, features/sprint/components/SprintPlanner/kanban/KanbanView.tsx, features/sprint/components/SprintPlanner/kanban/kanbanAssigneeLaneHelpers.ts, features/sprint/components/SprintPlanner/components/SprintPlannerControlsBar.tsx, features/backlog/utils/backlogFilterPeople.ts
- Шаги: на свимлейне перетащить карточку в строку другого человека; переключиться на канбан; в фильтре по исполнителю выбрать нового человека, затем исполнителя задачи в трекере.
- Ожидаемо: карточка видна у человека, в чью строку её поставили, и не видна у исполнителя в трекере; группировка канбана по людям — по тем же строкам.
- Автотест: e2e/functional/kanban.spec.ts

### TC-158: Escape отменяет перетаскивание
- Контур: демо
- Код: features/sprint/components/SprintPlanner/SprintPlannerDndShell.tsx, features/swimlane/hooks/useDragAndDrop/
- Шаги: взять карточку на свимлейне, довести до другой ячейки, не отпуская нажать Escape и отпустить мышь; то же с карточкой из сайдбара.
- Ожидаемо: карточка остаётся на прежнем месте (карточка сайдбара — в сайдбаре), кнопка «Отменить» неактивна — отменённый жест не правка плана.
- Автотест: e2e/functional/swimlaneDnd.spec.ts

### TC-156: Контекстное меню заметки
- Контур: демо
- Код: features/comments/components/SwimlaneCommentContextMenu.tsx, features/sprint/components/SprintPlanner/components/SprintPlannerAnnotationContextMenu.tsx, features/comments/utils/annotationContextMenuActions.ts
- Шаги: правый клик по заметке на свимлейне; открыть «Сменить исполнителя», затем «Родительская задача»; выбрать «Удалить».
- Ожидаемо: в меню палитра цвета, «Редактировать», «Преобразовать в задачу», «Копировать», подменю исполнителя и родителя, «Связать с другой карточкой», «Удалить»; открыто не больше одного подменю — второе закрывает первое; после «Удалить» меню закрывается, заметки на доске нет.
- Автотест: e2e/functional/swimlaneNotes.spec.ts

### TC-181: Схема сохраняется сама
- Контур: демо
- Код: features/comments/components/SwimlaneDiagramEditor.tsx, features/comments/components/SwimlaneDiagramCanvas.tsx, features/sprint/components/SprintPlanner/components/SwimlaneDiagramEditorHost.tsx, features/task/components/TaskCard/components/TaskCardSwimlaneDiagramPreview.tsx, features/comments/utils/renderExcalidrawScenePreview.ts, lib/comments/excalidrawSceneMerge.ts, lib/sprints/sprintCommentDiagramsRepository.ts
- Шаги: «Карточки» → «Схема» на тулбаре, клик по свободной ячейке, ввести название, Enter; в окне схемы нарисовать прямоугольник и подождать; закрыть окно; открыть схему кликом по карточке, выделить всё, удалить и сразу закрыть окно.
- Ожидаемо: кнопки «Сохранить» в окне нет — в шапке статус: после загрузки «Сохранено», после правки «Сохранение…», через секунду снова «Сохранено». После закрытия на карточке превью с прямоугольником; растр превью — 2048 px по длинной стороне, на широкой карточке и в увеличенном масштабе доски линии и текст не размыты. Удаление, закрытое раньше автосохранения, всё равно сохраняется: карточка снова пустая. На сервере копия сливается с записанной по элементам — правки двоих в одной схеме не затирают друг друга (правило N19).
- Автотест: e2e/functional/swimlaneDiagram.spec.ts

### TC-191: Черновик агента на доске спринта
- Контур: боевой
- Код: features/swimlane/components/PlanPatchPendingToolbar.tsx, features/swimlane/hooks/usePlanPatchPreviewDecisions.ts, lib/sprints/sprintPlanPatchPreviewActions.ts, lib/sprints/sprintPlanPatchPositionPreview.ts, app/api/sprints/[sprintId]/plan-patch-previews/
- Шаги: агент через MCP (`propose_plan_patch`) предлагает перенести карточку на другую дорожку, поставить задачу из бэклога, снять карточку и перенести задачу в следующий спринт; на доске принять карточки по одной и все сразу, одну отклонить; агент читает `get_sprint_context`.
- Ожидаемо: предложения — полупрозрачные карточки с подписью («Перенос сроков», «Добавление в план», «Удаление из спринта», «Перенос в другой спринт»). Принятая карточка встаёт на место, у задачи в трекере новые сроки и исполнитель — сотрудник дорожки; принятый перенос переводит задачу в целевой спринт трекера, карточка и её стрелки уходят с доски; отклонённая пропадает без записи. В `lastApply` контекста агент видит, сколько операций применено и где отказал трекер.
- Автотест: нет — в бою черновик пишет внешний агент через MCP; разбор предложения на доске — TC-192 на фикстуре демо

### TC-192: Тулбар правки агента — у одной правки
- Контур: демо
- Код: features/task/components/TaskBar/TaskBarPendingApprovalToolbar.tsx, features/sprint/components/SprintPlanner/components/AgentPendingNavigator.tsx, features/sprint/components/SprintPlanner/components/AgentProposalReviewBar.tsx, lib/demo/demoFixtureAgentDraft.ts
- Шаги: открыть `/demo/planner?agent=draft` (сайдбар закрыт); навести курсор на карточку предложения и довести его до кнопок под ней; увести курсор; на плашке «‹ 1 / N ›» нажать «›» дважды; отклонить выбранную правку её кнопкой ✗.
- Ожидаемо: пока курсор не на правке, тулбаров ✓/✗ на доске нет. Наведение показывает тулбар этой правки — поверх соседних карточек, курсор доходит до кнопок; увели курсор — тулбар пропал. «›» выбирает правку: её тулбар обведён и остаётся, пока не выбрана другая; счётчик показывает её номер. Решили выбранную — счёт уменьшается, выбор сам переходит к правке, вставшей на её место.
- Автотест: e2e/functional/agentDraft.spec.ts

### TC-193: Вид правки агента на карточке
- Контур: демо
- Код: features/swimlane/components/PlanPatchChangeChips.tsx, lib/sprints/sprintPlanPatchPositionPreview.ts
- Шаги: открыть `/demo/planner?agent=draft`; посмотреть на карточки предложения, не наводя курсор.
- Ожидаемо: у каждой правки кромка слева и подпись словами в правом нижнем углу: перенос — «+1 д» / «−1 д» и «от Гвидо», если карточка пришла от другого человека, длительность — «3 → 4 д», разбиение — «на отрезки», новая — «в план» или «из бэклога». Карточка на снятие — «снять», красная кромка и зачёркнутое название; перенос в другой спринт — «→ Sprint 16» и красная кромка. Кромка синяя — сдвиг у того же человека, зелёная — приходит, красная — уходит.
- Автотест: e2e/functional/agentDraft.spec.ts

### TC-194: Подтверждение «Принять всё» и «Отклонить всё»
- Контур: демо
- Код: features/sprint/components/SprintPlanner/components/SwimlaneAgentProposalToolbar.tsx, features/sprint/components/SprintPlanner/components/AgentProposalReviewBar.tsx, lib/sprints/sprintAgentProposalSummary.ts
- Шаги: открыть `/demo/planner?agent=draft`; на плашке предложения нажать «Отклонить всё» и отменить; нажать «Принять всё» и согласиться.
- Ожидаемо: «Отклонить всё» отделено от «Принять всё» и всегда спрашивает подтверждение; «Отмена» оставляет предложение как было. «Принять всё» при шести и больше правках, переносе в другой спринт или задаче из бэклога спрашивает подтверждение со сводкой: сколько правок, карточек, заметок и целей, что сроки и исполнители уйдут в трекер, сколько задач уйдёт в другой спринт и придёт из бэклога. После решения — тост с итогом, плашка пропадает.
- Автотест: e2e/functional/agentDraft.spec.ts

### TC-195: Фокус на одной правке агента
- Код: features/swimlane/components/PlanPatchPreviewCaption.tsx, features/swimlane/components/task-arrows/PlanPatchScheduleArrows.tsx, features/sprint/components/SprintPlanner/components/AgentPendingNavigator.tsx, lib/layers/application/mobx/stores/plannerFocusView.ts
- Контур: демо
- Шаги: открыть `/demo/planner?agent=dense`; посмотреть на доску без наведения; нажимать «›» на плашке предложения; навести курсор на другую правку.
- Ожидаемо: на плотном предложении (больше пяти переносов) пунктирных стрелок «было → стало» без фокуса нет. «›» ставит правку в фокус: она и её прежнее место в синем кольце, стрелка между ними синяя, остальные карточки и заметки приглушены; фокус держится, пока не выбрана другая правка. Наведение на правку временно ставит в фокус её. Обход «‹ ›» идёт по людям сверху вниз, внутри строки — слева направо; цели в сайдбаре — в конце.
- Автотест: e2e/functional/agentDraft.spec.ts

## 3а. Стенд регресса: встроенный трекер

Кейсы ниже идут на стенде `pnpm e2e:stand` (пустые база планера и otorva, сид из фикстур демо, настоящие часы) — по порядку на одной базе: онбординг (TC-134), сид, команда (TC-135), дальше сценарии планера с записью в трекер.

### TC-135: Команда на доске встроенного трекера с составом из трекера
- Контур: боевой
- Код: app/admin/teams/, features/admin/, lib/staffTeams/, lib/issueTrackerProvider/otorvaPlanning.ts
- Шаги: на стенде сразу после первой настройки (очередь, доска и люди трекера заведены через его API) в админке «Команды» добавить команду с очередью и доской встроенного трекера; в её составе добавить людей вкладкой «Новый из встроенного трекера» с ролями; открыть выбор команды.
- Ожидаемо: очереди, доски и люди приходят из встроенного трекера; команда добавляется («Команда добавлена»), участники видны в составе; на выборе команды она открывает планер текущего спринта.
- Автотест: e2e/stand/onboarding.spec.ts

### TC-136: Задачи спринта из встроенного трекера
- Контур: боевой
- Код: lib/issueTrackerProvider/otorvaIssues.ts, lib/issueTrackerProvider/otorvaApi.ts, app/api/tracker/
- Шаги: открыть планер команды на текущем спринте.
- Ожидаемо: на доске и в сайдбаре — ровно задачи спринта трекера (задач бэклога нет); статусы — из workflow трекера («в работе»); ключ задачи — текст без ссылки. Задача в работе, которой нет в плане, стоит на доске призраком с предложением добавить её в план (TC-190), в сайдбаре её нет.
- Автотест: e2e/stand/planner.spec.ts

### TC-137: Раскладка на настоящем бэкенде переживает перезагрузку
- Контур: боевой
- Код: features/swimlane/, features/sprint/model/, app/api/sprints/[sprintId]/positions/, lib/sprints/taskPositionsRepository.ts
- Шаги: перетащить задачу из сайдбара в строку исполнителя; перезагрузить страницу.
- Ожидаемо: позиция сохраняется в базе планера и после перезагрузки карточка стоит в той же строке и ячейке.
- Автотест: e2e/stand/planner.spec.ts

### TC-149: Видео-карточка сохраняется на настоящем бэкенде
- Контур: боевой
- Код: app/api/sprints/[sprintId]/comments/, lib/sprints/sprintCommentsRepository.ts, lib/api/sprintsApiCommentsHelpers.ts, lib/validation.ts, database/migrations/0014_comment_video_url.sql
- Шаги: навести указатель на ячейку строки исполнителя, вставить ссылку на видео (Ctrl+V); перезагрузить страницу; кликнуть по карточке.
- Ожидаемо: видео-карточка записана в базу планера (`comments.video_url`), после перезагрузки стоит на месте и по клику играет в карточке.
- Автотест: e2e/stand/planner.spec.ts

### TC-186: Реакция на заметке не пропадает после правки заметок
- Контур: боевой
- Код: features/comments/StickyNoteReactionsProvider.tsx, features/sprint/components/SprintPlanner/hooks/useSprintPlannerViewModel.ts, features/sprint/model/sprintNotes.ts, lib/layers/application/mobx/syncedList.ts, app/api/sprints/[sprintId]/comments/[commentId]/reactions/, lib/comments/commentReactionsRepository.ts
- Шаги: создать заметку, поставить на неё 👍; создать вторую заметку; перезагрузить страницу.
- Ожидаемо: 👍 остаётся на первой заметке и отмечена как своя — и после новой заметки, и после перезагрузки.
- Автотест: e2e/stand/planner.spec.ts

### TC-138: Новая задача из быстрого добавления создаётся в трекере
- Контур: боевой
- Код: features/task/components/TaskBar/components/quickAddMenu/, app/api/issues/route.ts, lib/issueTrackerProvider/otorvaWrites.ts
- Шаги: инструмент «Задача», клик по свободной ячейке человека, «Новая задача», ввести название, «Создать».
- Ожидаемо: в трекере появляется задача в очереди доски, в текущем спринте, с исполнителем строки; на доске — её карточка с ключом трекера.
- Автотест: e2e/stand/planner.spec.ts

### TC-139: Смена статуса из меню карточки уходит в трекер
- Контур: боевой
- Код: features/context-menu/, app/api/issues/[issueKey]/status/, lib/issueTrackerProvider/otorvaWrites.ts
- Шаги: в меню карточки «Изменить статус» → следующий статус workflow.
- Ожидаемо: статус задачи в трекере меняется на выбранный, карточка показывает новый статус.
- Автотест: e2e/stand/planner.spec.ts

### TC-140: Перенос задачи в другой спринт меняет состав спринта в трекере
- Контур: боевой
- Код: features/context-menu/, app/api/issues/[issueKey]/sprint/, lib/sprints/issueSprintMove.ts, lib/issueTrackerProvider/otorvaWrites.ts
- Шаги: в меню карточки «Перенести в другой спринт» → следующий спринт → «В бэклог спринта».
- Ожидаемо: в трекере задача уходит из текущего спринта в выбранный (спринты той же доски заменяются, а не копятся); с доски текущего спринта карточка пропадает.
- Автотест: e2e/stand/planner.spec.ts

### TC-159: Корень открывает последнюю доску и спринт
- Контур: боевой
- Код: app/(main)/useMainPageClientRedirects.ts, app/(main)/mainPageClientHelpers.ts, app/(main)/useMainPageClientData.ts, lib/planner/plannerUrl.ts
- Шаги: открыть планер по ссылке `/planner/:доска/sprint/:спринт`, затем открыть `/`.
- Ожидаемо: адрес становится каноническим — `/planner/:доска/sprint/:спринт` последней открытой доски и спринта, доска загружена.
- Автотест: e2e/stand/plannerUrl.spec.ts

### TC-160: Ссылка на чужую доску
- Контур: боевой
- Код: app/(main)/useMainPageClientRedirects.ts, app/(main)/mainPageClientHelpers.ts
- Шаги: открыть `/planner/:доска/sprint/:спринт` с доской, которой нет среди команд пользователя.
- Ожидаемо: переход на выбор команды (`/select-board`).
- Автотест: e2e/stand/plannerUrl.spec.ts

### TC-161: Смена спринта меняет адрес
- Контур: боевой
- Код: app/(main)/useMainPageClientData.ts, app/(main)/useMainPageClientRedirects.ts, features/sprint/components/SprintSelectorWithCreate.tsx
- Шаги: в селекторе спринта выбрать другой спринт; перезагрузить страницу.
- Ожидаемо: в адресе id выбранного спринта, доска показывает его; после перезагрузки открыт тот же спринт.
- Автотест: e2e/stand/plannerUrl.spec.ts

### TC-162: Ссылка на другой спринт
- Контур: боевой
- Код: app/(main)/mainPageClientHelpers.ts, app/(main)/useMainPageClientData.ts, app/(main)/useMainPageClientRedirects.ts
- Шаги: открыть планер на текущем спринте; открыть ссылку `/planner/:доска/sprint/:спринт` с прошлым спринтом; открыть `/`.
- Ожидаемо: открывается спринт из ссылки, адрес не откатывается на последний открытый; после этого корень ведёт на спринт из ссылки.
- Автотест: e2e/stand/plannerUrl.spec.ts

### TC-163: Адрес доски без спринта и адрес с несуществующим спринтом
- Контур: боевой
- Код: app/(main)/planner/, app/(main)/mainPageClientHelpers.ts, lib/planner/plannerUrl.ts
- Шаги: открыть `/planner/:доска`; открыть `/planner/:доска/sprint/:спринт` со спринтом, которого у доски нет.
- Ожидаемо: в обоих случаях адрес переписывается на спринт доски (последний открытый, иначе активный), доска загружена.
- Автотест: e2e/stand/plannerUrl.spec.ts

### TC-165: Смена команды в шапке
- Контур: боевой
- Код: app/(main)/MainPageClient.tsx, app/(main)/mainPageClientHelpers.ts, lib/planner/plannerUrl.ts
- Шаги: в планере команды «Демо» открыть список команд в шапке и выбрать «Платформа»; перезагрузить страницу; открыть корень `/`.
- Ожидаемо: адрес — доска и спринт второй команды, на доске её состав; после перезагрузки и с корня открывается она же.
- Автотест: e2e/stand/plannerUrl.spec.ts

### TC-157: Настройки трекера в админке
- Контур: боевой
- Код: app/admin/tracker/, lib/trackerIntegration/fetchTrackerOrgMetadata.ts, features/admin/components/AdminTrackerSection.tsx, features/admin/components/AdminTrackerSectionTokenFields.tsx, features/admin/components/AdminTrackerIntegrationSection/
- Шаги: открыть «Админка → Трекер»; перейти на вкладку «Интеграция»; переключить режим тестирования с встроенного на отдельные задачи; открыть вкладку статусов.
- Ожидаемо: на вкладке подключения есть «Сохранить настройки»; на вкладке интеграции — заголовок, сопоставление полей и режим тестирования; в режиме отдельных QA-задач полей на два меньше (нет оценки и исполнителя тестирования), «Сохранить» активна; вкладка статусов открывается вместо процесса и перечисляет статусы встроенного трекера; ошибок загрузки полей и статусов нет (запросы идут во встроенный трекер, не в API Яндекс Трекера).
- Автотест: e2e/stand/adminTracker.spec.ts

### TC-164: Доступ в админку по ролям
- Контур: боевой
- Код: app/admin/, app/forbidden.tsx, lib/access/orgAccess.ts, lib/access/assertAdminShellAccess.ts, app/api/admin/
- Шаги: открыть «Админка → Команды» администратором организации; открыть `/admin`, `/admin/teams`, `/admin/tracker` тимлидом команды и участником команды; запросить ими список команд через API админки.
- Ожидаемо: администратор видит все команды организации; тимлиду и участнику вместо страниц — «Доступ запрещён», API отвечает 403. Роль каталога «Тимлид» прав в админке не даёт.
- Автотест: e2e/stand/adminAccess.spec.ts

### TC-166: Название организации
- Контур: боевой
- Код: app/admin/org/, features/admin/components/AdminOrgSection.tsx, features/admin/components/AdminOrgSectionRenameForm.tsx, app/api/organizations/
- Шаги: в «Админка → Организация» изменить название и сохранить; перезагрузить страницу.
- Ожидаемо: новое название — в шапке админки сразу и после перезагрузки, в поле — оно же.
- Автотест: e2e/stand/adminSettings.spec.ts

### TC-167: Роль организации
- Контур: боевой
- Код: app/admin/roles/, features/admin/roles/, lib/roles/, app/api/admin/organizations/[organizationId]/org-roles/
- Шаги: в «Админка → Роли» создать роль; в составе команды назначить её участнику и перезагрузить; удалить роль.
- Ожидаемо: роль появляется на вкладке «Организации» и в выборе роли участника, назначение сохраняется; после удаления роли её нет у участника.
- Автотест: e2e/stand/adminPeople.spec.ts

### TC-168: Сетка планера
- Контур: боевой
- Код: app/admin/planner/, features/admin/planner/, app/api/admin/organizations/[organizationId]/planner-timeline/
- Шаги: в «Админка → Планер» выбрать 4 таймслота в дне и «один SP равен рабочему дню»; сохранить; перезагрузить.
- Ожидаемо: до правки «Сохранить» выключена; превью шкалы пересчитывается сразу; после перезагрузки выбраны сохранённые значения, «Сохранить» снова выключена.
- Автотест: e2e/stand/adminSettings.spec.ts

### TC-169: Шаблон колонок ретро
- Контур: боевой
- Код: app/admin/retro/, features/admin/retro/, lib/api/retroColumnTemplate.ts
- Шаги: в «Админка → Ретро» добавить колонку, поднять её выше, удалить другую колонку; сохранить; перезагрузить.
- Ожидаемо: состав и порядок колонок после перезагрузки — как сохранены; «Договорённости» остаются первыми и не удаляются.
- Автотест: e2e/stand/adminSettings.spec.ts

### TC-170: Параметры синхронизации
- Контур: боевой
- Код: app/admin/sync/, features/admin/components/AdminSyncSectionSettingsForm.tsx, app/api/admin/organizations/[organizationId]/sync/settings/
- Шаги: в «Админка → Синхронизация» изменить интервал, выключить тумблер «Синхронизация включена» и сохранить; перезагрузить.
- Ожидаемо: интервал после перезагрузки — сохранённый, тумблер выключен.
- Автотест: e2e/stand/adminSettings.spec.ts

### TC-171: Выключение и удаление команды
- Контур: боевой
- Код: app/admin/teams/, features/admin/teams/, lib/staffTeams/, app/api/admin/organizations/[organizationId]/teams/
- Шаги: в «Админка → Команды» выключить команду и открыть выбор команды; удалить команду и перезагрузить.
- Ожидаемо: выключенной команды нет в выборе команды; удалённой нет в списке команд, остальные на месте.
- Автотест: e2e/stand/adminPeople.spec.ts

### TC-172: Настройки и состав команды
- Контур: боевой
- Код: app/admin/teams/[teamId]/, features/admin/teams/, app/api/admin/organizations/[organizationId]/teams/[teamId]/
- Шаги: на странице команды изменить название и сохранить; удалить участника из команды; перезагрузить; открыть список команд и выбор команды.
- Ожидаемо: название и состав после перезагрузки — сохранённые; команда под новым названием — в списке и в выборе команды.
- Автотест: e2e/stand/adminPeople.spec.ts

### TC-173: Права администратора организации
- Контур: боевой
- Код: app/admin/members/, features/admin/members/, lib/access/orgAccess.ts, app/api/admin/organizations/[organizationId]/members/
- Шаги: в «Админка → Пользователи» сменить роль пользователя с «Участник» на «Админ»; перезагрузить; открыть админку этим пользователем.
- Ожидаемо: роль сохраняется; пользователь, которого раньше не пускали (TC-164), видит команды в админке.
- Автотест: e2e/stand/adminPeople.spec.ts

### TC-174: Сохранение интеграции трекера
- Контур: боевой
- Код: app/admin/tracker/, features/admin/components/AdminTrackerIntegrationSection/, app/api/admin/organizations/[organizationId]/tracker-integration/
- Шаги: на вкладке «Интеграция» переключить режим тестирования на отдельные QA-задачи; сохранить; перезагрузить.
- Ожидаемо: появляется «Сохранено»; после перезагрузки выбран сохранённый режим.
- Автотест: e2e/stand/adminTracker.spec.ts

### TC-175: Удаление пользователя
- Контур: боевой
- Код: app/admin/members/, features/admin/members/, app/api/admin/organizations/[organizationId]/staff/
- Шаги: в «Админка → Пользователи» удалить пользователя и подтвердить; перезагрузить; открыть планер его сессией.
- Ожидаемо: пользователя нет в списке; его сессия больше не действует — планер уводит на вход.
- Автотест: e2e/stand/adminPeople.spec.ts

## 4. Бэклог

### TC-030: Отображение бэклога
- Контур: демо
- Код: features/backlog/
- Шаги: открыть вкладку «Бэклог».
- Ожидаемо: колонка «Бэклог», колонки спринтов, «Завершенные спринты»; работают поиск, фильтры по статусу и исполнителям.
- Автотест: нет — экран покрыт визуальным снимком `backlog`, фильтры в очереди

### TC-031: Из бэклога в спринт
- Контур: демо
- Код: features/backlog/
- Шаги: перетащить задачу из колонки «Бэклог» в колонку спринта.
- Ожидаемо: задача появляется в спринте и пропадает из бэклога.
- Автотест: нет — очередь автоматизации

### TC-032: Из спринта в бэклог
- Контур: демо
- Код: features/backlog/
- Шаги: перетащить задачу из колонки спринта в «Бэклог».
- Ожидаемо: задача уходит из спринта и появляется в бэклоге.
- Автотест: нет — очередь автоматизации

### TC-033: Массовый перенос
- Контур: демо
- Код: features/backlog/components/BacklogBulkToolbar.tsx, features/backlog/components/BacklogBulkSprintMenu.tsx
- Шаги: выделить несколько задач, в панели массовых действий выбрать «В спринт» или «В бэклог».
- Ожидаемо: задачи перенесены, тост с количеством.
- Автотест: нет — очередь автоматизации

### TC-034: Фильтр по исполнителю
- Контур: демо
- Код: features/backlog/components/BacklogAssigneeFilter.tsx
- Шаги: в «Бэклоге» в фильтре «Filter by assignee» нажать на аватар человека; навести на аватар.
- Ожидаемо: кнопка названа именем человека и отмечена нажатой, в колонках остаются только его задачи; при наведении меняется цвет кольца. Люди с фото стоят перед кружками с инициалами, остальные — за «+N» со списком имён. Тот же фильтр — в сайдбаре доски и в шапке канбана.
- Автотест: e2e/functional/backlogFilters.spec.ts

## 5. Цели спринта (вкладка сайдбара «Спринт»)

### TC-040: Отображение целей
- Контур: демо
- Код: features/sidebar/components/SprintGoalsSection.tsx, features/sidebar/components/GoalsList.tsx
- Шаги: на «Доске» открыть сайдбар, вкладка «Спринт».
- Ожидаемо: блоки «Цели Delivery» и «Цели Discovery», бейдж прогресса на вкладке.
- Автотест: e2e/functional/sprintGoals.spec.ts

### TC-041: Отметка цели
- Контур: демо
- Код: features/sidebar/components/GoalItem.tsx
- Шаги: кликнуть чекбокс цели.
- Ожидаемо: цель отмечена, прогресс на вкладке обновлён.
- Автотест: e2e/functional/sprintGoals.spec.ts

### TC-042: Добавление цели
- Контур: боевой
- Код: features/sidebar/components/SprintGoalsSection.tsx
- Шаги: «Добавить цель», ввести текст, Enter.
- Ожидаемо: цель появляется в списке.
- Автотест: нет — правка целей только у админа организации, в демо её нет

### TC-043: Редактирование цели
- Контур: боевой
- Код: features/sidebar/components/GoalItem.tsx, features/sidebar/components/GoalItemDisplayPanel.tsx, features/sidebar/components/GoalItemEditingPanel.tsx
- Шаги: кликнуть по тексту цели, изменить, Enter (Esc — отмена).
- Ожидаемо: текст обновлён.
- Автотест: нет — правка целей только у админа организации, в демо её нет

### TC-044: Удаление цели
- Контур: боевой
- Код: features/sidebar/components/GoalItemDisplayPanel.tsx
- Шаги: кнопка «Удалить» у цели, подтвердить «Удалить эту цель?».
- Ожидаемо: цель удалена.
- Автотест: нет — правка целей только у админа организации, в демо её нет

### TC-045: Сохранение целей
- Контур: боевой
- Код: lib/sprintGoals/
- Шаги: выполнить TC-041…TC-044, перезагрузить страницу.
- Ожидаемо: изменения на месте (таблица `sprint_goals` в PostgreSQL).
- Автотест: нет — боевой контур

## 6. Задачи

### TC-050: Информация о задаче
- Контур: демо
- Код: features/task/components/TaskInfoSidebar/, features/context-menu/, hooks/usePlannerTrackerFields.ts, lib/layers/application/mobx/stores/plannerOverlaysView.ts
- Шаги: двойной клик по карточке задачи на доске (или правый клик → «Информация о задаче»); свернуть и развернуть блок; двойной клик по заметке.
- Ожидаемо: боковая панель: название, статус, блоки «Сведения», «Поля трекера», «Описание», «Чеклист», «Связанные задачи» (TC-150), «Активность» (TC-151); под статусом — когда создана и обновлена. У задачи без описания в блоке «Описание» — «Добавить описание…», нажатие открывает редактор. В «Сведениях» поля планирования (исполнитель, QA-инженер, приоритет, story points / test points, дедлайн) видны всегда, пустые — прочерком; тип, спринт, теги, эпик и прочие встроенные — только заполненные. «Поля трекера» — остальные заполненные поля задачи с названиями из каталога полей: люди с аватаром, ссылка открывается в новой вкладке, дата в читаемом виде; у блока — число полей. Чеклист — пункты с отметками и счётчиком «выполнено/всего», без пунктов блока нет; нажатие на пункт ставит или снимает отметку в трекере, счётчик меняется сразу, при отказе трекера отметка возвращается с сообщением. Блок сворачивается по заголовку. Заметка, фото, схема и черновик панель не открывают.
- Автотест: e2e/functional/taskInfo.spec.ts

### TC-152: Сводка задачи по кнопке под карточкой
- Контур: демо
- Код: features/task/components/TaskPassport/, lib/layers/application/mobx/stores/annotationToolsView.ts, features/task/components/TaskBar/taskBarOpacityLayerHandlers.ts
- Шаги: задержать курсор на карточке задачи на дорожке; нажать «Подробнее»; увести курсор; навести на заметку; открыть меню карточки.
- Ожидаемо: примерно через секунду под карточкой появляется кнопка «Подробнее» — самой сводки ещё нет. По нажатию плашка плавно вырастает из кнопки в сводку задачи (без анимации, если в системе включено «уменьшить движение»): ключ, статус, полное название, исполнитель, QA, оценка, спринт, родитель, срок, теги (пустые поля не показываются) и подсказка «Двойной клик — открыть задачу». Курсор ушёл с карточки и сводки — всё исчезает; у следующей карточки снова сначала кнопка. Кнопки нет у заметки, фото, схемы и черновика, при открытом меню карточки, во время перетаскивания и изменения длины, при создании связи и с инструментом не «Курсор». Узкая карточка задачи при наведении больше не расширяется (заметка с непоместившимся текстом — расширяется, как раньше).
- Автотест: e2e/functional/cardPassport.spec.ts

### TC-150: Связанные задачи в панели задачи
- Контур: демо
- Код: features/task/components/TaskInfoSidebar/TaskInfoSidebarLinks.tsx, features/task/components/TaskInfoSidebar/taskInfoLinks.ts, lib/issues/trackerIssueLinksRouteHelpers.ts
- Шаги: открыть панель задачи со связями; нажать на связанную задачу, которая лежит на доске.
- Ожидаемо: блок «Связанные задачи» со счётчиком; связи сгруппированы по типу глазами открытой задачи («Заблокирована», «Связана» или фраза трекера). В строке — ключ, название, статус; у задачи с доски ещё аватар исполнителя, и нажатие открывает её панель. Задача вне доски показывает название и статус из трекера и ведёт в трекер (у встроенного трекера — просто текст). Без связей блока нет.
- Автотест: e2e/functional/taskInfo.spec.ts

### TC-151: Активность и комментарий в панели задачи
- Контур: демо
- Код: features/task/components/TaskInfoSidebar/TaskInfoSidebarActivity.tsx, features/task/components/TaskInfoSidebar/TaskInfoSidebarActivityItem.tsx, features/task/components/TaskInfoSidebar/TaskInfoSidebarCommentComposer.tsx, features/task/components/TaskInfoSidebar/taskInfoActivity.ts, app/api/issues/[issueKey]/comments/
- Шаги: открыть панель задачи; переключить вкладки «Все», «Комментарии», «История»; написать комментарий и отправить.
- Ожидаемо: блок «Активность» — комментарии и изменения полей одной лентой, новые сверху: автор с аватаром, время, текст комментария с разметкой или строки «поле: было → стало». «Комментарии» оставляют только комментарии, «История» — только изменения и прячет поле ввода. Кнопки «Отправить» и «Отмена» появляются с текстом; после отправки комментарий встаёт первым, поле очищается; ⌘/Ctrl+Enter отправляет, Escape очищает. Длинная лента показывается по 20 записей с «Показать ещё». У встроенного трекера поля комментария нет.
- Автотест: e2e/functional/taskInfo.spec.ts

### TC-051: Изменение статуса
- Контур: боевой
- Код: features/context-menu/components/StatusSubmenu.tsx, features/task/components/TaskStatusSelect.tsx
- Шаги: правый клик → «Изменить статус» → выбрать переход.
- Ожидаемо: статус обновлён в интерфейсе и в трекере.
- Автотест: нет — боевой контур

### TC-052: Изменение оценки
- Контур: боевой
- Код: features/context-menu/components/EstimateSubmenu.tsx
- Шаги: правый клик → «Изменить оценку», ввести story points / test points.
- Ожидаемо: оценка обновлена в интерфейсе и в трекере.
- Автотест: нет — боевой контур

### TC-053: Перенос в другой спринт
- Контур: боевой
- Код: features/context-menu/components/SprintSubmenu.tsx
- Шаги: правый клик → «Перенести в другой спринт» → выбрать спринт, подтвердить.
- Ожидаемо: задача пропадает из текущего спринта и появляется в выбранном.
- Автотест: нет — боевой контур

## 7. Диаграмма сгорания

### TC-070: Отображение графика
- Контур: демо
- Код: features/burndown/
- Шаги: открыть вкладку «Диаграмма сгорания».
- Ожидаемо: график с линией «Плановая сходимость» и остатком SP/TP, плитки метрик.
- Автотест: нет — покрыт визуальным снимком `burndown`

### TC-071: Смена спринта на графике
- Контур: демо
- Код: features/burndown/
- Шаги: в селекторе спринта выбрать другой спринт.
- Ожидаемо: график перестраивается.
- Автотест: нет — очередь автоматизации

### TC-072: Тултип дня
- Контур: демо
- Код: features/burndown/components/BurndownChartPinnedTooltipOverlay.tsx, features/burndown/components/BurndownChartCustomTooltip.tsx, features/burndown/components/burndownChartTooltipContext.tsx, features/burndown/components/BurndownChartLoadedBody.tsx
- Шаги: навести на точку графика, кликнуть; кликнуть мимо тултипа.
- Ожидаемо: тултип с метриками дня и ченжлогом закрепляется у места клика; клик мимо (кнопка «Закрыть тултип» на весь экран) его закрывает.
- Автотест: e2e/functional/burndownTooltip.spec.ts

## 8. Ретро

### TC-080: Отображение доски ретро
- Контур: демо
- Код: features/retro/components/RetroPage.tsx, features/retro/components/RetroBoardView.tsx
- Шаги: открыть вкладку «Ретро».
- Ожидаемо: колонки ретро по шаблону организации, блок фактов спринта.
- Автотест: e2e/functional/retroCards.spec.ts

### TC-081: Карточки ретро
- Контур: демо
- Код: features/retro/components/RetroColumnComposer.tsx, features/retro/components/RetroCardView.tsx, features/retro/components/RetroColumnView.tsx
- Шаги: в колонке «Добавить карточку», ввести текст, Enter; затем удалить карточку.
- Ожидаемо: карточка появляется и удаляется, счётчик колонки обновляется.
- Автотест: e2e/functional/retroCards.spec.ts

### TC-082: Колонки ретро
- Контур: демо
- Код: features/retro/components/RetroColumnHeader.tsx
- Шаги: «Добавить колонку», переименовать, сдвинуть влево/вправо, удалить (подтверждение).
- Ожидаемо: колонки меняются соответственно.
- Автотест: нет — очередь автоматизации

### TC-083: Комментарии ретро
- Контур: демо
- Код: features/retro/components/RetroCardComments.tsx, features/retro/components/RetroCommentItem.tsx
- Шаги: открыть комментарии карточки, отправить комментарий, удалить его.
- Ожидаемо: комментарий появляется и удаляется, счётчик обновляется.
- Автотест: нет — очередь автоматизации

### TC-085: Реакции ретро
- Контур: демо
- Код: features/retro/retroIdentity.ts, features/retro/RetroCardActionsContext.tsx, features/retro/components/RetroNoteCard.tsx
- Шаги: добавить карточку, навести, «Добавить реакцию», выбрать эмодзи.
- Ожидаемо: на карточке чип реакции, отмечен как свой; повторное нажатие снимает. В демо реакцию ставит фикстурный участник (сессии трекера нет).
- Автотест: e2e/functional/retroCards.spec.ts

### TC-189: Фон доски ретро
- Контур: демо
- Код: features/retro/components/RetroBackgroundPicker.tsx, features/retro/components/RetroBackgroundTile.tsx, features/retro/components/RetroBoardView.tsx, features/retro/components/retroUi.ts, features/retro/retroBackgroundImageFile.ts, lib/retro/retroBackground.ts, features/retro/hooks/useRetroBoard.ts
- Шаги: в шапке ретро кнопка «Фон», выбрать градиент; уйти на другую вкладку и вернуться; выбрать «По умолчанию»; выбрать фото из набора; «Загрузить картинку» — свой файл; выбрать другой фон и вернуться к своей картинке; удалить её крестиком.
- Ожидаемо: доска красится выбранным фоном (свой у каждого спринта, один для всех участников), выбранная плитка отмечена, фон остаётся после возврата; «По умолчанию» возвращает обычный фон темы. Загруженная картинка сразу становится фоном и остаётся плиткой при другом фоне; после удаления плитки нет, а если она была фоном — доска с обычным. На фото и своей картинке колонки плотные и высотой по содержимому — кадр виден, подписи читаются в обеих темах; на заливках и градиентах колонки как на обычном фоне.
- Автотест: e2e/functional/retroBackground.spec.ts

### TC-084: Сохранение ретро
- Контур: боевой
- Код: app/api/sprints/
- Шаги: изменить доску, перезагрузить страницу.
- Ожидаемо: изменения на месте (доска хранится в PostgreSQL).
- Автотест: нет — боевой контур

## 9. Метрики сайдбара

### TC-090: Объём по статусам
- Контур: демо
- Код: features/sidebar/components/tabs/MetricsTab.tsx, features/sprint/utils/sprintMetrics.ts
- Шаги: на «Доске» открыть вкладку сайдбара «Метрики», блок «По статусам».
- Ожидаемо: строки подписаны названиями статусов из трекера («In progress», «Need info»), а не ключами (`inProgress`); у каждой суммы SP и TP.
- Автотест: e2e/functional/sidebarMetrics.spec.ts

## 10. История спринта (вкладка сайдбара «История»)

### TC-100: Лента изменений спринта
- Контур: демо
- Код: features/sidebar/components/tabs/HistoryTab.tsx, features/sidebar/components/tabs/HistoryEventRow.tsx, features/sidebar/utils/sprintHistoryText.ts, lib/boardHistory/, lib/demo/demoFixtureHistory.ts
- Шаги: на «Доске» открыть вкладку сайдбара «История».
- Ожидаемо: события сгруппированы по дням, новые сверху; у каждого автор, время и что изменилось («Задача добавлена в спринт», «Срок: 20.10 → 22.10», «Цель отмечена выполненной»); у задачи — ключ и название, в том числе у снятой со спринта; у стрелки — что она связывает (ключ задачи, текст заметки в кавычках); правки агента помечены «через Claude»; правка без автора подписана «Неизвестно», в аватаре «?».
- Автотест: e2e/functional/sprintHistory.spec.ts

### TC-101: Фильтр ленты истории
- Контур: демо
- Код: features/sidebar/components/tabs/HistoryTab.tsx, features/sidebar/utils/sprintHistoryText.ts
- Шаги: во вкладке «История» переключить фильтры «Задачи», «Доска», «Агент», «Все».
- Ожидаемо: «Задачи» — только события из трекера, «Доска» — заметки, цели и стрелки, «Агент» — только правки через агента; «Все» возвращает полную ленту.
- Автотест: e2e/functional/sprintHistory.spec.ts

### TC-102: Переход от события к доске
- Контур: демо
- Код: features/sidebar/components/tabs/HistoryTab.tsx, features/sidebar/components/tabs/HistoryEventRow.tsx, features/sidebar/utils/sprintHistoryText.ts, features/sprint/hooks/usePlannerNotificationFocus.ts
- Шаги: во вкладке «История» нажать на событие задачи на доске, задачи вне доски, заметки и цели.
- Ожидаемо: доска прокручивается к карточке задачи или заметки, карточка подсвечивается на несколько секунд; задача спринта, не разложенная на доске, открывается в панели задачи; событие цели открывает вкладку «Спринт» с целями; удалённое и снятое со спринта не нажимается; у нажимаемой строки при наведении справа появляется стрелка.
- Автотест: e2e/functional/sprintHistory.spec.ts

### TC-103: Паспорт задачи в истории
- Контур: демо
- Код: features/task/components/TaskPassport/TaskPassport.tsx, features/task/components/TaskPassport/TaskPassportTooltip.tsx, features/sidebar/components/tabs/HistoryEventRow.tsx
- Шаги: во вкладке «История» навести курсор на ключ задачи спринта, затем на ключ задачи, снятой со спринта.
- Ожидаемо: через полсекунды рядом появляется паспорт задачи: ключ, статус, название, исполнитель, оценка, спринт, родитель, срок (пустые поля не показываются); для задачи вне спринта паспорт подгружается по ключу.
- Автотест: e2e/functional/sprintHistory.spec.ts

## 11. Настройки

### TC-110: Вкладки сайдбара в настройках
- Контур: демо
- Код: components/SettingsModal/components/SidebarTabsSettingsList.tsx, components/SettingsModal/tabs/SettingsGeneralTab.tsx, hooks/localStorage/hooksSidebarAndDevelopers.ts, features/sidebar/hooks/useSidebarHeaderTabs.ts
- Шаги: открыть «Настройки» → «Общие», раздел «Табы сайдбара спринта».
- Ожидаемо: в списке только вкладки, которые есть в сайдбаре планера: «Задачи», «Спринт», «Метрики», «История»; скрытая здесь вкладка пропадает из шапки сайдбара.
- Автотест: e2e/functional/settingsSidebarTabs.spec.ts

### TC-143: Смена языка интерфейса
- Контур: демо
- Код: components/LanguageSelector.tsx, contexts/LanguageContext.tsx, lib/i18n/
- Шаги: открыть «Настройки» → «Общие», в поле «Язык» выбрать другой язык (Русский, English, Қазақша).
- Ожидаемо: в списке три языка; после выбора весь интерфейс — окно настроек, вкладки планера, даты и числа — сразу на выбранном языке, `lang` у страницы меняется; выбор сохраняется после перезагрузки.
- Автотест: e2e/functional/language.spec.ts

## 12. Роадмап (квартальный план)

### TC-120: Переключение квартала
- Контур: демо
- Код: features/quarterly-plan/components/QuarterlyPlanHeader.tsx, features/quarterly-plan/QuarterlyPlanPage.tsx, features/quarterly-plan/useQuarterlyPlan.ts
- Шаги: открыть вкладку «Роадмап», нажать «Следующий квартал», затем «Текущий».
- Ожидаемо: видны команды доски с направлениями и эпиками; в следующем квартале своего плана и строк текущего квартала нет; «Текущий» возвращает текущий квартал с его планом.
- Автотест: e2e/functional/quarterlyPlan.spec.ts

### TC-121: Новое направление и эпик
- Контур: демо
- Код: features/quarterly-plan/components/QuarterlyPlanTeamHeader.tsx, features/quarterly-plan/components/QuarterlyPlanDirectionHeader.tsx, features/quarterly-plan/components/QuarterlyPlanInlineInput.tsx, features/quarterly-plan/quarterlyPlanMenuSections.tsx, features/quarterly-plan/quarterlyPlanBoardModel.ts
- Шаги: у команды «Добавить направление», ввести название, Enter; у направления «Добавить эпик» → «Новый эпик», ввести название, Enter.
- Ожидаемо: направление и эпик появляются в плане; у нового эпика метка «Не запланировано».
- Автотест: e2e/functional/quarterlyPlan.spec.ts

### TC-122: Назначение человека на неделю
- Контур: демо
- Код: features/quarterly-plan/components/QuarterlyPlanEpicRow.tsx, features/quarterly-plan/components/QuarterlyPlanWeekCells.tsx, features/quarterly-plan/components/QuarterlyPlanMenu.tsx, features/quarterly-plan/quarterlyPlanMenuSections.tsx, features/quarterly-plan/quarterlyPlanBoardModel.ts
- Шаги: у незапланированного эпика нажать на клетку недели, в окне «Кто делает» выбрать человека.
- Ожидаемо: в строке полоса человека на эту неделю (фаза по умолчанию — Delivery); метка «Не запланировано» у эпика пропадает, счётчик незапланированных у направления уменьшается.
- Автотест: e2e/functional/quarterlyPlan.spec.ts

### TC-123: Удаление эпика из плана
- Контур: демо
- Код: features/quarterly-plan/quarterlyPlanMenuSections.tsx, features/quarterly-plan/QuarterlyPlanPage.tsx, features/quarterly-plan/quarterlyPlanBoardModel.ts
- Шаги: в меню «Действия» эпика выбрать «Убрать из плана», подтвердить.
- Ожидаемо: перед удалением — подтверждение, что в трекере ничего не меняется; после него строка и её полосы пропадают из плана.
- Автотест: e2e/functional/quarterlyPlan.spec.ts

### TC-124: Восстановление версии
- Контур: демо
- Код: features/quarterly-plan/components/QuarterlyPlanHistorySidebar.tsx, features/quarterly-plan/useQuarterlyPlanHistory.ts, features/quarterly-plan/useQuarterlyPlan.ts, lib/quarterlyPlans/
- Шаги: изменить план, открыть «История версий», выбрать прошлую версию, «Восстановить эту версию», закрыть историю, снова изменить план.
- Ожидаемо: выбранная версия показывается на доске только для чтения; после восстановления на доске она, а не последняя правка; следующая правка идёт поверх восстановленной версии и становится текущей версией.
- Автотест: e2e/functional/quarterlyPlan.spec.ts

### TC-126: Сворачивание и раскрытие строк
- Контур: демо
- Код: features/quarterly-plan/model/quarterBoardRows.ts, features/quarterly-plan/useQuarterDetail.ts, features/quarterly-plan/components/QuarterlyPlanBoard.tsx, features/quarterly-plan/components/QuarterlyPlanEpicGroup.tsx, features/quarterly-plan/components/QuarterlyPlanHeader.tsx
- Шаги: у эпика нажать счётчик задач, нажать ещё раз; свернуть команду; нажать счётчик проблем; переключить вид на «Дни», затем на «Недели».
- Ожидаемо: счётчик задач раскрывает и сворачивает задачи эпика; свёрнутая команда прячет свои строки, переход к проблеме в ней раскрывает её снова; «Дни» раскрывают задачи всех эпиков, «Недели» сворачивают.
- Автотест: e2e/functional/quarterlyPlan.spec.ts

### TC-127: Инструмент «Связь»
- Контур: демо
- Код: features/quarterly-plan/model/quarterLinkTool.ts, features/quarterly-plan/components/QuarterlyPlanLinksLayer.tsx, features/quarterly-plan/components/QuarterlyPlanBar.tsx, features/quarterly-plan/components/QuarterlyPlanToolbar.tsx
- Шаги: включить «Связь», нажать на одну полосу, затем на другую; удалить связь кнопкой у начала стрелки и подтвердить; выбрать полосу и дважды нажать Escape.
- Ожидаемо: между полосами появляется стрелка, инструмент остаётся включённым; после подтверждения стрелка пропадает; первый Escape снимает выбор полосы, второй выключает инструмент.
- Автотест: e2e/functional/quarterlyPlan.spec.ts

### TC-128: Заметки роадмапа
- Контур: демо
- Код: features/quarterly-plan/model/quarterNoteTool.ts, features/quarterly-plan/components/QuarterlyPlanNoteChip.tsx, features/quarterly-plan/components/QuarterlyPlanNoteInlineEditor.tsx, features/quarterly-plan/components/QuarterlyPlanNoteFocus.tsx, features/quarterly-plan/components/QuarterlyPlanWeekCells.tsx
- Шаги: включить «Заметка», нажать на неделю строки, ввести текст, подтвердить; открыть заметку, развернуть в режим фокуса, дописать, вернуть на доску, подтвердить; удалить заметку.
- Ожидаемо: после клика по неделе инструмент выключается и на доске открыт лист с курсором; подтверждённая заметка остаётся на доске; дописанное в режиме фокуса возвращается в лист и сохраняется; удалённая заметка пропадает.
- Автотест: e2e/functional/quarterlyPlan.spec.ts

### TC-125: Черновик агента
- Контур: боевой
- Код: features/quarterly-plan/useQuarterlyPlanAgent.ts, features/quarterly-plan/components/QuarterlyPlanAgentIsland.tsx, features/quarterly-plan/components/QuarterlyPlanDraftBar.tsx
- Шаги: агент через MCP предлагает правку плана; на доске принять черновик целиком или по пунктам либо отклонить.
- Ожидаемо: предложенные строки и полосы помечены как черновик; принятые становятся частью плана и попадают в историю версий с меткой «черновик агента»; отклонённые пропадают.
- Автотест: нет — черновик пишет внешний агент через MCP, в фикстурах демо его нет

## 13. Доступность

### TC-130: Фокус с клавиатуры
- Контур: демо
- Код: app/globals.css
- Шаги: перейти по элементам управления клавишей Tab; затем нажать на кнопку мышью.
- Ожидаемо: у элемента в фокусе с клавиатуры видно кольцо (одно на весь продукт, `--ds-focus-ring`, в тёмной теме светлее); после клика мышью кольца нет; у текстовых полей кольца нет — видны каретка и рамка поля.
- Автотест: e2e/functional/keyboardFocus.spec.ts
