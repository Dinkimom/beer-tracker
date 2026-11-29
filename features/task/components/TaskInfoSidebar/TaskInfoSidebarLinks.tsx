'use client';

import type { TaskInfoLinkedIssue } from '@/features/task/components/TaskInfoSidebar/taskInfoLinks';
import type { Task } from '@/types';

import { useQuery } from '@tanstack/react-query';
import { observer } from 'mobx-react-lite';

import { Avatar, getAvatarVariantForDeveloper } from '@/components/Avatar';
import { Icon } from '@/components/Icon';
import { OverflowTooltip } from '@/components/OverflowTooltip';
import { StatusTag } from '@/components/StatusTag';
import { useTrackerWebUrlContext } from '@/contexts/IssueTrackerProviderKindContext';
import { useI18n } from '@/contexts/LanguageContext';
import { useSprintBoard } from '@/features/sprint/model/SprintBoardContext';
import { buildTaskInfoLinkGroups } from '@/features/task/components/TaskInfoSidebar/taskInfoLinks';
import { TaskInfoSidebarSection } from '@/features/task/components/TaskInfoSidebar/TaskInfoSidebarSection';
import { getTaskTrackerDisplayKey, getTrackerIssueUrlByKey, taskStatusLabel } from '@/features/task/utils/taskUtils';
import { fetchIssueLinks } from '@/lib/api/issues';
import { useRootStore } from '@/lib/layers';
import { getInitials } from '@/utils/displayUtils';

interface TaskInfoSidebarLinksProps {
  task: Task;
}

const ROW_CLASS = 'flex min-w-0 items-center gap-2 px-2.5 py-2 text-sm';
const KEY_CLASS = 'shrink-0 font-medium text-blue-600 dark:text-blue-400';

/**
 * Связанные задачи группами по типу связи, как в трекере. Задача с доски — со статусом и исполнителем
 * и открывает свою панель; задача вне доски — тем, что трекер отдал вместе со связью, и ссылкой в трекер.
 */
export const TaskInfoSidebarLinks = observer(function TaskInfoSidebarLinks({ task }: TaskInfoSidebarLinksProps) {
  const { t } = useI18n();
  const board = useSprintBoard();
  const { overlays } = useRootStore().sprintPlannerUi;
  const tracker = useTrackerWebUrlContext();
  const issueKey = getTaskTrackerDisplayKey(task);
  const { data: edges = [] } = useQuery({
    enabled: !task.isLocalTask && Boolean(issueKey),
    queryFn: () => fetchIssueLinks(issueKey),
    queryKey: ['issue-links', issueKey],
    staleTime: 60 * 1000,
  });

  const groups = buildTaskInfoLinkGroups(edges, issueKey, t, t('sprintPlanner.taskInfo.linksOther'));
  if (groups.length === 0) {
    return null;
  }
  const total = groups.reduce((sum, group) => sum + group.issues.length, 0);

  const renderIssue = (issue: TaskInfoLinkedIssue) => {
    const boardTask = board.tasksMap.get(issue.key);
    const summary = boardTask?.name ?? issue.summary ?? '';
    const developer = boardTask?.assignee
      ? board.developers.find((item) => item.id === boardTask.assignee)
      : undefined;
    const assigneeName = developer?.name ?? boardTask?.assigneeName;
    const content = (
      <>
        <span className={KEY_CLASS}>{issue.key}</span>
        <OverflowTooltip content={summary}>
          <span className="min-w-0 flex-1 truncate text-gray-800 dark:text-gray-100">{summary}</span>
        </OverflowTooltip>
        {boardTask ? (
          <StatusTag
            label={taskStatusLabel(boardTask)}
            status={boardTask.originalStatus}
            statusColorKey={boardTask.statusColorKey}
          />
        ) : (
          <StatusTag status={issue.status} />
        )}
        {assigneeName ? (
          <Avatar
            avatarUrl={developer?.avatarUrl}
            initials={getInitials(assigneeName)}
            initialsVariant={developer ? getAvatarVariantForDeveloper(developer) : 'default'}
            size="xs"
            title={assigneeName}
          />
        ) : null}
      </>
    );
    if (boardTask) {
      return (
        <button
          className={`${ROW_CLASS} w-full cursor-pointer text-left transition-colors hover:bg-gray-100 active:bg-gray-200 dark:hover:bg-gray-700 dark:active:bg-gray-600`}
          type="button"
          onClick={() => overlays.openTaskInfoPanel(boardTask)}
        >
          {content}
        </button>
      );
    }
    const url = getTrackerIssueUrlByKey(issue.key, tracker);
    return url ? (
      <a
        className={`${ROW_CLASS} transition-colors hover:bg-gray-100 active:bg-gray-200 dark:hover:bg-gray-700 dark:active:bg-gray-600`}
        href={url}
        rel="noopener noreferrer"
        target="_blank"
      >
        {content}
        {/* Строка задачи вне доски уводит в трекер — стрелка отличает её от строк, открывающих панель. */}
        <Icon aria-hidden className="h-3.5 w-3.5 shrink-0 -rotate-45 text-ds-text-muted" name="arrow-right" />
        <span className="sr-only">{t('sprintPlanner.taskInfo.opensInTracker')}</span>
      </a>
    ) : (
      <div className={ROW_CLASS}>{content}</div>
    );
  };

  return (
    <TaskInfoSidebarSection count={String(total)} title={t('sprintPlanner.taskInfo.links')}>
      {groups.map((group) => (
        <div key={group.caption} className="mt-4 first:mt-2" data-task-info-links={group.caption}>
          <p className="mb-2 text-xs font-medium text-ds-text-muted first-letter:uppercase">{group.caption}</p>
          <ul className="divide-y divide-ds-border-subtle overflow-hidden rounded-lg border border-ds-border-subtle">
            {group.issues.map((issue) => (
              <li key={issue.id}>{renderIssue(issue)}</li>
            ))}
          </ul>
        </div>
      ))}
    </TaskInfoSidebarSection>
  );
});
