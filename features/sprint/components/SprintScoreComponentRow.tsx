'use client';

import type { BeerScoreComponent } from '@/lib/api/types';

import { useI18n } from '@/contexts/LanguageContext';

function captionKey(component: BeerScoreComponent): string {
  if (component.gap != null) {
    return `sidebar.sprintScoreBlock.gap.${component.gap}`;
  }
  // У объёмных компонентов в открытом спринте есть прогноз по темпу.
  const variant = component.values.projected == null ? component.key : `${component.key}Forecast`;
  return `sidebar.sprintScoreBlock.caption.${variant}`;
}

/** Строка разбора скора: компонент, его очки из максимума и из чего они получились. */
export function SprintScoreComponentRow({ component }: { component: BeerScoreComponent }) {
  const { t } = useI18n();
  const label = t(`sidebar.sprintScoreBlock.component.${component.key}`);
  const included = component.maxPoints > 0;
  const points = Math.round(component.points);
  const maxPoints = Math.round(component.maxPoints);
  const percent = included ? Math.round((100 * component.points) / component.maxPoints) : 0;
  const params = Object.fromEntries(
    Object.entries(component.values).map(([name, value]) => [name, String(value)])
  );

  return (
    <div className="flex flex-col gap-1.5" data-score-component={component.key}>
      <div className="flex items-center justify-between gap-2">
        <span
          className={`text-xs font-bold uppercase tracking-wider ${
            included ? 'text-gray-700 dark:text-gray-200' : 'text-gray-500 dark:text-gray-400'
          }`}
        >
          {label}
        </span>
        <span className="shrink-0 text-sm tabular-nums text-gray-600 dark:text-gray-400">
          {included ? (
            <>
              <span className="font-semibold text-gray-700 dark:text-gray-300">{points}</span>/{maxPoints}
            </>
          ) : (
            '—'
          )}
        </span>
      </div>
      {included ? (
        <div
          aria-label={`${label}: ${points}/${maxPoints}`}
          aria-valuemax={maxPoints}
          aria-valuemin={0}
          aria-valuenow={points}
          className="h-2 w-full overflow-hidden rounded-full bg-gray-200 dark:bg-gray-600"
          role="progressbar"
        >
          <div
            className="h-full rounded-full bg-amber-500 transition-[width] duration-300"
            style={{ width: `${percent}%` }}
          />
        </div>
      ) : null}
      <p className="text-xs text-gray-500 dark:text-gray-400">{t(captionKey(component), params)}</p>
      {component.values.delivered == null ? null : (
        <p className="text-xs text-gray-500 dark:text-gray-400">
          {t('sidebar.sprintScoreBlock.deliveryScale', params)}
        </p>
      )}
    </div>
  );
}
