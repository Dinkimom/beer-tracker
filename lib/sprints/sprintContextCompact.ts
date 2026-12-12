import type {
  SprintContextCapacityPerson,
  SprintContextNote,
  SprintContextPayload,
  SprintContextPosition,
  SprintContextUnplannedTask,
} from '@/lib/sprints/sprintContextTypes';

import { expandPositionOccupiedCells } from '@/lib/sprints/sprintContextCapacity';

/**
 * Компактный вид контекста спринта для агента (`get_sprint_context view=compact`): одна строка на
 * карточку, человека, заметку и цель. Полный контекст доски на 40 карточек — больше 100 тысяч
 * символов и в ответ инструмента не помещается; здесь то же, что нужно для раскладки, без agenda,
 * легенды, сетки капасити по дням и геометрии заметок.
 */

const COLUMNS = {
  backlog:
    'assignee (tracker) | key | place: backlog, or d<day>p<part> date +<parts> → last day when the planner draws the issue by its tracker dates (it has no saved position) | SP[/TP] | statusCategory (tracker status) | labels | tracker start..deadline | summary',
  cards:
    'assignee | key | start: d<day>p<part> date | +<parts> → last day | SP[/TP] | statusCategory (tracker status) | labels | flags | summary. ' +
    'flags: qa; hidden (the tracker has the issue in another sprint: the planner hides the card, capacity ignores it); overdue / in_window / due_today / done (plan state today); not started <n>d; split d<day>p<part>+<parts>,… (segments)',
  goals: 'type | open or done | text | id | planRow year/quarter/rowId when linked',
  links: 'fromTaskId → toTaskId | link id',
  notes: 'assignee | note id | d<day>p<part> | width in parts | kind | flags (draft, done) | text (clipped)',
  people:
    'name | assigneeId for ops | role | load: busy/available parts | overlaps: date p<part>: keys | away: dates | duty: dates. ' +
    'Counted over the board as the person sees it (cards + backlog rows with a place). Free cells per day: get_sprint_capacity',
} as const;

/** Поля доски, которые компактный вид пересказывает строками; остальное проходит как есть. */
const BOARD_KEYS: ReadonlySet<string> = new Set([
  'agenda',
  'availability',
  'capacity',
  'featureLanes',
  'meta',
  'notes',
  'positions',
  'sprintGoals',
  'taskLinks',
  'teamMembers',
  'unplannedTasks',
]);

const EMPTY = '-';
const SUMMARY_MAX = 90;
const NOTE_TEXT_MAX = 140;

function clip(text: string | null | undefined, max: number): string {
  const flat = (text ?? '').replace(/\s+/g, ' ').trim();
  if (!flat) {
    return EMPTY;
  }
  return flat.length <= max ? flat : `${flat.slice(0, max - 1)}…`;
}

function line(parts: ReadonlyArray<string | null | undefined>): string {
  return parts.map((part) => part?.trim() || EMPTY).join(' | ');
}

function pointsCell(storyPoints: number | null | undefined, testPoints: number | null | undefined): string {
  if (storyPoints == null && testPoints == null) {
    return 'SP -';
  }
  return testPoints == null ? `SP ${storyPoints}` : `SP ${storyPoints ?? EMPTY}/TP ${testPoints}`;
}

function statusCell(statusCategory: string | null | undefined, statusDisplay: string | null | undefined): string {
  if (!statusCategory) {
    return statusDisplay ?? EMPTY;
  }
  return statusDisplay ? `${statusCategory} (${statusDisplay})` : statusCategory;
}

function labelsCell(labels: readonly string[] | undefined): string {
  return labels && labels.length > 0 ? `labels: ${labels.join(', ')}` : EMPTY;
}

interface Grid {
  dates: ReadonlyMap<number, string>;
  partsPerDay: number;
}

function startCell(grid: Grid, startDay: number, startPart: number): string {
  const cell = `d${startDay}p${startPart}`;
  const date = grid.dates.get(startDay);
  return date ? `${cell} ${date}` : cell;
}

function lengthCell(
  grid: Grid,
  position: Pick<SprintContextPosition, 'duration' | 'segments' | 'startDay' | 'startPart'>
): string {
  const cells = expandPositionOccupiedCells(position, grid.partsPerDay);
  const last = cells[cells.length - 1];
  const lastDate = last ? grid.dates.get(last.day) : undefined;
  const length = `+${cells.length}`;
  return lastDate ? `${length} → ${lastDate}` : length;
}

function positionFlags(position: SprintContextPosition): string {
  const flags: string[] = [];
  if (position.isQa) {
    flags.push('qa');
  }
  if (position.inTrackerSprint === false) {
    flags.push('hidden');
  }
  const state = position.schedule?.state;
  if (state && state !== 'scheduled') {
    flags.push(state);
  }
  if (position.schedule?.notStartedForDays) {
    flags.push(`not started ${position.schedule.notStartedForDays}d`);
  }
  if (position.segments && position.segments.length > 1) {
    const segments = position.segments.map((segment) => `d${segment.startDay}p${segment.startPart}+${segment.duration}`);
    flags.push(`split ${segments.join(',')}`);
  }
  return flags.join(', ');
}

function cardLine(position: SprintContextPosition, grid: Grid): string {
  return line([
    position.assigneeName ?? position.assigneeId,
    position.taskId,
    startCell(grid, position.startDay, position.startPart),
    lengthCell(grid, position),
    pointsCell(position.storyPoints, position.testPoints),
    statusCell(position.statusCategory, position.statusDisplay),
    labelsCell(position.labels),
    positionFlags(position),
    clip(position.summary, SUMMARY_MAX),
  ]);
}

function backlogPlace(task: SprintContextUnplannedTask, grid: Grid): string {
  const card = task.boardCard;
  if (!card) {
    return 'backlog';
  }
  return `${startCell(grid, card.startDay, card.startPart)} ${lengthCell(grid, card)}`;
}

function trackerDatesCell(task: SprintContextUnplannedTask): string {
  return task.start || task.deadline ? `${task.start ?? ''}..${task.deadline ?? ''}` : EMPTY;
}

function backlogLine(task: SprintContextUnplannedTask, grid: Grid): string {
  return line([
    task.assigneeName ?? task.assigneeId,
    task.taskId,
    backlogPlace(task, grid),
    pointsCell(task.storyPoints, task.testPoints),
    statusCell(task.statusCategory, task.statusDisplay),
    labelsCell(task.labels),
    trackerDatesCell(task),
    clip(task.summary, SUMMARY_MAX),
  ]);
}

function overlapsCell(person: SprintContextCapacityPerson | undefined): string {
  if (!person || person.overlaps.length === 0) {
    return EMPTY;
  }
  const cells = person.overlaps.map((overlap) => {
    const day = overlap.date ?? `d${overlap.cell.day}`;
    return `${day} p${overlap.cell.part}: ${overlap.taskIds.join('+')}`;
  });
  return `overlaps: ${cells.join('; ')}`;
}

function daysCell(label: string, person: SprintContextCapacityPerson | undefined, flag: 'duty' | 'unavailable'): string {
  const dates = (person?.days ?? []).filter((day) => day[flag]).map((day) => day.date ?? `d${day.day}`);
  return dates.length > 0 ? `${label}: ${dates.join(', ')}` : EMPTY;
}

function roleCell(role: string | undefined, platforms: readonly string[] | undefined): string {
  if (!role) {
    return EMPTY;
  }
  return platforms && platforms.length > 0 ? `${role} (${platforms.join(', ')})` : role;
}

/** Люди доски: состав команды и все, у кого есть карточки. */
function peopleLines(payload: SprintContextPayload): string[] {
  const capacityById = new Map((payload.capacity?.people ?? []).map((person) => [person.assigneeId, person]));
  const rows = new Map<string, { name: string; platforms?: readonly string[]; role?: string }>();
  for (const member of payload.teamMembers ?? []) {
    rows.set(member.assigneeId, { name: member.assigneeName, platforms: member.platforms, role: member.role });
  }
  for (const person of capacityById.values()) {
    if (!rows.has(person.assigneeId)) {
      rows.set(person.assigneeId, { name: person.assigneeName ?? person.assigneeId, platforms: person.platforms, role: person.role });
    }
  }
  return [...rows.entries()].map(([assigneeId, row]) => {
    const person = capacityById.get(assigneeId);
    return line([
      row.name,
      assigneeId,
      roleCell(row.role, row.platforms),
      person ? `load: ${person.totalLoadParts}/${person.totalMaxParts}` : 'load: 0',
      overlapsCell(person),
      daysCell('away', person, 'unavailable'),
      daysCell('duty', person, 'duty'),
    ]);
  });
}

function noteFlags(note: SprintContextNote): string {
  const flags: string[] = [];
  if (note.pendingApproval) {
    flags.push('draft');
  }
  if (note.reactions?.some((reaction) => reaction.emoji === '✅')) {
    flags.push('done');
  }
  return flags.join(', ');
}

function noteLine(note: SprintContextNote): string {
  const text = note.kind === 'diagram' ? (note.diagramText ?? []).join(' · ') : note.text;
  return line([
    note.assigneeName ?? note.assigneeId,
    note.id,
    note.day == null ? EMPTY : `d${note.day}p${note.part ?? 0}`,
    `w${note.width}`,
    note.kind,
    noteFlags(note),
    clip(text, NOTE_TEXT_MAX),
  ]);
}

function goalLines(goals: SprintContextPayload['sprintGoals']): string[] {
  return (['delivery', 'discovery'] as const).flatMap((type) =>
    goals[type].map((goal) =>
      line([
        type,
        goal.done ? 'done' : 'open',
        goal.text,
        goal.id,
        goal.planRow ? `planRow ${goal.planRow.year}/${goal.planRow.quarter}/${goal.planRow.rowId}` : EMPTY,
      ])
    )
  );
}

function sortedPositions(positions: readonly SprintContextPosition[]): SprintContextPosition[] {
  return [...positions].sort(
    (a, b) =>
      (a.assigneeName ?? a.assigneeId).localeCompare(b.assigneeName ?? b.assigneeId) ||
      a.startDay - b.startDay ||
      a.startPart - b.startPart ||
      a.taskId.localeCompare(b.taskId)
  );
}

function compactMeta(meta: SprintContextPayload['meta']) {
  return {
    boardId: meta.boardId,
    boardVersion: meta.boardVersion,
    /** Индекс в массиве — индекс рабочего дня (day). */
    days: (meta.calendarDays ?? []).map((day) => day.date),
    featureId: meta.featureId,
    holidayCountry: meta.holidayCountry,
    holidays: (meta.holidayDays ?? []).map((day) => day.date),
    partsPerDay: meta.partsPerDay,
    sprintId: meta.sprintId,
    sprintWindow: meta.sprintWindow,
    today: meta.today,
    warnings: meta.warnings,
  };
}

/**
 * Сжимает контекст спринта до строк. Блоки сверх доски (`pendingProposal`, `agentSession`, `quarter`,
 * `dependencies`, соседние спринты) проходят как есть — их собирает вызывающий.
 */
export function compactSprintContext<T extends SprintContextPayload>(payload: T) {
  const { capacity, meta, notes, positions, sprintGoals, taskLinks, unplannedTasks } = payload;
  const grid: Grid = {
    dates: new Map((meta.calendarDays ?? []).map((day) => [day.day, day.date])),
    partsPerDay: meta.partsPerDay,
  };
  const extras = Object.fromEntries(Object.entries(payload).filter(([key]) => !BOARD_KEYS.has(key)));
  return {
    view: 'compact' as const,
    meta: compactMeta(meta),
    columns: COLUMNS,
    capacitySummary: capacity?.summary,
    people: peopleLines(payload),
    cards: sortedPositions(positions).map((position) => cardLine(position, grid)),
    ...(unplannedTasks ? { backlog: unplannedTasks.map((task) => backlogLine(task, grid)) } : {}),
    goals: goalLines(sprintGoals),
    notes: notes.map(noteLine),
    links: taskLinks.map((link) => line([`${link.fromTaskId} → ${link.toTaskId}`, link.id])),
    ...extras,
  };
}
