'use client';

import type { Task } from '@/types';

import { useI18n } from '@/contexts/LanguageContext';
import {
  buildTaskInfoTimestampsLine,
  formatTaskInfoDateTime,
} from '@/features/task/components/TaskInfoSidebar/taskInfoSidebarFormatters';
import { intlLocaleFor } from '@/lib/i18n/model';

interface TaskInfoSidebarTimestampsProps {
  task: Task;
}

export function TaskInfoSidebarTimestamps({ task }: TaskInfoSidebarTimestampsProps) {
  const { language, t } = useI18n();
  const locale = intlLocaleFor(language);
  const relativeLabels = {
    todayAt: (time: string) => t('sprintPlanner.taskInfo.dateTodayAt', { time }),
    yesterdayAt: (time: string) => t('sprintPlanner.taskInfo.dateYesterdayAt', { time }),
  };

  const line = buildTaskInfoTimestampsLine(
    formatTaskInfoDateTime(task.createdAt, locale, relativeLabels),
    formatTaskInfoDateTime(task.updatedAt, locale, relativeLabels),
    t
  );

  if (!line) {
    return null;
  }

  return <p className="border-t border-ds-border-subtle pt-3 text-xs text-ds-text-muted">{line}</p>;
}
