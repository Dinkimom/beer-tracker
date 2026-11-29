import type { TrackerTestingFlowMode } from './testingFlowMode';
import type { BurndownDayChangelogItem } from '@/lib/api/types';
import type { IssueTrackerBurndownIssue } from '@/lib/issueTrackerProvider/changelogTypes';
import type { SprintTaskCompletionRules } from '@/lib/sprints/sprintTaskCompletion';

import {
  computeBurndownFromChangelog,
  computeSprintTimelineTotals,
  type BurndownDataPoint,
  type SprintTimelineTotals,
} from '@/lib/burndown/computeBurndownFromChangelog';


export function buildCreateSprintApiResponse(sprint: unknown): {
  sprint: unknown;
  success: true;
} {
  return {
    sprint,
    success: true,
  };
}

export interface BurndownApiResponse {
  currentSP: number;
  currentTP: number;
  dailyChangelog: Record<string, BurndownDayChangelogItem[]>;
  dataPoints: BurndownDataPoint[];
  initialSP: number;
  initialTP: number;
  sprintInfo: {
    endDate: string;
    name: string;
    startDate: string;
  };
  sprintTimelineTotals: SprintTimelineTotals;
  testingFlowMode: TrackerTestingFlowMode;
}

export function buildEmptyBurndownDataPoints(
  startDateTime: string,
  endDateTime: string
): BurndownDataPoint[] {
  const startDate = new Date(startDateTime);
  const endDate = new Date(endDateTime);
  const emptyDataPoints: BurndownDataPoint[] = [];
  for (const day = new Date(startDate); day <= endDate; day.setDate(day.getDate() + 1)) {
    const cur = new Date(day);
    emptyDataPoints.push({
      date: new Date(cur.getFullYear(), cur.getMonth(), cur.getDate()).toISOString(),
      dateKey: `${cur.getFullYear()}-${String(cur.getMonth() + 1).padStart(2, '0')}-${String(cur.getDate()).padStart(2, '0')}`,
      remainingSP: 0,
      remainingTP: 0,
    });
  }
  return emptyDataPoints;
}

export const EMPTY_SPRINT_TIMELINE_TOTALS: SprintTimelineTotals = {
  doneSP: 0,
  doneTP: 0,
  remainingSP: 0,
  remainingTP: 0,
  totalSP: 0,
  totalTP: 0,
};

export const BURNDOWN_API_RESPONSE_KEYS = [
  'currentSP',
  'currentTP',
  'dailyChangelog',
  'dataPoints',
  'initialSP',
  'initialTP',
  'sprintInfo',
  'sprintTimelineTotals',
  'testingFlowMode',
] as const satisfies ReadonlyArray<keyof BurndownApiResponse>;

export function buildBurndownApiResponse(input: BurndownApiResponse): BurndownApiResponse {
  return {
    currentSP: input.currentSP,
    currentTP: input.currentTP,
    dailyChangelog: input.dailyChangelog,
    dataPoints: input.dataPoints,
    initialSP: input.initialSP,
    initialTP: input.initialTP,
    sprintInfo: input.sprintInfo,
    sprintTimelineTotals: { ...input.sprintTimelineTotals },
    testingFlowMode: input.testingFlowMode,
  };
}

export function buildComputedBurndownApiResponse(input: {
  completionRules?: SprintTaskCompletionRules | null;
  issueSummaries: Map<string, string>;
  sprintEndDate: Date;
  sprintEndTime: number;
  sprintIdForMatch: string | undefined;
  sprintInfo: BurndownApiResponse['sprintInfo'];
  sprintName: string;
  sprintStartDate: Date;
  sprintStartTime: number;
  testingFlowMode: TrackerTestingFlowMode;
  ytrackerIssues: IssueTrackerBurndownIssue[];
}): BurndownApiResponse {
  const computed = computeBurndownFromChangelog({
    completionRules: input.completionRules,
    issueSummaries: input.issueSummaries,
    sprintEndDate: input.sprintEndDate,
    sprintEndTime: input.sprintEndTime,
    sprintIdForMatch: input.sprintIdForMatch,
    sprintName: input.sprintName,
    sprintStartDate: input.sprintStartDate,
    sprintStartTime: input.sprintStartTime,
    ytrackerIssues: input.ytrackerIssues,
  });
  const sprintTimelineTotals = computeSprintTimelineTotals(input.ytrackerIssues, {
    completionRules: input.completionRules,
    sprintId: input.sprintIdForMatch,
    sprintName: input.sprintName,
    sprintStartTime: input.sprintStartTime,
    windowEndMs: input.sprintEndTime,
    windowStartMs: input.sprintStartTime,
  });
  return buildBurndownApiResponse({
    currentSP: computed.currentSP,
    currentTP: computed.currentTP,
    dailyChangelog: computed.dailyChangelog,
    dataPoints: computed.dataPoints,
    initialSP: computed.initialSP,
    initialTP: computed.initialTP,
    sprintInfo: input.sprintInfo,
    sprintTimelineTotals,
    testingFlowMode: input.testingFlowMode,
  });
}
