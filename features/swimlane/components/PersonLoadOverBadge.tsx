'use client';

import { useI18n } from '@/contexts/LanguageContext';
import { formatPointsForDisplay } from '@/lib/pointsUtils';

/** Плашка перегруза: на сколько очков у человека занято больше велосити. */
export function PersonLoadOverBadge({ over, unit }: { over: number; unit: 'sp' | 'tp' }) {
  const { t } = useI18n();
  return (
    <span
      className="shrink-0 rounded-full bg-red-100 px-1.5 font-semibold text-red-700 dark:bg-red-900/50 dark:text-red-300"
      data-person-load-over=""
    >
      {t('sprintPlanner.featureLanes.loadOver', { points: formatPointsForDisplay(over), unit })}
    </span>
  );
}
