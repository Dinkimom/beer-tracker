'use client';

import { useI18n } from '@/contexts/LanguageContext';
import { useFeatureLanePlanTerm } from '@/features/swimlane/hooks/useFeatureLaneRoadmap';
import { intlLocaleFor } from '@/lib/i18n/model';
import { formatIsoDayMonth } from '@/lib/isoDateOnlyCalendar';
import { getSprintWorkingDayIndex } from '@/utils/dateUtils';

interface FeatureLanePlanDeadlineMarkProps {
  /** Id строки дорожки: у строки фичи по нему находится срок по роадмэпу. */
  rowId: string;
  sprintStartDate: Date;
  sprintTimelineWorkingDays: number;
}

/**
 * Отметка срока фичи по роадмэпу на сетке её строки: черта на конце дня, которым кончается последняя
 * полоса строки плана. Рисуется, только когда этот день — рабочий день спринта; сам срок — в шапке строки.
 * Поверх карточек, но мышь не ловит: перетаскиванию и кликам по ячейкам не мешает.
 */
export function FeatureLanePlanDeadlineMark({
  rowId,
  sprintStartDate,
  sprintTimelineWorkingDays,
}: FeatureLanePlanDeadlineMarkProps) {
  const { language, t } = useI18n();
  const term = useFeatureLanePlanTerm(rowId);
  const dayIndex = term
    ? getSprintWorkingDayIndex(sprintStartDate, sprintTimelineWorkingDays, term.endDate)
    : null;
  if (!term || dayIndex == null) {
    return null;
  }
  const leftPercent = ((dayIndex + 1) / Math.max(1, sprintTimelineWorkingDays)) * 100;
  const label = t('sprintPlanner.featureLanes.planDeadlineMark', {
    date: formatIsoDayMonth(term.endDate, intlLocaleFor(language)),
  });

  return (
    <div
      className="pointer-events-none absolute inset-y-0 z-[5] w-0 border-l-2 border-dashed border-blue-600 dark:border-blue-400"
      data-feature-plan-deadline={term.endDate}
      // Черта — внутри своего дня: у последнего дня спринта она иначе уходит за край сетки.
      style={{ left: `calc(${leftPercent}% - 2px)` }}
    >
      <span className="absolute right-0.5 top-0 whitespace-nowrap rounded-b bg-blue-600 px-1 text-[10px] font-semibold leading-4 text-white dark:bg-blue-400 dark:text-gray-900">
        {label}
      </span>
    </div>
  );
}
