import type { PlannerTimelineScale } from '@/lib/plannerTimelineScale';
import type {
  SprintContextBoardCard,
  SprintContextCalendarDay,
  SprintContextPayload,
  SprintContextPosition,
} from '@/lib/sprints/sprintContextTypes';
import type { Task } from '@/types';

import {
  parseTrackerIsoDateOnlyLocal,
  trackerDatesFallbackPosition,
} from '@/lib/planner-timeline/trackerDatesToPlannedPosition';

/**
 * Доска глазами человека: что свимлейн рисует сверх сохранённых позиций и что прячет.
 * Контекст агента и капасити считаются по этой же доске, а не по строкам task_positions.
 */

type BoardCardTask = Parameters<typeof trackerDatesFallbackPosition>[0]['task'];

/**
 * Карточка задачи без позиции: доска ставит её по датам начала и срока из трекера (S7).
 * null — дат или исполнителя нет, либо карточка не помещается в спринт (T4): задача в бэклоге спринта.
 */
export function trackerDatesBoardCard(input: {
  calendarDays: readonly SprintContextCalendarDay[];
  scale: PlannerTimelineScale;
  task: BoardCardTask;
}): SprintContextBoardCard | null {
  const firstDay = input.calendarDays[0];
  const sprintStartDate = parseTrackerIsoDateOnlyLocal(firstDay?.date);
  if (!sprintStartDate) {
    return null;
  }
  const position = trackerDatesFallbackPosition({
    scale: input.scale,
    sprintStartDate,
    task: input.task,
    workingDaysCount: input.calendarDays.length,
  });
  if (!position) {
    return null;
  }
  const partsPerDay = input.scale.timeslotsPerDay;
  const lastCell = position.startDay * partsPerDay + position.startPart + position.duration - 1;
  const startDate = input.calendarDays[position.startDay]?.date;
  const endDate = input.calendarDays[Math.floor(lastCell / partsPerDay)]?.date;
  return {
    assigneeId: position.assignee,
    duration: position.duration,
    ...(endDate ? { endDate } : {}),
    source: 'tracker_dates',
    ...(startDate ? { startDate } : {}),
    startDay: position.startDay,
    startPart: position.startPart,
  };
}

/** Поля задачи, по которым доска ставит карточку без позиции. */
export function boardCardTask(task: Task): BoardCardTask {
  return {
    assignee: task.assignee,
    deadline: task.deadline,
    id: task.id,
    qaEngineer: task.qaEngineer,
    start: task.start,
    storyPoints: task.storyPoints,
    team: task.team,
    testPoints: task.testPoints,
  };
}

/** Карточки задач без позиции: доска ставит их по датам трекера (`unplannedTasks[].boardCard`). */
function trackerDatesCardPositions(
  payload: Pick<SprintContextPayload, 'positions' | 'unplannedTasks'>
): SprintContextPosition[] {
  const cards: SprintContextPosition[] = [];
  const placed = new Set(payload.positions.map((position) => position.taskId));
  for (const task of payload.unplannedTasks ?? []) {
    const card = task.boardCard;
    if (!card || placed.has(task.taskId)) {
      continue;
    }
    cards.push({
      assigneeId: card.assigneeId,
      assigneeName: card.assigneeName ?? task.assigneeName,
      duration: card.duration,
      isQa: false,
      plannedDuration: null,
      plannedStartDay: null,
      plannedStartPart: null,
      startDay: card.startDay,
      startPart: card.startPart,
      summary: task.summary,
      taskId: task.taskId,
    });
  }
  return cards;
}

/**
 * Карточки, которые видны на доске: сохранённые позиции задач спринта и карточки задач без позиции
 * (`unplannedTasks[].boardCard`). Позиция задачи, которой в спринте трекера уже нет
 * (`inTrackerSprint: false`), на доске скрыта — в нагрузку не идёт.
 */
export function sprintContextVisiblePositions(
  payload: Pick<SprintContextPayload, 'positions' | 'unplannedTasks'>
): SprintContextPosition[] {
  return [
    ...payload.positions.filter((position) => position.inTrackerSprint !== false),
    ...trackerDatesCardPositions(payload),
  ];
}

/**
 * С чем сравнивается черновик агента: все сохранённые позиции и карточки по датам трекера.
 * Так правка карточки без позиции показывается на доске переносом или снятием, а не «добавлением».
 */
export function sprintContextDraftSourcePositions(
  payload: Pick<SprintContextPayload, 'positions' | 'unplannedTasks'>
): SprintContextPosition[] {
  return [...payload.positions, ...trackerDatesCardPositions(payload)];
}
