'use client';

import type { Task } from '@/types';

import { useI18n } from '@/contexts/LanguageContext';
import {
  buildTaskInfoDetailRows,
  buildTaskInfoTrackerFieldRows,
} from '@/features/task/components/TaskInfoSidebar/taskInfoFieldRows';
import { TaskInfoSidebarFieldRows } from '@/features/task/components/TaskInfoSidebar/TaskInfoSidebarFieldRows';
import { TaskInfoSidebarSection } from '@/features/task/components/TaskInfoSidebar/TaskInfoSidebarSection';
import { usePlannerIntegrationRules } from '@/hooks/usePlannerIntegrationRules';
import { usePlannerTrackerFields } from '@/hooks/usePlannerTrackerFields';
import { intlLocaleFor } from '@/lib/i18n/model';

interface TaskInfoSidebarFieldsProps {
  task: Task;
}

/** «Сведения» (встроенные поля) и «Поля трекера» (всё остальное заполненное, с названиями из каталога). */
export function TaskInfoSidebarFields({ task }: TaskInfoSidebarFieldsProps) {
  const { language, t } = useI18n();
  const locale = intlLocaleFor(language);
  const { fields: catalog, organizationId } = usePlannerTrackerFields();
  const estimateFields = usePlannerIntegrationRules(organizationId).data?.estimateFields;

  const detailRows = buildTaskInfoDetailRows(
    task,
    {
      assignee: t('sprintPlanner.taskInfo.assignee'),
      deadline: t('sprintPlanner.taskInfo.deadline'),
      epic: t('sprintPlanner.taskInfo.epic'),
      mergeRequest: t('sprintPlanner.taskInfo.mergeRequest'),
      priority: t('sprintPlanner.taskInfo.priority'),
      productTeam: t('sprintPlanner.taskInfo.productTeam'),
      qaEngineer: t('sprintPlanner.taskInfo.qaEngineer'),
      resolution: t('sprintPlanner.taskInfo.resolution'),
      sprint: t('sprintPlanner.taskInfo.sprint'),
      stage: t('sprintPlanner.taskInfo.stage'),
      start: t('sprintPlanner.taskInfo.start'),
      storyPoints: t('sprintPlanner.taskInfo.storyPoints'),
      tags: t('sprintPlanner.taskInfo.tags'),
      team: t('sprintPlanner.taskInfo.team'),
      testPoints: t('sprintPlanner.taskInfo.testPoints'),
      type: t('sprintPlanner.taskInfo.type'),
    },
    locale
  );
  const trackerRows = task.isLocalTask
    ? []
    : buildTaskInfoTrackerFieldRows(task, catalog, locale, {
        estimateFieldIds: [estimateFields?.devFieldId, estimateFields?.qaFieldId],
        hasStart: Boolean(task.start?.trim()),
      });

  return (
    <>
      <TaskInfoSidebarSection title={t('sprintPlanner.taskInfo.details')}>
        <TaskInfoSidebarFieldRows rows={detailRows} />
      </TaskInfoSidebarSection>
      {trackerRows.length > 0 ? (
        <TaskInfoSidebarSection
          count={String(trackerRows.length)}
          title={t('sprintPlanner.taskInfo.trackerFields')}
        >
          <TaskInfoSidebarFieldRows rows={trackerRows} />
        </TaskInfoSidebarSection>
      ) : null}
    </>
  );
}
