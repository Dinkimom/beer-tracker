import type { IssueTrackerIssue } from '@/lib/issueTrackerProvider/types';
import type { SprintTaskCompletionRules } from '@/lib/sprints/sprintTaskCompletion';
import type { TrackerIntegrationStored } from '@/lib/trackerIntegration';
import type { Task } from '@/types';
import type { NextRequest } from 'next/server';

import {
  getIssueTrackerProviderClientForOrganization,
  getIssueTrackerProviderClientFromRequest,
} from '@/lib/issueTrackerProvider/clientFactory';
import { resolutionFromCustomFields } from '@/lib/issueTrackerProvider/mapIssueTrackerIssueToTask';
import { loadSprintTaskCompletionRules } from '@/lib/sprints/loadSprintTaskCompletionRules';
import { boardCardTask } from '@/lib/sprints/sprintContextBoardCards';
import { loadTrackerIntegrationForOrganization } from '@/lib/trackerIntegration';

/** Задача трекера в том виде, в каком её читает контекст спринта. */
export interface SprintContextIssueInfo {
  assigneeDisplay: string | null;
  assigneeTrackerId: string | null;
  /** Поля, по которым доска ставит карточку задаче без позиции (даты и оценка, как в планере). */
  boardTask: ReturnType<typeof boardCardTask>;
  createdAt: string | null;
  inSprint: boolean;
  issueType: string | null;
  /** Метки задачи в трекере (Jira labels, теги Трекера). */
  labels: string[];
  parentKey: string | null;
  priority: string | null;
  qaEngineerDisplay: string | null;
  resolution: string | null;
  sprintHistory: Array<{ name: string; sprintId: string }>;
  statusDisplay: string | null;
  statusId: string | null;
  statusKey: string | null;
  statusTypeKey: string | null;
  storyPoints: number | null;
  summary: string;
  testPoints: number | null;
}

function issueTypeLabel(issue: IssueTrackerIssue): string | null {
  const display = issue.type?.display?.trim();
  if (display) {
    return display;
  }
  const key = issue.type?.key?.trim();
  return key || null;
}

export function mapSprintHistory(
  sprint: IssueTrackerIssue['sprint']
): Array<{ name: string; sprintId: string }> {
  if (!sprint) {
    return [];
  }
  const rows = Array.isArray(sprint) ? sprint : [sprint];
  const byId = new Map<string, { name: string; sprintId: string }>();
  for (const row of rows) {
    if (typeof row === 'string') {
      const id = row.trim();
      if (id) {
        byId.set(id, { name: id, sprintId: id });
      }
      continue;
    }
    const sprintId = String(row.id ?? '').trim();
    if (!sprintId) {
      continue;
    }
    byId.set(sprintId, {
      name: row.display?.trim() || sprintId,
      sprintId,
    });
  }
  return [...byId.values()];
}

/**
 * Оценки и метки — как на доске: через настройки интеграции организации (в Jira оценки лежат
 * в своих полях, сырой задаче они неизвестны).
 */
type MapIssueToTask = (issue: IssueTrackerIssue) => Task;

function mapSprintContextIssueInfo(issue: IssueTrackerIssue, inSprint: boolean, toTask: MapIssueToTask): SprintContextIssueInfo {
  const task = toTask(issue);
  return {
    assigneeDisplay: issue.assignee?.display?.trim() || null,
    assigneeTrackerId: issue.assignee?.id?.trim() || null,
    boardTask: boardCardTask(task),
    createdAt: issue.createdAt?.trim() || null,
    inSprint,
    issueType: issueTypeLabel(issue),
    labels: task.trackerTags ?? [],
    parentKey: issue.parent?.key?.trim() || null,
    priority: issue.priority?.display?.trim() || issue.priority?.key?.trim() || null,
    qaEngineerDisplay: issue.qaEngineer?.display?.trim() || null,
    resolution: resolutionFromCustomFields(issue.customFields)?.trim() || null,
    sprintHistory: mapSprintHistory(issue.sprint),
    statusDisplay: issue.status?.display?.trim() || null,
    statusId: issue.status?.id?.trim() || null,
    statusKey: issue.status?.key?.trim() || null,
    statusTypeKey: issue.statusType?.key?.trim() || null,
    storyPoints: task.storyPoints ?? null,
    summary: issue.summary?.trim() || issue.key,
    testPoints: task.testPoints ?? null,
  };
}

function mapIssuesByKey(issues: IssueTrackerIssue[], toTask: MapIssueToTask): Map<string, SprintContextIssueInfo> {
  const map = new Map<string, SprintContextIssueInfo>();
  for (const issue of issues) {
    if (!issue.key) {
      continue;
    }
    map.set(issue.key, mapSprintContextIssueInfo(issue, true, toTask));
  }
  return map;
}

/** Настройки интеграции не загрузились — оценки берём как отдал трекер, контекст не падает. */
async function softLoadTrackerIntegration(organizationId: string): Promise<TrackerIntegrationStored | null> {
  try {
    return await loadTrackerIntegrationForOrganization(organizationId);
  } catch (error) {
    console.warn('[sprint-context] tracker integration:', error);
    return null;
  }
}

/** Задачи спринта из трекера и недостающие задачи карточек доски; сбой трекера — предупреждение, не ошибка. */
export async function softLoadSprintIssues(input: {
  organizationId: string;
  request: NextRequest | null;
  sprintId: number;
  sprintStatus?: string;
  taskIds: string[];
  useStoredTracker: boolean;
}): Promise<{
  /** Справочник статусов для канона «сделано»; null — не загрузился. */
  completionRules: SprintTaskCompletionRules | null;
  issuesByKey: Map<string, SprintContextIssueInfo>;
  loaded: boolean;
  warning?: string;
}> {
  try {
    const issueTracker = input.useStoredTracker
      ? await getIssueTrackerProviderClientForOrganization(input.organizationId)
      : await getIssueTrackerProviderClientFromRequest(input.request!);
    const [issues, integration] = await Promise.all([
      issueTracker.getTasksInSprintWithParents(input.sprintId, { sprintStatus: input.sprintStatus }),
      softLoadTrackerIntegration(input.organizationId),
    ]);
    const toTask: MapIssueToTask = (issue) => issueTracker.mapIssueToTask(issue, integration);
    const issuesByKey = mapIssuesByKey(issues, toTask);
    const completionRules = await loadSprintTaskCompletionRules(input.organizationId, issueTracker).catch(
      (error: unknown) => {
        console.warn(`[sprint-context] soft status catalog(${input.sprintId}):`, error);
        return null;
      }
    );

    const missing = input.taskIds.filter((taskId) => taskId && !issuesByKey.has(taskId));
    if (missing.length > 0) {
      await Promise.all(
        missing.slice(0, 40).map(async (taskId) => {
          try {
            const issue = await issueTracker.getIssue(taskId);
            if (!issue?.key) {
              return;
            }
            issuesByKey.set(issue.key, mapSprintContextIssueInfo(issue, false, toTask));
          } catch (error) {
            console.warn(`[sprint-context] soft getIssue(${taskId}):`, error);
          }
        })
      );
    }

    const stillMissing = input.taskIds.filter((taskId) => taskId && !issuesByKey.has(taskId));
    if (stillMissing.length > 0) {
      return {
        completionRules,
        issuesByKey,
        loaded: true,
        warning: `tracker_issues_partial: missing summaries for ${stillMissing.slice(0, 8).join(', ')}${
          stillMissing.length > 8 ? ', …' : ''
        }`,
      };
    }
    return { completionRules, issuesByKey, loaded: true };
  } catch (error) {
    console.warn(`[sprint-context] soft issues(${input.sprintId}):`, error);
    return {
      completionRules: null,
      issuesByKey: new Map(),
      loaded: false,
      warning: `tracker_issues_unavailable: could not load issue summaries for sprint ${input.sprintId}`,
    };
  }
}
