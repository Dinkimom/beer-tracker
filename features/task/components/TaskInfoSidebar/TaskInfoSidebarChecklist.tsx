'use client';

import type { ChecklistItem } from '@/types/tracker';

import { Icon } from '@/components/Icon';
import { useI18n } from '@/contexts/LanguageContext';
import { TaskInfoSidebarSection } from '@/features/task/components/TaskInfoSidebar/TaskInfoSidebarSection';

interface TaskInfoSidebarChecklistProps {
  items: readonly ChecklistItem[];
}

/** Чеклист задачи из трекера, только чтение. Без пунктов блока нет. */
export function TaskInfoSidebarChecklist({ items }: TaskInfoSidebarChecklistProps) {
  const { t } = useI18n();
  if (items.length === 0) {
    return null;
  }
  const done = items.filter((item) => item.checked).length;

  return (
    <TaskInfoSidebarSection count={`${done}/${items.length}`} title={t('sprintPlanner.taskInfo.checklist')}>
      <ul className="text-sm">
        {items.map((item) => (
          <li key={item.id} className="flex items-start gap-2 py-1">
            <span
              className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                item.checked
                  ? 'border-blue-600 bg-blue-600 text-white dark:border-blue-500 dark:bg-blue-500'
                  : 'border-gray-300 dark:border-gray-500'
              }`}
            >
              {item.checked ? <Icon className="h-3 w-3" name="check-bold" /> : null}
            </span>
            <span className="sr-only">
              {item.checked
                ? t('sprintPlanner.taskInfo.checklistDone')
                : t('sprintPlanner.taskInfo.checklistNotDone')}
            </span>
            <span
              className={`min-w-0 break-words ${
                item.checked ? 'text-ds-text-muted line-through' : 'text-gray-800 dark:text-gray-100'
              }`}
            >
              {item.text}
            </span>
          </li>
        ))}
      </ul>
    </TaskInfoSidebarSection>
  );
}
