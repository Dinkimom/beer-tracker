'use client';

import type { TaskInfoActivityFilter } from '@/features/task/components/TaskInfoSidebar/taskInfoActivity';
import type { Task } from '@/types';
import type { IssueChangelogWithComments } from '@/types/tracker';

import { useQuery, useQueryClient } from '@tanstack/react-query';
import { observer } from 'mobx-react-lite';
import { useState } from 'react';

import { Button } from '@/components/Button';
import { useIssueTrackerProviderCapabilities } from '@/contexts/IssueTrackerProviderKindContext';
import { useI18n } from '@/contexts/LanguageContext';
import { glassLensControlClass } from '@/features/context-menu/contextMenuClasses';
import { useSprintBoard } from '@/features/sprint/model/SprintBoardContext';
import { buildTaskInfoActivity } from '@/features/task/components/TaskInfoSidebar/taskInfoActivity';
import { TaskInfoSidebarActivityItem } from '@/features/task/components/TaskInfoSidebar/TaskInfoSidebarActivityItem';
import { TaskInfoSidebarCommentComposer } from '@/features/task/components/TaskInfoSidebar/TaskInfoSidebarCommentComposer';
import { TaskInfoSidebarSection } from '@/features/task/components/TaskInfoSidebar/TaskInfoSidebarSection';
import { getTaskTrackerDisplayKey } from '@/features/task/utils/taskUtils';
import { fetchIssueChangelog } from '@/lib/api/issues';

interface TaskInfoSidebarActivityProps {
  task: Task;
}

const FILTERS: TaskInfoActivityFilter[] = ['all', 'comments', 'history'];
/** История задачи бывает в сотни записей — показываем порциями. */
const PAGE_SIZE = 20;
const EMPTY_ACTIVITY: IssueChangelogWithComments = { changelog: [], comments: [] };

/** «Активность»: комментарии и история изменений задачи из трекера, поле нового комментария. */
export const TaskInfoSidebarActivity = observer(function TaskInfoSidebarActivity({
  task,
}: TaskInfoSidebarActivityProps) {
  const { t } = useI18n();
  const { developers } = useSprintBoard();
  const { supportsIssueComments } = useIssueTrackerProviderCapabilities();
  const queryClient = useQueryClient();
  const [filter, setFilter] = useState<TaskInfoActivityFilter>('all');
  const [shown, setShown] = useState(PAGE_SIZE);
  const issueKey = getTaskTrackerDisplayKey(task);
  const queryKey = ['issue-activity', issueKey];
  const { data = EMPTY_ACTIVITY, isPending } = useQuery({
    enabled: Boolean(issueKey),
    queryFn: () => fetchIssueChangelog(issueKey, { refresh: true }),
    queryKey,
    staleTime: 60 * 1000,
  });

  const items = buildTaskInfoActivity(data, filter, t('sprintPlanner.taskInfo.unknownAuthor'));

  return (
    <TaskInfoSidebarSection title={t('sprintPlanner.taskInfo.activity')}>
      <div className="mt-1 flex flex-wrap gap-1" role="tablist">
        {FILTERS.map((id) => (
          <Button
            key={id}
            aria-selected={filter === id}
            className={`shrink-0 px-2 py-1.5 text-xs leading-none ${glassLensControlClass(filter === id)}`}
            role="tab"
            type="button"
            variant="outline"
            onClick={() => {
              setFilter(id);
              setShown(PAGE_SIZE);
            }}
          >
            {t(`sprintPlanner.taskInfo.activityFilters.${id}`)}
          </Button>
        ))}
      </div>
      {supportsIssueComments && filter !== 'history' ? (
        <TaskInfoSidebarCommentComposer
          issueKey={issueKey}
          onPosted={(next) => queryClient.setQueryData(queryKey, next)}
        />
      ) : null}
      {items.length === 0 ? (
        <p className="py-3 text-sm text-ds-text-muted">
          {isPending ? t('sprintPlanner.taskInfo.activityLoading') : t('sprintPlanner.taskInfo.activityEmpty')}
        </p>
      ) : (
        <ul className="mt-1 divide-y divide-ds-border-subtle">
          {items.slice(0, shown).map((item) => (
            <TaskInfoSidebarActivityItem key={item.id} developers={developers} item={item} />
          ))}
        </ul>
      )}
      {items.length > shown ? (
        <Button size="sm" type="button" variant="ghost" onClick={() => setShown((count) => count + PAGE_SIZE)}>
          {t('sprintPlanner.taskInfo.activityShowMore', { count: items.length - shown })}
        </Button>
      ) : null}
    </TaskInfoSidebarSection>
  );
});
