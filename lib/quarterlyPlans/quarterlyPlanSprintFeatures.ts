/**
 * Квартальный план для режима «по фичам» доски спринта: срок строки плана у строки фичи и строки плана,
 * которых план ждёт в спринте, а на доске их нет. Чистые функции; план только читается.
 */

import type { QuarterlyPlan, QuarterlyPlanAssignment, QuarterlyPlanEpic } from './quarterlyPlanTypes';

import { daySpanOf, epicTitle, isEpicDone } from './quarterlyPlanLayout';
import { topLevelEpics } from './quarterlyPlanRows';
import { buildQuarterWeeks, quarterDayIsoDate } from './quarterWeeks';

type SprintFeaturePlan = Pick<
  QuarterlyPlan,
  'assignments' | 'directions' | 'epics' | 'quarter' | 'teams' | 'trackerEpics' | 'year'
>;

interface SprintWindow {
  endDate: string;
  startDate: string;
}

interface DateSpan {
  endDate: string;
  startDate: string;
}

/** Срок кончается в окне спринта, позже него или уже прошёл до его начала. */
type FeaturePlanTermState = 'endsInSprint' | 'later' | 'overdue';

export interface FeaturePlanTerm extends DateSpan {
  state: FeaturePlanTermState;
}

/** Строка плана, которую план ждёт в спринте, а на доске «по фичам» её нет. */
export interface ExpectedPlanFeature {
  directionTitle: string;
  endDate: string;
  /** Ключ трекера привязанной строки; у непривязанной нет — на доску она встаёт черновой строкой. */
  issueKey?: string;
  title: string;
}

/** Что уже есть на доске: ключи строк фич, задач спринта и их родителей; названия черновых строк (`titleKey`). */
interface BoardPresence {
  draftTitles: ReadonlySet<string>;
  keys: ReadonlySet<string>;
}

const dateOnly = (iso: string) => iso.slice(0, 10);

/** Название для сравнения непривязанной строки плана с черновой строкой доски. */
export const titleKey = (title: string) => title.trim().toLocaleLowerCase();

/** Даты всех полос из `assignments`: от самой ранней до самой поздней; полос нет — null. */
function spanOfAssignments(
  plan: Pick<SprintFeaturePlan, 'quarter' | 'year'>,
  assignments: readonly QuarterlyPlanAssignment[]
): DateSpan | null {
  const weeks = buildQuarterWeeks(plan);
  let span: DateSpan | null = null;
  for (const assignment of assignments) {
    const days = daySpanOf(assignment);
    const startDate = quarterDayIsoDate(weeks, days.startDay);
    const endDate = quarterDayIsoDate(weeks, days.startDay + days.days - 1);
    if (startDate && endDate) {
      span = mergeSpans(span, { endDate, startDate });
    }
  }
  return span;
}

function mergeSpans(a: DateSpan | null, b: DateSpan | null): DateSpan | null {
  if (!a || !b) return a ?? b;
  return {
    endDate: a.endDate > b.endDate ? a.endDate : b.endDate,
    startDate: a.startDate < b.startDate ? a.startDate : b.startDate,
  };
}

/** Полосы эпика плана: свои и его задач (QT1). */
function epicAssignments(plan: SprintFeaturePlan, epic: Pick<QuarterlyPlanEpic, 'id'>): QuarterlyPlanAssignment[] {
  const epicIds = new Set([epic.id, ...plan.epics.filter((row) => row.parentEpicId === epic.id).map((row) => row.id)]);
  return plan.assignments.filter((assignment) => assignment.epicId !== undefined && epicIds.has(assignment.epicId));
}

/** Полосы направления: в его строке (QG2) и всех его эпиков с задачами. */
function directionAssignments(plan: SprintFeaturePlan, directionId: string): QuarterlyPlanAssignment[] {
  const epicIds = new Set(plan.epics.filter((epic) => epic.directionId === directionId).map((epic) => epic.id));
  return plan.assignments.filter(
    (assignment) =>
      assignment.directionId === directionId || (assignment.epicId !== undefined && epicIds.has(assignment.epicId))
  );
}

/** Полосы строки плана, привязанной к ключу трекера: эпик (или задача эпика), иначе направление. */
function assignmentsOfIssue(plan: SprintFeaturePlan, issueKey: string): QuarterlyPlanAssignment[] {
  const epic = plan.epics.find((row) => row.issueKey === issueKey);
  if (epic) return epicAssignments(plan, epic);
  const direction = plan.directions.find((row) => row.issueKey === issueKey);
  return direction ? directionAssignments(plan, direction.id) : [];
}

function termState(span: DateSpan, sprint: SprintWindow): FeaturePlanTermState {
  if (span.endDate < dateOnly(sprint.startDate)) return 'overdue';
  return span.endDate <= dateOnly(sprint.endDate) ? 'endsInSprint' : 'later';
}

/**
 * Срок строки фичи по плану: строка плана находится по ключу фичи (эпик плана, иначе направление),
 * срок — от первой до последней её полосы в планах `plans` (планы кварталов, которые задевает спринт).
 * Строки с таким ключом в планах нет или у неё нет полос — null.
 */
export function planTermOfFeature(
  plans: readonly SprintFeaturePlan[],
  featureKey: string,
  sprint: SprintWindow
): FeaturePlanTerm | null {
  let span: DateSpan | null = null;
  for (const plan of plans) {
    span = mergeSpans(span, spanOfAssignments(plan, assignmentsOfIssue(plan, featureKey)));
  }
  return span ? { ...span, state: termState(span, sprint) } : null;
}

/**
 * Эпики плана команды доски, чьи полосы задевают окно спринта, а на доске их нет. Есть на доске —
 * значит ключ эпика или его задачи среди `boardKeys` (строки фич, задачи спринта и их родители), строка
 * направления эпика уже стоит на доске, либо (у непривязанного) есть черновая строка с тем же названием.
 * Готовые эпики и планы без команды этой доски не предлагаются.
 */
export function expectedPlanFeatures(
  plans: readonly SprintFeaturePlan[],
  boardId: number | null,
  sprint: SprintWindow,
  board: BoardPresence
): ExpectedPlanFeature[] {
  const sprintStart = dateOnly(sprint.startDate);
  const sprintEnd = dateOnly(sprint.endDate);
  const seen = new Set<string>();
  return plans
    .flatMap((plan) => planEpicsOffBoard(plan, boardId, board))
    .filter((epic) => {
      const inSprint = epic.startDate <= sprintEnd && epic.endDate >= sprintStart;
      const id = epic.issueKey ?? titleKey(epic.title);
      if (!inSprint || seen.has(id)) return false;
      seen.add(id);
      return true;
    })
    .map(({ directionTitle, endDate, issueKey, title }) => ({
      directionTitle,
      endDate,
      ...(issueKey ? { issueKey } : {}),
      title,
    }));
}

/** Незакрытые эпики команды доски, которых на доске нет, со сроком их полос; без полос — не идут. */
function planEpicsOffBoard(
  plan: SprintFeaturePlan,
  boardId: number | null,
  board: BoardPresence
): Array<DateSpan & Pick<ExpectedPlanFeature, 'directionTitle' | 'issueKey' | 'title'>> {
  const team = plan.teams.find((row) => row.boardId === boardId);
  if (!team) return [];
  return plan.directions
    .filter((direction) => direction.teamId === team.id)
    .filter((direction) => !(direction.issueKey && board.keys.has(direction.issueKey)))
    .flatMap((direction) =>
      topLevelEpics(plan.epics, direction.id).flatMap((epic) => {
        const title = epicTitle(epic, plan.trackerEpics);
        const span = spanOfAssignments(plan, epicAssignments(plan, epic));
        if (!span || isEpicDone(epic, plan.trackerEpics) || isEpicOnBoard(plan, epic, title, board)) {
          return [];
        }
        return [{ ...span, directionTitle: epicTitle(direction, plan.trackerEpics), issueKey: epic.issueKey, title }];
      })
    );
}

function isEpicOnBoard(
  plan: SprintFeaturePlan,
  epic: Pick<QuarterlyPlanEpic, 'id' | 'issueKey'>,
  title: string,
  board: BoardPresence
): boolean {
  const keys = [epic, ...plan.epics.filter((row) => row.parentEpicId === epic.id)].flatMap((row) =>
    row.issueKey ? [row.issueKey] : []
  );
  if (keys.some((key) => board.keys.has(key))) return true;
  return !epic.issueKey && board.draftTitles.has(titleKey(title));
}
