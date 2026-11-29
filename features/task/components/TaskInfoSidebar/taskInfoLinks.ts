import type { IssueLinkBatchEdge } from '@/lib/api/issues';

import { resolveTaskLinkRelationshipCaption } from '@/features/swimlane/utils/task-arrows/taskLinkRelationshipLabel';

export interface TaskInfoLinkedIssue {
  id: string;
  key: string;
  status?: string;
  summary?: string;
}

interface TaskInfoLinkGroup {
  /** Тип связи глазами открытой задачи: «Блокирует», «has to be done after». */
  caption: string;
  issues: TaskInfoLinkedIssue[];
}

/**
 * Связи задачи группами по типу, как в трекере: под подписью типа — связанные задачи.
 * Группы идут в порядке первой встречи, связь без типа попадает в `fallbackCaption`.
 */
export function buildTaskInfoLinkGroups(
  edges: readonly IssueLinkBatchEdge[],
  issueKey: string,
  translate: (key: string) => string,
  fallbackCaption: string
): TaskInfoLinkGroup[] {
  const groups = new Map<string, TaskInfoLinkedIssue[]>();
  for (const edge of edges) {
    const key = edge.fromIssueKey === issueKey ? edge.toIssueKey : edge.fromIssueKey;
    if (!key || key === issueKey) {
      continue;
    }
    const caption =
      resolveTaskLinkRelationshipCaption({
        fromTaskId: edge.fromIssueKey,
        relationship: edge.relationship,
        relationshipLabel: edge.relationshipLabel,
        startTaskId: edge.fromIssueKey,
        toTaskId: edge.toIssueKey,
        translate,
      }) ?? fallbackCaption;
    const issues = groups.get(caption) ?? [];
    issues.push({ id: edge.id, key, status: edge.linkedStatus, summary: edge.linkedSummary });
    groups.set(caption, issues);
  }
  return [...groups].map(([caption, issues]) => ({ caption, issues }));
}
