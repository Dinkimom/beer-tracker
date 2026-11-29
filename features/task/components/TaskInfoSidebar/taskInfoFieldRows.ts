import type { PlannerTrackerField } from '@/lib/tracker/plannerTrackerFieldOptions';
import type { Task, TaskCustomFieldUser } from '@/types';

import { formatTaskInfoAbsoluteDateTime } from '@/features/task/components/TaskInfoSidebar/taskInfoSidebarFormatters';
import { JIRA_START_DATE_FIELD_NAMES } from '@/lib/issueTrackerProvider/jiraStartDateFieldNames';
import { plannerTrackerFieldName } from '@/lib/tracker/plannerTrackerFieldOptions';

/** Значение строки панели задачи: по виду выбирается отрисовка. */
export type TaskInfoFieldValue =
  | { kind: 'empty' }
  | { kind: 'link'; url: string }
  | { kind: 'priority'; text: string }
  | { kind: 'tags'; tags: string[] }
  | { kind: 'text'; text: string }
  | { kind: 'type'; text: string }
  | { kind: 'users'; users: TaskCustomFieldUser[] };

export interface TaskInfoFieldRow {
  id: string;
  label: string;
  value: TaskInfoFieldValue;
}

export interface TaskInfoDetailLabels {
  assignee: string;
  deadline: string;
  epic: string;
  mergeRequest: string;
  priority: string;
  productTeam: string;
  qaEngineer: string;
  resolution: string;
  sprint: string;
  stage: string;
  start: string;
  storyPoints: string;
  tags: string;
  team: string;
  testPoints: string;
  type: string;
}

const EMPTY: TaskInfoFieldValue = { kind: 'empty' };
const DATE_ONLY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const DATE_TIME_PATTERN = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/;
const URL_PATTERN = /^https?:\/\/\S+$/;

/** Метки Jira: в задаче лежат строкой через запятую, панель показывает их вместе с тегами. */
const LABELS_FIELD_ID = 'labels';

/**
 * Поля трекера, которые панель уже показывает сама (теги и метки, очередь, даты, резолюция, спринт),
 * и служебные поля трекера, которые человеку ничего не говорят: счётчики, «КПД» Jira (`workratio`),
 * дата последнего просмотра, категория статуса.
 */
const TRACKER_FIELDS_NOT_LISTED = new Set([
  LABELS_FIELD_ID,
  'closedSprints',
  'commentWithExternalMessageCount',
  'commentWithoutExternalMessageCount',
  'createdAt',
  'creator',
  'favorite',
  'lastViewed',
  'queue',
  'resolution',
  'resolvedAt',
  'sprint',
  'statusCategory',
  'statuscategorychangedate',
  'tags',
  'updatedAt',
  'version',
  'votes',
  'workratio',
]);

/**
 * Типы нестандартных полей Jira, которые в списке не нужны: ранг сортировки доски (`0|i044y4:`),
 * сводка разработки (`{}`), спринт и ссылка на эпик — они уже есть в сведениях и в крошках.
 */
const JIRA_FIELD_TYPES_NOT_LISTED = [
  ':devsummarycf',
  ':gh-epic-link',
  ':gh-lexo-rank',
  ':gh-sprint',
  ':jsw-story-points',
];

/** Оценка в story points — в сведениях; второе поле Jira с тем же смыслом в списке её только двоит. */
const STORY_POINTS_FIELD_NAMES = new Set(['story point estimate', 'story points']);

/** Пустой объект или список, приведённый трекером к строке. */
const EMPTY_STRUCTURE_PATTERN = /^(?:\{\s*\}|\[\s*\])$/;

/** Что блок «Поля трекера» пропускает как дубль сведений: поля оценок из интеграции и дата начала. */
interface TaskInfoTrackerFieldDuplicates {
  /** Id полей трекера, из которых берутся Story Points и Test Points. */
  estimateFieldIds?: readonly (string | undefined)[];
  /** У задачи есть дата начала — она уже в сведениях. */
  hasStart?: boolean;
}

function isDuplicateOfDetails(field: PlannerTrackerField, duplicates: TaskInfoTrackerFieldDuplicates): boolean {
  const name = plannerTrackerFieldName(field).toLowerCase();
  if (duplicates.hasStart && JIRA_START_DATE_FIELD_NAMES.has(name)) {
    return true;
  }
  return STORY_POINTS_FIELD_NAMES.has(name) || (duplicates.estimateFieldIds ?? []).includes(field.id.trim());
}

function isListedTrackerField(field: PlannerTrackerField, value: string | undefined): value is string {
  if (!value || EMPTY_STRUCTURE_PATTERN.test(value.trim()) || TRACKER_FIELDS_NOT_LISTED.has(field.id.trim())) {
    return false;
  }
  const type = field.schemaCustom ?? '';
  return !JIRA_FIELD_TYPES_NOT_LISTED.some((suffix) => type.endsWith(suffix));
}

/** Теги трекера и метки Jira одним списком, без повторов. */
function taskInfoTags(task: Task): string[] {
  const labels = (task.customFieldValues?.[LABELS_FIELD_ID] ?? '').split(',').map((label) => label.trim());
  return [...new Set([...(task.trackerTags ?? []), ...labels])].filter(Boolean);
}

function text(value: string | undefined): TaskInfoFieldValue {
  const trimmed = value?.trim();
  return trimmed ? { kind: 'text', text: trimmed } : EMPTY;
}

function points(value: number | undefined): TaskInfoFieldValue {
  return value != null && value > 0 ? { kind: 'text', text: String(value) } : EMPTY;
}

function user(id: string | undefined, name: string | undefined): TaskInfoFieldValue {
  const shownName = name?.trim() || id?.trim();
  if (!shownName) {
    return EMPTY;
  }
  return { kind: 'users', users: [{ id: id?.trim() || shownName, name: shownName }] };
}

/** `2026-11-26` → «26 ноя 2026», в тон датам ленты («13 окт, 11:30»). Без времени — часовой пояс день не сдвигает. */
export function formatTaskInfoDate(value: string, locale: string): string {
  const date = new Date(`${value}T00:00:00Z`);
  if (Number.isNaN(date.getTime())) {
    return value;
  }
  const parts = new Intl.DateTimeFormat(locale, {
    day: 'numeric',
    month: 'short',
    timeZone: 'UTC',
    year: 'numeric',
  }).formatToParts(date);
  const part = (type: string) => parts.find((item) => item.type === type)?.value ?? '';
  return `${part('day')} ${part('month').replace(/\./g, '')} ${part('year')}`;
}

function dateValue(value: string | undefined, locale: string): TaskInfoFieldValue {
  const trimmed = value?.trim();
  if (!trimmed) {
    return EMPTY;
  }
  const dateOnly = trimmed.slice(0, 10);
  return { kind: 'text', text: DATE_ONLY_PATTERN.test(dateOnly) ? formatTaskInfoDate(dateOnly, locale) : trimmed };
}

/** Строка поля трекера: ссылка, дата или текст как есть. */
export function taskInfoTrackerFieldValue(value: string, locale: string): TaskInfoFieldValue {
  const trimmed = value.trim();
  if (URL_PATTERN.test(trimmed)) {
    return { kind: 'link', url: trimmed };
  }
  if (DATE_ONLY_PATTERN.test(trimmed)) {
    return { kind: 'text', text: formatTaskInfoDate(trimmed, locale) };
  }
  if (DATE_TIME_PATTERN.test(trimmed)) {
    const date = new Date(trimmed);
    if (!Number.isNaN(date.getTime())) {
      return { kind: 'text', text: formatTaskInfoAbsoluteDateTime(date, locale) };
    }
  }
  return { kind: 'text', text: trimmed };
}

function optionalRows(task: Task, labels: TaskInfoDetailLabels, locale: string): TaskInfoFieldRow[] {
  const sprints = (task.sprints ?? []).map((sprint) => sprint.display.trim()).filter(Boolean);
  const epic = task.epic && task.epic.key !== task.parent?.key ? task.epic.display : undefined;
  const mergeRequest = (task.mergeRequestLink ?? task.MergeRequestLink)?.trim();
  const tags = taskInfoTags(task);
  const rows: TaskInfoFieldRow[] = [
    { id: 'sprint', label: labels.sprint, value: text(sprints.join(', ')) },
    { id: 'start', label: labels.start, value: dateValue(task.start, locale) },
    { id: 'epic', label: labels.epic, value: text(epic) },
    {
      id: 'tags',
      label: labels.tags,
      value: tags.length > 0 ? { kind: 'tags', tags } : EMPTY,
    },
    { id: 'team', label: labels.team, value: text(task.functionalTeam) },
    { id: 'productTeam', label: labels.productTeam, value: text(task.productTeam?.join(', ')) },
    { id: 'stage', label: labels.stage, value: text(task.stage) },
    { id: 'resolution', label: labels.resolution, value: text(task.resolution) },
    {
      id: 'mergeRequest',
      label: labels.mergeRequest,
      value: mergeRequest && URL_PATTERN.test(mergeRequest) ? { kind: 'link', url: mergeRequest } : text(mergeRequest),
    },
  ];
  return rows.filter((row) => row.value.kind !== 'empty');
}

/**
 * Блок «Сведения»: поля планирования видны всегда, пустые — прочерком (видно, чего задаче не хватает);
 * остальные встроенные поля — только заполненные.
 */
export function buildTaskInfoDetailRows(task: Task, labels: TaskInfoDetailLabels, locale: string): TaskInfoFieldRow[] {
  const typeName = task.type?.trim();
  const priority = task.priority?.trim();
  const testing: TaskInfoFieldRow[] = task.hideTestPointsByIntegration
    ? []
    : [
        { id: 'qaEngineer', label: labels.qaEngineer, value: user(task.qaEngineer, task.qaEngineerName) },
        { id: 'testPoints', label: labels.testPoints, value: points(task.testPoints) },
      ];
  return [
    { id: 'assignee', label: labels.assignee, value: user(task.assignee, task.assigneeName) },
    ...testing.slice(0, 1),
    { id: 'priority', label: labels.priority, value: priority ? { kind: 'priority', text: priority } : EMPTY },
    ...(typeName ? [{ id: 'type', label: labels.type, value: { kind: 'type' as const, text: typeName } }] : []),
    { id: 'storyPoints', label: labels.storyPoints, value: points(task.storyPoints) },
    ...testing.slice(1),
    { id: 'deadline', label: labels.deadline, value: dateValue(task.deadline, locale) },
    ...optionalRows(task, labels, locale),
  ];
}

/**
 * Блок «Поля трекера»: заполненные поля задачи, которые есть в каталоге полей трекера.
 * Без записи в каталоге у поля нет названия; служебные поля и дубли сведений пропускаются.
 */
export function buildTaskInfoTrackerFieldRows(
  task: Pick<Task, 'customFieldUsers' | 'customFieldValues'>,
  catalog: readonly PlannerTrackerField[],
  locale: string,
  duplicates: TaskInfoTrackerFieldDuplicates = {}
): TaskInfoFieldRow[] {
  const values = task.customFieldValues ?? {};
  const rows: TaskInfoFieldRow[] = [];
  for (const field of catalog) {
    const id = field.id.trim();
    const value = values[id];
    if (!isListedTrackerField(field, value) || isDuplicateOfDetails(field, duplicates)) {
      continue;
    }
    const users = task.customFieldUsers?.[id];
    rows.push({
      id,
      label: plannerTrackerFieldName(field),
      value: users && users.length > 0 ? { kind: 'users', users } : taskInfoTrackerFieldValue(value, locale),
    });
  }
  return rows.sort((left, right) => left.label.localeCompare(right.label, locale));
}
