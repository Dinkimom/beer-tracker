import type { DiagramGraph } from '@/lib/comments/excalidrawSceneGraph';
import type { StickyNoteColor } from '@/lib/comments/stickyNoteColor';
import type { AgentReactionView } from '@/lib/comments/stickyNoteReaction';
import type { DomainRole, Platform } from '@/lib/roles/catalog';
import type { SprintGoalPlanRow } from '@/lib/sprintGoals/sprintGoalPlanRow';
import type { FeatureLanesDocument } from '@/lib/sprints/featureLanesDocument';
import type { BoardAvailabilityEventType } from '@/types/quarterly';

export const SPRINT_CONTEXT_SCHEMA_VERSION = 2 as const;

interface SprintContextPositionSegment {
  duration: number;
  startDay: number;
  startPart: number;
}

export interface SprintContextPlanVsActual {
  actualParts: number;
  /** Best-effort: closed sprint and issue unfinished or missing from sprint board. */
  carriedOver?: boolean;
  planParts: number;
  slippedParts: number;
}

/**
 * Задача по плану доски относительно сегодня (meta.today): scheduled — окно впереди, due_today —
 * начинается сегодня, in_window — началась раньше и идёт сейчас, overdue — окно кончилось, задача
 * не сделана, done — сделана.
 */
export interface SprintContextPositionSchedule {
  /** Не начата, а по плану идёт уже столько рабочих дней (только in_window / overdue). */
  notStartedForDays?: number;
  /** Частей плана с начала сегодняшнего дня до конца окна. */
  partsLeft: number;
  state: 'done' | 'due_today' | 'in_window' | 'overdue' | 'scheduled';
}

/** Сегодня на сетке спринта. */
export interface SprintContextToday {
  /** YYYY-MM-DD (UTC, как meta.calendarDays). */
  date: string;
  /** Индекс рабочего дня; null — выходной или вне окна спринта. */
  day: number | null;
  relation: 'after_sprint' | 'before_sprint' | 'in_sprint';
}

interface SprintContextSprintHistoryItem {
  name: string;
  sprintId: string;
}

export interface SprintContextPosition {
  assigneeEmail?: string | null;
  assigneeId: string;
  assigneeName?: string | null;
  createdAt?: string | null;
  duration: number;
  /**
   * false — карточка лежит на доске этого спринта, но в трекере задачи в нём нет (перенесли в другой
   * спринт, а карточка осталась): это не работа спринта. Нет поля — задача в спринте или трекер не ответил.
   */
  inTrackerSprint?: false;
  isQa: boolean;
  issueType?: string | null;
  /** Метки задачи в трекере (Jira labels, теги Трекера); нет меток — поля нет. */
  labels?: string[];
  parentKey?: string | null;
  plannedDuration: number | null;
  plannedStartDay: number | null;
  plannedStartPart: number | null;
  planVsActual?: SprintContextPlanVsActual;
  priority?: string | null;
  /** Ожидаемое состояние по плану на сегодня; нет поля — нет дат спринта. */
  schedule?: SprintContextPositionSchedule;
  segments?: SprintContextPositionSegment[];
  /** Soft from tracker: sprints the issue belongs/belonged to (current + closed). */
  sprintHistory?: SprintContextSprintHistoryItem[];
  startDay: number;
  startPart: number;
  /** Tracker status key (e.g. inProgress / closed). */
  status?: string | null;
  /**
   * Planning category: not-started | in-progress | paused | done
   * (value for not-started matches TaskStatus backlog bucket).
   * Prefer for “in work” filters — uses status-name heuristics
   * (e.g. Ready for development → not-started) over raw Jira statusCategory.
   */
  statusCategory?: string | null;
  statusDisplay?: string | null;
  /** Raw tracker status category (Jira: new / inProgress / done). */
  statusType?: string | null;
  /** Оценка разработки, как на доске (поле из настроек интеграции); null — оценки нет. */
  storyPoints?: number | null;
  summary?: string | null;
  taskId: string;
  /** Оценка тестирования, как на доске. */
  testPoints?: number | null;
}

interface SprintContextNoteParent {
  display: string;
  id: string;
  key: string;
  self?: string;
}

export interface SprintContextNote {
  assigneeId: string;
  assigneeName?: string | null;
  authorName: string | null;
  /** Sticky color as rendered (text notes only; unset color renders yellow). */
  color?: StickyNoteColor;
  day: number | null;
  /** Схема: фигуры с подписями и стрелки между ними; только если на схеме есть привязанные стрелки. */
  diagramGraph?: DiagramGraph;
  diagramText?: string[];
  /** Card height on the swimlane in rows (1 = one task card). */
  height: number;
  id: string;
  kind: 'diagram' | 'image' | 'text' | 'widget';
  parent?: SprintContextNoteParent;
  part: number | null;
  pendingApproval?: boolean;
  /** Кто какой emoji поставил на заметку (только если реакции есть); ✅ — отметили сделанным. */
  reactions?: AgentReactionView[];
  /** Черновик — не новая заметка, а правка (update) или удаление (delete) заметки replacesNoteId. */
  replaceAction?: 'delete' | 'update';
  replacesNoteId?: string;
  /** Board card id for upsertLink (`comment:{id}`). */
  taskId?: string;
  text: string;
  updatedAt?: string | null;
  updatedBy?: string | null;
  /** Optimistic concurrency token for updateNote.ifVersion. */
  version?: number;
  /** Card length on the timeline in parts (same unit as position duration). */
  width: number;
}

export interface SprintContextTaskLink {
  fromAnchor: string | null;
  fromTaskId: string;
  id: string;
  toAnchor: string | null;
  toTaskId: string;
}

/** Другая сторона зависимости задачи спринта. */
export interface SprintContextDependencyTarget {
  assigneeName?: string;
  /** null — статус неизвестен (трекер не ответил). */
  done: boolean | null;
  inThisSprint: boolean;
  /** Своя фраза трекера для связи без канонического типа («has to be done after»). */
  label?: string;
  /** Последний рабочий день карточки на доске (этого или другого спринта), YYYY-MM-DD. */
  plannedEnd?: string;
  plannedStart?: string;
  /**
   * Только у незакрытой задачи, которую ждут: not_planned — её нет ни на одной доске,
   * ends_after_start — по плану кончается в день начала ждущей задачи или позже.
   */
  risk?: 'ends_after_start' | 'not_planned';
  /** Спринт трекера, где задача сейчас (только для задач вне этого спринта). */
  sprint?: { name: string; sprintId: number; status?: string };
  statusCategory?: string;
  summary?: string;
  taskId: string;
  /** Откуда связь: tracker — связь в трекере, board — стрелка на доске. */
  via: Array<'board' | 'tracker'>;
}

export interface SprintContextTaskDependencies {
  /** Задачи, которые ждут эту. */
  blocks: SprintContextDependencyTarget[];
  /** Связаны без порядка (relates и свои фразы трекера). */
  relates: SprintContextDependencyTarget[];
  taskId: string;
  /** Что эта задача ждёт. */
  waitsFor: SprintContextDependencyTarget[];
}

export interface SprintContextDependencies {
  /** Только задачи, у которых есть связи. */
  tasks: SprintContextTaskDependencies[];
  /** Задачи спринта, которые ждут незакрытое вне спринта. */
  waitingOutside: Array<{ taskId: string; waitsFor: string[] }>;
  warnings?: string[];
}

/** Задача соседнего спринта в сводке по людям. */
export interface SprintContextNeighbourTask {
  done: boolean | null;
  /** Карточка стоит на доске соседнего спринта (иначе задача только в трекере, без дат). */
  onBoard: boolean;
  /** Частей плана с начала сегодняшнего дня (только у карточек). */
  partsLeft?: number;
  plannedEnd?: string;
  plannedStart?: string;
  /** Состояние по плану на сегодня, как positions[].schedule.state. */
  state?: SprintContextPositionSchedule['state'];
  statusCategory?: string;
  summary?: string;
  taskId: string;
}

export interface SprintContextNeighbourPerson {
  /** null — задачи без исполнителя. */
  assigneeId: string | null;
  assigneeName?: string;
  /** Сумма частей: у предыдущего спринта — оставшихся (partsLeft), у следующего — запланированных. */
  parts: number;
  tasks: SprintContextNeighbourTask[];
}

/** Соседний спринт той же доски, сведённый по людям. */
export interface SprintContextNeighbourSprint {
  endDate: string;
  name: string;
  people: SprintContextNeighbourPerson[];
  sprintId: number;
  startDate: string;
  status: string;
}

export interface SprintContextGoalItem {
  done: boolean;
  id: string;
  /** Строка квартального плана цели (QG5); цель с привязкой видна в этой строке на доске квартала (QG8). */
  planRow?: SprintGoalPlanRow;
  text: string;
}

interface SprintContextGoals {
  delivery: SprintContextGoalItem[];
  discovery: SprintContextGoalItem[];
}

export interface SprintContextAvailabilityEvent {
  endDate: string;
  eventType: BoardAvailabilityEventType;
  id: string;
  memberId: string;
  memberName: string;
  startDate: string;
}

interface SprintContextSprintWindow {
  endDate: string;
  name?: string;
  startDate: string;
  status?: string;
}

export interface SprintContextCalendarDay {
  date: string;
  day: number;
}

/** Saturday or Sunday inside the sprint window. These dates have no planner day index. */
export interface SprintContextWeekendDay {
  date: string;
  weekday: 'saturday' | 'sunday';
}

/**
 * Public / production-calendar non-working weekday inside the sprint window.
 * Keeps the same planner day index as meta.calendarDays (do not drop the column).
 */
export interface SprintContextHolidayDay {
  date: string;
  day: number;
}

export interface SprintContextAgendaItem {
  assigneeId: string;
  assigneeName?: string | null;
  date?: string;
  day: number;
  duration: number;
  isQa: boolean;
  part: number;
  summary?: string | null;
  taskId: string;
}

interface SprintContextMeta {
  boardId?: number;
  /** Версия раскладки всей доски (без фильтров запроса): см. `sprintBoardVersion`. */
  boardVersion?: string;
  calendarDays?: SprintContextCalendarDay[];
  featureId?: string;
  /** ISO country used for holidayDays / capacity (organizations.settings.planner.holidayCountry). */
  holidayCountry?: string;
  /**
   * Non-working weekdays (public holidays / production-calendar transfers).
   * Same day index as calendarDays; capacity treats them as unavailable for everyone.
   */
  holidayDays?: SprintContextHolidayDay[];
  legend: {
    day: string;
    note: string;
    part: string;
  };
  organizationId: string;
  /** Org planner grid: timeslots per working day (2–4). Capacity and part indices use this. */
  partsPerDay: number;
  schemaVersion: typeof SPRINT_CONTEXT_SCHEMA_VERSION;
  sprintId: number;
  sprintWindow?: SprintContextSprintWindow;
  today?: SprintContextToday;
  warnings?: string[];
  /** Sat/Sun inside the sprint window. No day index — do not place positions on these dates. */
  weekendDays?: SprintContextWeekendDay[];
}

export interface SprintContextCapacityOverlap {
  cell: { day: number; part: number };
  date?: string;
  taskIds: string[];
}

export interface SprintContextCapacityPersonDay {
  date?: string;
  day: number;
  /** Человек дежурит: капасити не уменьшается, работа в этот день — риск (A2). */
  duty?: boolean;
  loadParts: number;
  maxParts: number;
  unavailable?: boolean;
}

export interface SprintContextCapacityPerson {
  assigneeId: string;
  assigneeName?: string | null;
  days: SprintContextCapacityPersonDay[];
  gaps: Array<{ date?: string; day: number; part: number }>;
  overlaps: SprintContextCapacityOverlap[];
  /** Платформы разработчика (web/back), если role=developer. */
  platforms?: Platform[];
  /** Доменная роль из team_members.role_slug. */
  role?: DomainRole;
  roleTitle?: string | null;
  totalLoadParts: number;
  totalMaxParts: number;
}

/** День, когда человек дежурит и при этом в него стоит работа: риск, не перегрузка (A2). */
interface SprintContextCapacityDutyRisk {
  assigneeId: string;
  assigneeName?: string | null;
  date?: string;
  day: number;
  loadParts: number;
}

export interface SprintContextCapacityReport {
  dutyRisks: SprintContextCapacityDutyRisk[];
  overloaded: Array<{
    assigneeId: string;
    assigneeName?: string | null;
    date?: string;
    day: number;
    loadParts: number;
    role?: DomainRole;
    roleTitle?: string | null;
  }>;
  people: SprintContextCapacityPerson[];
  summary: string;
}

/** Участник команды доски спринта (roster), с ролью из team_members. */
export interface SprintContextTeamMember {
  assigneeId: string;
  assigneeName: string;
  email?: string | null;
  platforms?: Platform[];
  role: DomainRole;
  roleTitle?: string | null;
  staffUid?: string;
}

/**
 * Где доска рисует задачу без сохранённой позиции. Человек видит эту карточку на свимлейне,
 * капасити её считает; в `positions` её нет, пока задачу не поставили в план (upsertPosition).
 */
export interface SprintContextBoardCard {
  /** Дорожка: исполнитель задачи в трекере, без него — тестировщик. */
  assigneeId: string;
  assigneeName?: string | null;
  duration: number;
  /** Последний рабочий день карточки, YYYY-MM-DD. */
  endDate?: string;
  /** tracker_dates — по датам начала и срока задачи в трекере (docs/BUSINESS_RULES.md, S7). */
  source: 'tracker_dates';
  startDate?: string;
  startDay: number;
  startPart: number;
}

/** Задача спринта в трекере без позиции на доске (бэклог спринта в планере). */
export interface SprintContextUnplannedTask {
  /**
   * Id пользователя трекера. Совпадает с positions[].assigneeId / teamMembers, только если карточка
   * сотрудника привязана к трекеру; иначе на доске человек — staff:uuid (см. warning unplanned_assignee_not_on_board).
   */
  assigneeId?: string | null;
  assigneeName?: string | null;
  /**
   * Задача стоит на доске без позиции — по датам трекера. Нет поля — на доске её нет, она в бэклоге спринта.
   */
  boardCard?: SprintContextBoardCard;
  /** Срок задачи в трекере, YYYY-MM-DD. */
  deadline?: string;
  issueType?: string | null;
  /** Метки задачи в трекере; нет меток — поля нет. */
  labels?: string[];
  parentKey?: string | null;
  priority?: string | null;
  qaEngineerName?: string | null;
  /** Дата начала задачи в трекере, YYYY-MM-DD. */
  start?: string;
  status?: string | null;
  statusCategory?: string | null;
  statusDisplay?: string | null;
  storyPoints?: number | null;
  summary: string;
  taskId: string;
  testPoints?: number | null;
}

export interface SprintContextPayload {
  agenda: SprintContextAgendaItem[];
  availability: SprintContextAvailabilityEvent[];
  capacity?: SprintContextCapacityReport;
  featureLanes: FeatureLanesDocument | null;
  meta: SprintContextMeta;
  notes: SprintContextNote[];
  positions: SprintContextPosition[];
  sprintGoals: SprintContextGoals;
  taskLinks: SprintContextTaskLink[];
  /** Состав команды доски (meta.boardId) с ролями; пусто если board неизвестен. */
  teamMembers?: SprintContextTeamMember[];
  /** Задачи спринта из трекера, которых нет в positions; без трекера поля нет. */
  unplannedTasks?: SprintContextUnplannedTask[];
}

export interface SprintContextSoftMeta {
  boardId?: number;
  sprintWindow?: SprintContextSprintWindow;
  warnings?: string[];
}
