import type {
  SprintContextAvailabilityEvent,
  SprintContextCalendarDay,
  SprintContextCapacityOverlap,
  SprintContextCapacityPerson,
  SprintContextCapacityPersonDay,
  SprintContextCapacityReport,
  SprintContextPayload,
  SprintContextPosition,
} from '@/lib/sprints/sprintContextTypes';

import { DEFAULT_PLANNER_TIMELINE_SCALE } from '@/lib/plannerTimelineScale';
import { sprintContextVisiblePositions } from '@/lib/sprints/sprintContextBoardCards';
import { holidayDayIndexSet } from '@/lib/sprints/sprintContextHolidays';

/** Сетка частей дня из payload (2–4), иначе дефолт шкалы планера. */
export function resolvePartsPerDay(partsPerDay: number | undefined): number {
  if (
    typeof partsPerDay === 'number' &&
    Number.isInteger(partsPerDay) &&
    partsPerDay >= 2 &&
    partsPerDay <= 4
  ) {
    return partsPerDay;
  }
  return DEFAULT_PLANNER_TIMELINE_SCALE.timeslotsPerDay;
}

function cellKey(day: number, part: number): string {
  return `${day}:${part}`;
}

function expandSegmentCells(
  startDay: number,
  startPart: number,
  duration: number,
  partsPerDay: number
): Array<{ day: number; part: number }> {
  const cells: Array<{ day: number; part: number }> = [];
  let day = startDay;
  let part = startPart;
  const safeDuration = Math.max(0, Math.floor(duration));
  for (let i = 0; i < safeDuration; i++) {
    cells.push({ day, part });
    part += 1;
    if (part >= partsPerDay) {
      part = 0;
      day += 1;
    }
  }
  return cells;
}

/** Expand a position into occupied day/part cells (same model as planner). */
export function expandPositionOccupiedCells(
  position: Pick<SprintContextPosition, 'duration' | 'segments' | 'startDay' | 'startPart'>,
  partsPerDay: number = DEFAULT_PLANNER_TIMELINE_SCALE.timeslotsPerDay
): Array<{ day: number; part: number }> {
  const grid = resolvePartsPerDay(partsPerDay);
  if (position.segments && position.segments.length > 0) {
    return position.segments.flatMap((segment) =>
      expandSegmentCells(segment.startDay, segment.startPart, segment.duration, grid)
    );
  }
  return expandSegmentCells(position.startDay, position.startPart, position.duration, grid);
}

function dateByDayMap(calendarDays: SprintContextCalendarDay[]): Map<number, string> {
  return new Map(calendarDays.map((item) => [item.day, item.date]));
}

function assigneeMatchIds(assigneeId: string): Set<string> {
  return new Set(
    [assigneeId, assigneeId.replace(/^staff:/i, '')].map((value) => value.trim()).filter(Boolean)
  );
}

function eventMatchesAssignee(event: SprintContextAvailabilityEvent, ids: Set<string>): boolean {
  return ids.has(event.memberId) || ids.has(`staff:${event.memberId}`);
}

/**
 * Дни событий доступности человека. `duty: false` — отпуск, больничный: человек недоступен.
 * `duty: true` — дежурство: капасити не уменьшает, это риск (A2).
 */
function availabilityDaysForAssignee(
  assigneeId: string,
  availability: SprintContextAvailabilityEvent[],
  calendarDays: SprintContextCalendarDay[],
  duty: boolean
): Set<number> {
  const ids = assigneeMatchIds(assigneeId);
  const unavailable = new Set<number>();
  for (const event of availability) {
    if (!eventMatchesAssignee(event, ids) || (event.eventType === 'duty') !== duty) {
      continue;
    }
    for (const day of calendarDays) {
      if (day.date >= event.startDate && day.date <= event.endDate) {
        unavailable.add(day.day);
      }
    }
  }
  return unavailable;
}

function mergeUnavailableDays(
  personal: Set<number>,
  shared: ReadonlySet<number>
): Set<number> {
  if (shared.size === 0) {
    return personal;
  }
  const merged = new Set(personal);
  for (const day of shared) {
    merged.add(day);
  }
  return merged;
}

function collectCellsByKey(
  positions: SprintContextPosition[],
  partsPerDay: number
): Map<string, string[]> {
  const cellsByKey = new Map<string, string[]>();
  for (const position of positions) {
    for (const cell of expandPositionOccupiedCells(position, partsPerDay)) {
      const key = cellKey(cell.day, cell.part);
      const list = cellsByKey.get(key) ?? [];
      list.push(position.taskId);
      cellsByKey.set(key, list);
    }
  }
  return cellsByKey;
}

function buildOverlapsFromCells(
  cellsByKey: Map<string, string[]>,
  dateByDay: Map<number, string>
): SprintContextCapacityOverlap[] {
  const overlaps: SprintContextCapacityOverlap[] = [];
  for (const [key, taskIds] of cellsByKey) {
    if (taskIds.length < 2) {
      continue;
    }
    const [dayStr, partStr] = key.split(':');
    const day = Number(dayStr);
    const part = Number(partStr);
    const overlap: SprintContextCapacityOverlap = {
      cell: { day, part },
      taskIds: [...new Set(taskIds)],
    };
    const date = dateByDay.get(day);
    if (date) {
      overlap.date = date;
    }
    overlaps.push(overlap);
  }
  return overlaps;
}

function loadPartsForDay(
  dayIndex: number,
  cellsByKey: Map<string, string[]>,
  partsPerDay: number
): number {
  let loadParts = 0;
  for (let part = 0; part < partsPerDay; part++) {
    if (cellsByKey.has(cellKey(dayIndex, part))) {
      loadParts += 1;
    }
  }
  return loadParts;
}

function buildPersonDays(
  calendarDays: SprintContextCalendarDay[],
  cellsByKey: Map<string, string[]>,
  days: { duty: Set<number>; unavailable: Set<number> },
  partsPerDay: number
): SprintContextCapacityPersonDay[] {
  return calendarDays.map((calendarDay) => {
    const row: SprintContextCapacityPersonDay = {
      day: calendarDay.day,
      loadParts: loadPartsForDay(calendarDay.day, cellsByKey, partsPerDay),
      maxParts: partsPerDay,
    };
    if (calendarDay.date) {
      row.date = calendarDay.date;
    }
    if (days.unavailable.has(calendarDay.day)) {
      row.unavailable = true;
    } else if (days.duty.has(calendarDay.day)) {
      row.duty = true;
    }
    return row;
  });
}

function gapForPart(
  day: SprintContextCapacityPersonDay,
  part: number,
  cellsByKey: Map<string, string[]>
): SprintContextCapacityPerson['gaps'][number] | null {
  if (cellsByKey.has(cellKey(day.day, part))) {
    return null;
  }
  const gap: SprintContextCapacityPerson['gaps'][number] = { day: day.day, part };
  if (day.date) {
    gap.date = day.date;
  }
  return gap;
}

function buildGaps(
  days: SprintContextCapacityPersonDay[],
  cellsByKey: Map<string, string[]>,
  partsPerDay: number
): SprintContextCapacityPerson['gaps'] {
  const gaps: SprintContextCapacityPerson['gaps'] = [];
  for (const day of days) {
    if (day.unavailable) {
      continue;
    }
    for (let part = 0; part < partsPerDay; part++) {
      const gap = gapForPart(day, part, cellsByKey);
      if (gap) {
        gaps.push(gap);
      }
    }
  }
  return gaps;
}

function buildPersonCapacity(input: {
  assigneeId: string;
  assigneeName?: string | null;
  calendarDays: SprintContextCalendarDay[];
  dutyDays: Set<number>;
  partsPerDay: number;
  positions: SprintContextPosition[];
  unavailableDays: Set<number>;
}): SprintContextCapacityPerson {
  const dateByDay = dateByDayMap(input.calendarDays);
  const cellsByKey = collectCellsByKey(input.positions, input.partsPerDay);
  const overlaps = buildOverlapsFromCells(cellsByKey, dateByDay);
  const days = buildPersonDays(
    input.calendarDays,
    cellsByKey,
    { duty: input.dutyDays, unavailable: input.unavailableDays },
    input.partsPerDay
  );
  const gaps = buildGaps(days, cellsByKey, input.partsPerDay);
  const totalLoadParts = days.reduce((sum, day) => sum + day.loadParts, 0);
  const totalMaxParts = days.reduce(
    (sum, day) => sum + (day.unavailable ? 0 : day.maxParts),
    0
  );

  const person: SprintContextCapacityPerson = {
    assigneeId: input.assigneeId,
    days,
    gaps,
    overlaps,
    totalLoadParts,
    totalMaxParts,
  };
  if (input.assigneeName != null) {
    person.assigneeName = input.assigneeName;
  }
  return person;
}

function groupPositionsByAssignee(
  positions: SprintContextPosition[]
): Map<string, SprintContextPosition[]> {
  const byAssignee = new Map<string, SprintContextPosition[]>();
  for (const position of positions) {
    if (position.assigneeId.startsWith('feature-draft:')) {
      continue;
    }
    const list = byAssignee.get(position.assigneeId) ?? [];
    list.push(position);
    byAssignee.set(position.assigneeId, list);
  }
  return byAssignee;
}

function overloadedItemForDay(
  person: SprintContextCapacityPerson,
  day: SprintContextCapacityPersonDay
): SprintContextCapacityReport['overloaded'][number] | null {
  const hasOverlap = person.overlaps.some((o) => o.cell.day === day.day);
  const workWhileAway = Boolean(day.unavailable && day.loadParts > 0);
  if (!hasOverlap && !workWhileAway) {
    return null;
  }
  const item: SprintContextCapacityReport['overloaded'][number] = {
    assigneeId: person.assigneeId,
    day: day.day,
    loadParts: day.loadParts,
  };
  if (person.assigneeName != null) {
    item.assigneeName = person.assigneeName;
  }
  if (day.date) {
    item.date = day.date;
  }
  return item;
}

function collectOverloaded(
  people: SprintContextCapacityPerson[]
): SprintContextCapacityReport['overloaded'] {
  const overloaded: SprintContextCapacityReport['overloaded'] = [];
  for (const person of people) {
    for (const day of person.days) {
      const item = overloadedItemForDay(person, day);
      if (item) {
        overloaded.push(item);
      }
    }
  }
  return overloaded;
}

/** Работа в день дежурства — риск для агента, а не перегрузка (A2). */
function collectDutyRisks(people: SprintContextCapacityPerson[]): SprintContextCapacityReport['dutyRisks'] {
  return people.flatMap((person) =>
    person.days
      .filter((day) => day.duty && day.loadParts > 0)
      .map((day) => ({
        assigneeId: person.assigneeId,
        ...(person.assigneeName != null ? { assigneeName: person.assigneeName } : {}),
        ...(day.date ? { date: day.date } : {}),
        day: day.day,
        loadParts: day.loadParts,
      }))
  );
}

function buildCapacitySummary(
  people: SprintContextCapacityPerson[],
  overloadedCount: number,
  dutyRiskCount: number
): string {
  const overlapCount = people.reduce((sum, person) => sum + person.overlaps.length, 0);
  const gapHint = people
    .filter((person) => person.gaps.length > 0)
    .slice(0, 3)
    .map((person) => `${person.assigneeName ?? person.assigneeId}: ${person.gaps.length} free part(s)`)
    .join('; ');
  const summaryParts = [
    `${people.length} assignee(s)`,
    `${overlapCount} overlap cell(s)`,
    `${overloadedCount} overloaded day(s)`,
  ];
  if (dutyRiskCount > 0) {
    summaryParts.push(`${dutyRiskCount} day(s) of work while on duty (risk)`);
  }
  if (gapHint) {
    summaryParts.push(gapHint);
  }
  return summaryParts.join(' · ');
}

/**
 * Капасити считается по доске, как её видит человек: карточки задач без позиции, стоящие по датам
 * трекера (`unplannedTasks[].boardCard`), в нагрузке и пересечениях есть, а скрытые карточки задач,
 * ушедших из спринта (`inTrackerSprint: false`), — нет.
 */
export function buildSprintContextCapacity(
  payload: Pick<SprintContextPayload, 'availability' | 'meta' | 'positions' | 'unplannedTasks'>
): SprintContextCapacityReport {
  const calendarDays = payload.meta.calendarDays ?? [];
  const holidayDays = holidayDayIndexSet(payload.meta.holidayDays);
  const partsPerDay = resolvePartsPerDay(payload.meta.partsPerDay);
  const byAssignee = groupPositionsByAssignee(sprintContextVisiblePositions(payload));
  const people: SprintContextCapacityPerson[] = [];
  for (const [assigneeId, positions] of byAssignee) {
    const assigneeName = positions.find((p) => p.assigneeName)?.assigneeName ?? null;
    people.push(
      buildPersonCapacity({
        assigneeId,
        assigneeName,
        calendarDays,
        partsPerDay,
        dutyDays: availabilityDaysForAssignee(assigneeId, payload.availability, calendarDays, true),
        positions,
        unavailableDays: mergeUnavailableDays(
          availabilityDaysForAssignee(assigneeId, payload.availability, calendarDays, false),
          holidayDays
        ),
      })
    );
  }
  people.sort((a, b) => (a.assigneeName ?? a.assigneeId).localeCompare(b.assigneeName ?? b.assigneeId));
  const overloaded = collectOverloaded(people);
  const dutyRisks = collectDutyRisks(people);
  return {
    dutyRisks,
    overloaded,
    people,
    summary: buildCapacitySummary(people, overloaded.length, dutyRisks.length),
  };
}
