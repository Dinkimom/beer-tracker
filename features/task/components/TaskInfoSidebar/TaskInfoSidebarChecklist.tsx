'use client';

import type { ChecklistItem } from '@/types/tracker';

import toast from 'react-hot-toast';

import { Icon } from '@/components/Icon';
import { useI18n } from '@/contexts/LanguageContext';
import { TaskInfoSidebarSection } from '@/features/task/components/TaskInfoSidebar/TaskInfoSidebarSection';

interface TaskInfoSidebarChecklistProps {
  items: readonly ChecklistItem[];
  /** Отметить пункт в трекере; `false` — не получилось. */
  onToggle: (itemId: string, checked: boolean) => Promise<boolean>;
}

/** Чеклист задачи из трекера: пункт отмечается и снимается нажатием. Без пунктов блока нет. */
export function TaskInfoSidebarChecklist({ items, onToggle }: TaskInfoSidebarChecklistProps) {
  const { t } = useI18n();
  if (items.length === 0) {
    return null;
  }
  const done = items.filter((item) => item.checked).length;

  const toggle = (item: ChecklistItem) => {
    onToggle(item.id, !item.checked)
      .then((saved) => {
        if (!saved) {
          toast.error(t('sprintPlanner.taskInfo.checklistSaveFailed'));
        }
      })
      .catch(() => undefined);
  };

  return (
    <TaskInfoSidebarSection count={`${done}/${items.length}`} title={t('sprintPlanner.taskInfo.checklist')}>
      <ul className="text-sm">
        {items.map((item) => (
          <li key={item.id}>
            <button
              aria-checked={item.checked}
              className="-mx-2 flex w-[calc(100%+1rem)] cursor-pointer items-start gap-2 rounded-md px-2 py-1 text-left transition-colors hover:bg-gray-100 active:bg-gray-200 dark:hover:bg-gray-700 dark:active:bg-gray-600"
              role="checkbox"
              type="button"
              onClick={() => toggle(item)}
            >
              <span
                className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                  item.checked
                    ? 'border-blue-600 bg-blue-600 text-white dark:border-blue-500 dark:bg-blue-500'
                    : 'border-gray-300 dark:border-gray-500'
                }`}
              >
                {item.checked ? <Icon className="h-3 w-3" name="check-bold" /> : null}
              </span>
              <span
                className={`min-w-0 break-words ${
                  item.checked ? 'text-ds-text-muted line-through' : 'text-gray-800 dark:text-gray-100'
                }`}
              >
                {item.text}
              </span>
            </button>
          </li>
        ))}
      </ul>
    </TaskInfoSidebarSection>
  );
}
