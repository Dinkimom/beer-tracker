import { TRACKER_OAUTH_LOCAL_STORAGE_KEY } from '@/lib/trackerTokenStorage';

export const STORAGE_KEYS = {
  POSITIONS: 'beer-tracker-task-positions',
  LINKS: 'beer-tracker-task-links',
  SIDEBAR_OPEN: 'beer-tracker-sidebar-open',
  SIDEBAR_WIDTH: 'beer-tracker-sidebar-width',
  /** Ширина правого сайдера «Информация о задаче» */
  TASK_INFO_SIDEBAR_WIDTH: 'beer-tracker-task-info-sidebar-width',
  /** Ширина правого сайдера уведомлений */
  NOTIFICATIONS_SIDEBAR_WIDTH: 'beer-tracker-notifications-sidebar-width',
  COMMENTS: 'beer-tracker-comments',
  SIDEBAR_GROUP_BY: 'beer-tracker-sidebar-group-by',
  SIDEBAR_STATUS_FILTER: 'beer-tracker-sidebar-status-filter',
  DEVELOPERS_SORT: 'beer-tracker-developers-sort',
  DEVELOPERS_HIDDEN: 'beer-tracker-developers-hidden',
  DEVELOPERS_ORDER: 'beer-tracker-developers-order',
  SELECTED_SPRINT: 'beer-tracker-selected-sprint',
  SELECTED_BOARD: 'beer-tracker-selected-board',
  THEME: 'beer-tracker-theme',
  LANGUAGE: 'beer-tracker-language',
  CHRISTMAS_THEME: 'beer-tracker-christmas-theme',
  /** Звать локальный мост к Claude CLI (`pnpm agent-bridge`), когда сессия ждёт агента */
  AGENT_BRIDGE_ENABLED: 'beer-tracker-agent-bridge-enabled',
  TRACKER_TOKEN: TRACKER_OAUTH_LOCAL_STORAGE_KEY,
  SWIMLANE_LINKS_VISIBLE: 'beer-tracker-swimlane-links-visible',
  /** Какие связи свимлейна видны без наведения (all / important / hover) */
  SWIMLANE_LINKS_IDLE_MODE: 'beer-tracker-swimlane-links-idle-mode',
  /** Таймлайн факта «В работе» под строкой свимлейна (независимо от факта в занятости) */
  SWIMLANE_FACT_TIMELINE_VISIBLE: 'beer-tracker-swimlane-fact-timeline-visible',
  /** Текстовые стикеры на свимлейне */
  SWIMLANE_NOTES_VISIBLE: 'beer-tracker-swimlane-notes-visible',
  /** Последний цвет стикера для инструмента «Заметка» */
  SWIMLANE_STICKY_NOTE_COLOR: 'beer-tracker-swimlane-sticky-note-color',
  /** Фотокарточки на свимлейне */
  SWIMLANE_IMAGES_VISIBLE: 'beer-tracker-swimlane-images-visible',
  /** Закреплённые строки свимлейна (id исполнителей, включая общую строку) */
  SWIMLANE_PINNED_ROW_IDS: 'beer-tracker-swimlane-pinned-row-ids',
  /** Заранее заложенное число слоёв карточек в строке свимлейна (per sprint, JSON assigneeId→layers) */
  SWIMLANE_ROW_RESERVED_LAYERS: 'beer-tracker-swimlane-row-reserved-layers',
  LINKS_DIM_ON_HOVER: 'beer-tracker-links-dim-on-hover',
  BOARD_VIEW_MODE: 'beer-tracker-board-view-mode',
  /** Масштаб свимлейна (Ctrl/⌘ + колесо), число 0.5–1.5 */
  PLANNER_ZOOM: 'beer-tracker-planner-zoom',
  /** Где остановилась прокрутка свимлейна в каждом спринте (JSON sprintId → позиция в единицах доски) */
  BOARD_SCROLL_POSITIONS: 'beer-tracker-board-scroll-positions',
  PARTICIPANTS_COLUMN_WIDTH: 'beer-tracker-participants-column-width',
  /** Ширина левой колонки свимлейна «по фичам» — отдельно от колонки исполнителей */
  FEATURE_COLUMN_WIDTH: 'beer-tracker-feature-column-width',
  /** Ширина колонки направлений и эпиков на квартальном плане */
  QUARTER_LEFT_COLUMN_WIDTH: 'beer-tracker-quarter-left-column-width',
  QUARTER_HISTORY_SIDEBAR_WIDTH: 'beer-tracker-quarter-history-sidebar-width',
  QUARTER_HIDE_DONE: 'beer-tracker-quarter-hide-done',
  QUARTER_DETAIL_LEVEL: 'beer-tracker-quarter-detail-level',
  QUARTER_NOTES_VISIBLE: 'beer-tracker-quarter-notes-visible',
  EXPERIMENTAL_FEATURES: 'beer-tracker-experimental-features',
  /** Показывать эмодзи праздников в шапке с датами (занятость, свимлейны) */
  SHOW_HOLIDAYS: 'beer-tracker-show-holidays',
  /** Гороскоп релизов в шапке планера и дата рождения для знака */
  RELEASE_HOROSCOPE_ENABLED: 'beer-tracker-release-horoscope-enabled',
  RELEASE_HOROSCOPE_BIRTHDATE: 'beer-tracker-release-horoscope-birthdate',
  /** Страна календаря нерабочих дней (ISO 3166-1 alpha-2) */
  HOLIDAY_COUNTRY: 'beer-tracker-holiday-country',
  OCCUPANCY_ASSIGNEE_FILTER: 'beer-tracker-occupancy-assignee-filter',
  /**
   * Масштаб таймлайна занятости: полный — ~неделя во вьюпорте, остальное горизонтальным скроллом;
   * компактный — весь спринт (10 рабочих дней) по ширине экрана.
   */
  SWIMLANE_CARD_FIELDS: 'beer-tracker-swimlane-card-fields',
  /** Раскладка слотов карточки свимлейна. null — следовать галочкам полей. */
  SWIMLANE_CARD_SLOT_LAYOUT: 'beer-tracker-swimlane-card-slot-layout',
  /** Раскладка слотов карточки канбана. null — раскладка канбана по умолчанию. */
  KANBAN_CARD_SLOT_LAYOUT: 'beer-tracker-kanban-card-slot-layout',
  /**
   * Упаковка бейзлайна просрочки: compact | noOverlap.
   * Тот же ключ, что раньше был boolean «показывать просрочку».
   */
  SWIMLANE_BASELINE_LAYOUT_MODE: 'beer-tracker-swimlane-overdue-visible',
  /** Автосортировка карточек в строках свимлейна; выключена — ручные слои. */
  SWIMLANE_AUTO_ARRANGE: 'beer-tracker-swimlane-auto-arrange',
  KANBAN_GROUP_BY: 'beer-tracker-kanban-group-by',
  SIDEBAR_TABS: 'beer-tracker-sidebar-tabs',
  /** Глобальные настройки синхронизации данных с трекером */
  DATA_SYNC_ESTIMATES: 'beer-tracker-data-sync-estimates',
  DATA_SYNC_ASSIGNEES: 'beer-tracker-data-sync-assignees',
  /** Раскраска фаз занятости и карточек на доске: по статусу или монохром (как бэклог) */
  PLANNING_PHASE_CARD_COLOR_SCHEME: 'beer-tracker-planning-phase-card-color-scheme',
  /** Закрытый истёкший таймер планера (префикс + id спринта) */
  SPRINT_TIMER_DISMISSED_FINISHED_PREFIX: 'beer-tracker-sprint-timer-dismissed',
  /** Тур планера и одноразовые подсказки (JSON) */
  PLANNER_ONBOARDING: 'beer-tracker-planner-onboarding',
  /** Локальная доска ретро по спринтам */
  RETRO_BOARDS: 'beer-tracker-retro-boards',
  /** Правая панель показателей на странице ретро */
  RETRO_METRICS_OPEN: 'beer-tracker-retro-metrics-open',
  RETRO_METRICS_WIDTH: 'beer-tracker-retro-metrics-width',
} as const;
