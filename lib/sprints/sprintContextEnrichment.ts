import type { HolidayCountryCode } from '@/lib/holidays/holidayCountries';
import type {
  SprintContextCalendarDay,
  SprintContextPayload,
  SprintContextPosition,
  SprintContextSoftMeta,
  SprintContextUnplannedTask,
} from '@/lib/sprints/sprintContextTypes';
import type { NextRequest } from 'next/server';

import { readOrgHolidayCountry } from '@/lib/holidays/orgHolidayCountry';
import { resolveMcpIssueStatusCategory } from '@/lib/mcp/resolveMcpIssueStatusCategory';
import { findOrganizationById } from '@/lib/organizations';
import { readPlannerTimelineScale, type PlannerTimelineScale } from '@/lib/plannerTimelineScale';
import { trackerDatesBoardCard } from '@/lib/sprints/sprintContextBoardCards';
import { buildSprintContextCapacity } from '@/lib/sprints/sprintContextCapacity';
import {
  buildSprintContextAgenda,
  buildSprintContextCalendarDays,
  buildSprintContextWeekendDays,
  collectOffBoardUnplannedAssignees,
  collectSprintContextWarnings,
  parseStaffUuidFromAssigneeId,
} from '@/lib/sprints/sprintContextEnrichmentHelpers';
import { resolveFeatureScopeTaskIds } from '@/lib/sprints/sprintContextFilter';
import { loadSprintContextHolidayDays } from '@/lib/sprints/sprintContextHolidays';
import { softLoadSprintIssues, type SprintContextIssueInfo } from '@/lib/sprints/sprintContextIssues';
import { buildPlanVsActual } from '@/lib/sprints/sprintContextPlanVsActual';
import {
  loadSprintContextTeamMembers,
  stampCapacityWithTeamRoles,
} from '@/lib/sprints/sprintContextTeamMembers';
import {
  buildPositionSchedule,
  buildSprintContextToday,
  sprintContextTodayMeta,
} from '@/lib/sprints/sprintContextToday';
import { isTaskCompleted, type SprintTaskCompletionRules } from '@/lib/sprints/sprintTaskCompletion';
import { listStaff } from '@/lib/staffTeams';
import { getPlannerNow } from '@/utils/plannerClock';

async function loadOrgPlannerSettings(
  organizationId: string
): Promise<{ holidayCountry: HolidayCountryCode; scale: PlannerTimelineScale }> {
  const org = await findOrganizationById(organizationId);
  return {
    holidayCountry: readOrgHolidayCountry(org?.settings),
    scale: readPlannerTimelineScale(org?.settings),
  };
}

interface AssigneeInfo {
  email: string | null;
  name: string;
}

function buildAssigneeLookup(staffRows: Array<{
  display_name: string;
  email: string | null;
  id: string;
  tracker_user_id: string | null;
}>): {
  byStaffId: Map<string, AssigneeInfo>;
  byTrackerId: Map<string, AssigneeInfo>;
} {
  const byStaffId = new Map<string, AssigneeInfo>();
  const byTrackerId = new Map<string, AssigneeInfo>();
  for (const row of staffRows) {
    const info: AssigneeInfo = {
      email: row.email?.trim() || null,
      name: row.display_name.trim() || row.id,
    };
    byStaffId.set(row.id, info);
    byStaffId.set(`staff:${row.id}`, info);
    const trackerId = row.tracker_user_id?.trim();
    if (trackerId) {
      byTrackerId.set(trackerId, info);
    }
  }
  return { byStaffId, byTrackerId };
}

function resolveAssignee(
  assigneeId: string,
  lookup: ReturnType<typeof buildAssigneeLookup>
): AssigneeInfo | null {
  const trimmed = assigneeId.trim();
  if (!trimmed) {
    return null;
  }
  const fromDirect = lookup.byStaffId.get(trimmed) ?? lookup.byTrackerId.get(trimmed);
  if (fromDirect) {
    return fromDirect;
  }
  const staffUuid = parseStaffUuidFromAssigneeId(trimmed);
  return staffUuid ? (lookup.byStaffId.get(staffUuid) ?? null) : null;
}

interface PositionEnrichmentContext {
  completionRules: SprintTaskCompletionRules | null;
  issuesByKey: Map<string, SprintContextIssueInfo>;
  lookup: ReturnType<typeof buildAssigneeLookup>;
  partsPerDay: number;
  sprintStatus: string | undefined;
  today: ReturnType<typeof buildSprintContextToday>;
  trackerIssuesLoaded: boolean;
}

function enrichPosition(
  position: SprintContextPosition,
  context: PositionEnrichmentContext
): { position: SprintContextPosition; unresolved: boolean } {
  const { completionRules, issuesByKey, lookup, sprintStatus, today, trackerIssuesLoaded } = context;
  const next = { ...position };
  const assignee = resolveAssignee(position.assigneeId, lookup);
  if (assignee) {
    next.assigneeName = assignee.name;
    next.assigneeEmail = assignee.email;
  }
  const issue = issuesByKey.get(position.taskId);
  if (issue) {
    next.summary = issue.summary;
    next.issueType = issue.issueType;
    next.parentKey = issue.parentKey;
    next.status = issue.statusKey;
    next.statusDisplay = issue.statusDisplay;
    next.statusType = issue.statusTypeKey;
    next.statusCategory = resolveMcpIssueStatusCategory({
      statusKey: issue.statusKey,
      statusTypeKey: issue.statusTypeKey,
    });
    next.priority = issue.priority;
    next.createdAt = issue.createdAt;
    next.storyPoints = issue.storyPoints;
    next.testPoints = issue.testPoints;
    if (issue.labels.length > 0) {
      next.labels = issue.labels;
    }
    if (issue.sprintHistory.length > 0) {
      next.sprintHistory = issue.sprintHistory;
    }
    if (!issue.inSprint) {
      next.inTrackerSprint = false;
    }
  }
  const issueCompleted =
    issue != null &&
    isTaskCompleted(
      {
        originalStatus: issue.statusKey ?? undefined,
        originalStatusId: issue.statusId ?? undefined,
        resolution: issue.resolution ?? undefined,
        statusTypeKey: issue.statusTypeKey ?? undefined,
      },
      completionRules
    );
  if (today) {
    next.schedule = buildPositionSchedule({
      completed: issueCompleted,
      notStarted: next.statusCategory === 'todo',
      partsPerDay: context.partsPerDay,
      position,
      today,
    });
  }
  next.planVsActual = buildPlanVsActual({
    inSprint: issue?.inSprint,
    issueCompleted,
    issueFound: issue != null,
    position,
    sprintStatus,
    trackerIssuesLoaded,
  });
  return { position: next, unresolved: !assignee };
}

/** Сетка доски для карточек задач без позиции. */
interface BoardGrid {
  calendarDays: readonly SprintContextCalendarDay[];
  scale: PlannerTimelineScale;
}

function toUnplannedTask(
  taskId: string,
  issue: SprintContextIssueInfo,
  lookup: ReturnType<typeof buildAssigneeLookup>,
  grid: BoardGrid
): SprintContextUnplannedTask {
  const staff = issue.assigneeTrackerId ? lookup.byTrackerId.get(issue.assigneeTrackerId) : undefined;
  const card = trackerDatesBoardCard({ ...grid, task: issue.boardTask });
  const laneName = card ? resolveAssignee(card.assigneeId, lookup)?.name : undefined;
  const { deadline, start } = issue.boardTask;
  return {
    assigneeId: issue.assigneeTrackerId,
    assigneeName: staff?.name ?? issue.assigneeDisplay,
    ...(card ? { boardCard: laneName ? { ...card, assigneeName: laneName } : card } : {}),
    ...(deadline ? { deadline } : {}),
    issueType: issue.issueType,
    ...(issue.labels.length > 0 ? { labels: issue.labels } : {}),
    parentKey: issue.parentKey,
    priority: issue.priority,
    qaEngineerName: issue.qaEngineerDisplay,
    ...(start ? { start } : {}),
    status: issue.statusKey,
    statusCategory: resolveMcpIssueStatusCategory({
      statusKey: issue.statusKey,
      statusTypeKey: issue.statusTypeKey,
    }),
    statusDisplay: issue.statusDisplay,
    storyPoints: issue.storyPoints,
    summary: issue.summary,
    taskId,
    testPoints: issue.testPoints,
  };
}

/**
 * Задачи спринта в трекере без позиции на доске (с учётом featureId-скоупа).
 * Трекер не ответил — undefined: пустой список выдавал бы себя за «бэклог пуст».
 */
function buildUnplannedTasks(
  payload: SprintContextPayload,
  issues: { issuesByKey: Map<string, SprintContextIssueInfo>; loaded: boolean },
  lookup: ReturnType<typeof buildAssigneeLookup>,
  grid: BoardGrid
): SprintContextUnplannedTask[] | undefined {
  if (!issues.loaded) {
    return undefined;
  }
  const positioned = new Set(payload.positions.map((position) => position.taskId));
  const featureId = payload.meta.featureId;
  const featureScope = featureId
    ? resolveFeatureScopeTaskIds(payload.featureLanes, featureId)
    : null;
  const tasks: SprintContextUnplannedTask[] = [];
  for (const [taskId, issue] of issues.issuesByKey) {
    if (!issue.inSprint || positioned.has(taskId)) {
      continue;
    }
    if (featureScope && !featureScope.has(taskId) && issue.parentKey !== featureId) {
      continue;
    }
    tasks.push(toUnplannedTask(taskId, issue, lookup, grid));
  }
  return tasks.sort((a, b) => a.taskId.localeCompare(b.taskId));
}

/**
 * Attach assignee names, issue summaries, unplanned sprint tasks, calendarDays, agenda, warnings.
 */
export async function enrichSprintContextPayload(input: {
  organizationId: string;
  payload: SprintContextPayload;
  request: NextRequest | null;
  softMeta?: SprintContextSoftMeta;
  useStoredTracker: boolean;
}): Promise<SprintContextPayload> {
  const softWarnings = [...(input.softMeta?.warnings ?? input.payload.meta.warnings ?? [])];
  const staffRows = await listStaff(input.organizationId);
  const lookup = buildAssigneeLookup(staffRows);

  const {
    completionRules,
    issuesByKey,
    loaded: trackerIssuesLoaded,
    warning: issuesWarning,
  } = await softLoadSprintIssues({
    organizationId: input.organizationId,
    request: input.request,
    sprintId: input.payload.meta.sprintId,
    sprintStatus: input.payload.meta.sprintWindow?.status,
    taskIds: input.payload.positions.map((position) => position.taskId),
    useStoredTracker: input.useStoredTracker,
  });
  if (issuesWarning) {
    softWarnings.push(issuesWarning);
  }

  const calendarDays = buildSprintContextCalendarDays(
    input.payload.meta.sprintWindow?.startDate,
    input.payload.meta.sprintWindow?.endDate
  );
  const today = buildSprintContextToday(calendarDays, getPlannerNow().toISOString().slice(0, 10));

  const unresolvedAssigneeIds: string[] = [];
  const positionContext: PositionEnrichmentContext = {
    completionRules,
    issuesByKey,
    lookup,
    partsPerDay: input.payload.meta.partsPerDay,
    sprintStatus: input.payload.meta.sprintWindow?.status,
    today,
    trackerIssuesLoaded,
  };
  const positions = input.payload.positions.map((position) => {
    const { position: next, unresolved } = enrichPosition(position, positionContext);
    if (unresolved && position.assigneeId) {
      unresolvedAssigneeIds.push(position.assigneeId);
    }
    return next;
  });

  const notes = input.payload.notes.map((note) => {
    const assignee = resolveAssignee(note.assigneeId, lookup);
    if (!assignee) {
      return note;
    }
    return { ...note, assigneeName: assignee.name };
  });

  const weekendDays = buildSprintContextWeekendDays(
    input.payload.meta.sprintWindow?.startDate,
    input.payload.meta.sprintWindow?.endDate
  );
  if (
    input.payload.meta.sprintWindow?.startDate &&
    input.payload.meta.sprintWindow?.endDate &&
    calendarDays.length === 0
  ) {
    softWarnings.push('calendar_days_unavailable: could not map working days from sprint window');
  }

  const { holidayCountry, scale } = await loadOrgPlannerSettings(input.organizationId);
  const { holidayDays, warning: holidaysWarning } = await loadSprintContextHolidayDays({
    calendarDays,
    country: holidayCountry,
  });
  if (holidaysWarning) {
    softWarnings.push(holidaysWarning);
  }

  const agenda = buildSprintContextAgenda(positions, calendarDays);
  const emptyPlan =
    positions.length === 0 &&
    notes.length === 0 &&
    input.payload.taskLinks.length === 0 &&
    input.payload.sprintGoals.delivery.length === 0 &&
    input.payload.sprintGoals.discovery.length === 0;

  const teamMembers = await loadSprintContextTeamMembers({
    boardId: input.payload.meta.boardId,
    organizationId: input.organizationId,
  });

  const unplannedTasks = buildUnplannedTasks(
    input.payload,
    { issuesByKey, loaded: trackerIssuesLoaded },
    lookup,
    { calendarDays, scale }
  );
  const warnings = collectSprintContextWarnings({
    emptyPlan,
    offBoardAssignees: collectOffBoardUnplannedAssignees(unplannedTasks, { positions, teamMembers }),
    softWarnings,
    unresolvedAssigneeIds: [...new Set(unresolvedAssigneeIds)],
  });

  const enrichedBase = {
    ...input.payload,
    agenda,
    meta: {
      ...input.payload.meta,
      ...(calendarDays.length > 0 ? { calendarDays } : {}),
      holidayCountry,
      ...(holidayDays.length > 0 ? { holidayDays } : {}),
      ...sprintContextTodayMeta(today),
      ...(weekendDays.length > 0 ? { weekendDays } : {}),
      ...(warnings.length > 0 ? { warnings } : {}),
    },
    notes,
    positions,
    ...(teamMembers.length > 0 ? { teamMembers } : {}),
    unplannedTasks,
  };

  return {
    ...enrichedBase,
    capacity: stampCapacityWithTeamRoles(
      buildSprintContextCapacity(enrichedBase),
      teamMembers
    ),
  };
}
