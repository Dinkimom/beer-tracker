'use client';

import type { Task } from '@/types';

import { useI18n } from '@/contexts/LanguageContext';
import { TaskInfoSidebarActivity } from '@/features/task/components/TaskInfoSidebar/TaskInfoSidebarActivity';
import { TaskInfoSidebarChecklist } from '@/features/task/components/TaskInfoSidebar/TaskInfoSidebarChecklist';
import { TaskInfoSidebarDescriptionField } from '@/features/task/components/TaskInfoSidebar/TaskInfoSidebarDescriptionField';
import { TaskInfoSidebarFields } from '@/features/task/components/TaskInfoSidebar/TaskInfoSidebarFields';
import { TaskInfoSidebarHeader } from '@/features/task/components/TaskInfoSidebar/TaskInfoSidebarHeader';
import { TaskInfoSidebarLinks } from '@/features/task/components/TaskInfoSidebar/TaskInfoSidebarLinks';
import { TaskInfoSidebarSection } from '@/features/task/components/TaskInfoSidebar/TaskInfoSidebarSection';
import { TaskInfoSidebarTimestamps } from '@/features/task/components/TaskInfoSidebar/TaskInfoSidebarTimestamps';
import { TaskInfoSidebarTitleField } from '@/features/task/components/TaskInfoSidebar/TaskInfoSidebarTitleField';
import { TaskInfoSidebarTransitions } from '@/features/task/components/TaskInfoSidebar/TaskInfoSidebarTransitions';
import { useTaskInfoSidebarDetailTask } from '@/features/task/components/TaskInfoSidebar/useTaskInfoSidebarDetailTask';

interface TaskInfoSidebarPanelProps {
  task: Task;
  onClose: () => void;
  onFieldsSaved?: (fields: { description?: string; name?: string }) => void;
  onStatusChange?: (
    taskId: string,
    transitionId: string,
    targetStatusKey?: string,
    targetStatusDisplay?: string,
    screenId?: string
  ) => Promise<void>;
}

export function TaskInfoSidebarPanel({
  task,
  onClose,
  onFieldsSaved,
  onStatusChange,
}: TaskInfoSidebarPanelProps) {
  const { t } = useI18n();
  const { applySavedFields, checklistItems, isDescriptionLoading, task: detailTask, toggleChecklistItem } =
    useTaskInfoSidebarDetailTask(task);

  const handleFieldsSaved = (fields: { description?: string; name?: string }) => {
    applySavedFields(fields);
    onFieldsSaved?.(fields);
  };

  return (
    <aside
      aria-label={t('sprintPlanner.taskInfo.title')}
      className="flex h-full w-full flex-col bg-white dark:bg-gray-800"
    >
      <TaskInfoSidebarHeader task={detailTask} onClose={onClose} />

      <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">
        <TaskInfoSidebarTitleField task={detailTask} onFieldsSaved={handleFieldsSaved} />
        <TaskInfoSidebarTransitions task={detailTask} onStatusChange={onStatusChange} />
        <TaskInfoSidebarTimestamps task={detailTask} />
        <TaskInfoSidebarFields task={detailTask} />
        <TaskInfoSidebarSection title={t('sprintPlanner.taskInfo.description')}>
          <TaskInfoSidebarDescriptionField
            isDescriptionLoading={isDescriptionLoading}
            task={detailTask}
            onFieldsSaved={handleFieldsSaved}
          />
        </TaskInfoSidebarSection>
        <TaskInfoSidebarChecklist items={checklistItems} onToggle={toggleChecklistItem} />
        <TaskInfoSidebarLinks task={detailTask} />
        {detailTask.isLocalTask ? null : <TaskInfoSidebarActivity task={detailTask} />}
      </div>
    </aside>
  );
}
