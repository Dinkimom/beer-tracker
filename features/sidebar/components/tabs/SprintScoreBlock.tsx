'use client';

import type { Task } from '@/types';

import { useMemo } from 'react';

import { useI18n } from '@/contexts/LanguageContext';
import { SprintAchievements } from '@/features/sprint/components/SprintAchievements';
import { SprintResultsButton } from '@/features/sprint/components/SprintResultsButton';
import { SprintScoreComponentRow } from '@/features/sprint/components/SprintScoreComponentRow';
import {
  formatSprintScoreGlasses,
  SprintScoreMarkInline,
} from '@/features/sprint/components/SprintScoreMarkInline';
import { UnestimatedTasksCount } from '@/features/sprint/components/UnestimatedTasksCount';
import { useSprintBeerScore } from '@/features/sprint/hooks/useSprintBeerScore';
import { countUnestimatedTasks } from '@/lib/pointsUtils';

import { SprintScoreInfoButton } from './SprintScoreInfoButton';

interface SprintScoreBlockProps {
  boardId: number | null | undefined;
  /** Задачи спринта из планера — для счётчика задач без оценки. */
  localTasks?: Task[];
  sprintId: number;
}

export function SprintScoreBlock({ boardId, localTasks, sprintId }: SprintScoreBlockProps) {
  const { language, t } = useI18n();
  const { data, isError, isLoading } = useSprintBeerScore(boardId, sprintId);
  const unestimatedCount = useMemo(() => countUnestimatedTasks(localTasks ?? []), [localTasks]);

  const score = data?.score ?? null;
  const forecast = score?.status === 'forecast';
  const glassesText = formatSprintScoreGlasses(score?.glasses ?? 0, language);
  const scored = score != null && score.status !== 'tooEarly';

  return (
    <div className="px-4 pt-4 pb-3 border-b border-gray-200 dark:border-gray-700 flex-shrink-0">
      <div className="mb-4">
        <div className="mb-2 flex items-center gap-1">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
            {t('sidebar.sprintScoreBlock.heading')}
          </h2>
          <SprintScoreInfoButton />
        </div>
        {score ? (
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
            <SprintScoreMarkInline
              ariaLabel={t(
                forecast ? 'sidebar.sprintScoreBlock.scoreForecastAria' : 'sidebar.sprintScoreBlock.scoreMarkAria',
                { mark: glassesText }
              )}
              forecast={forecast}
              glasses={score.glasses}
              size="lg"
            />
            {scored ? (
              <div className="flex flex-col" data-score-total={score.total}>
                <span className="text-sm font-semibold tabular-nums text-gray-800 dark:text-gray-100">
                  {t('sidebar.sprintScoreBlock.totalPoints', { total: String(score.total) })}
                </span>
                {forecast ? (
                  <span className="text-xs text-gray-500 dark:text-gray-400">
                    {t('sidebar.sprintScoreBlock.forecastHint')}
                  </span>
                ) : null}
                <SprintResultsButton results={data} />
              </div>
            ) : null}
          </div>
        ) : null}
      </div>

      {isLoading && (
        <div className="text-sm text-gray-500 dark:text-gray-400">{t('sidebar.sprintScoreBlock.loading')}</div>
      )}
      {isError && (
        <div className="text-sm text-red-500 dark:text-red-400">{t('sidebar.sprintScoreBlock.loadError')}</div>
      )}
      {data?.state === 'pending' && (
        <div className="text-xs text-gray-500 dark:text-gray-400">{t('sidebar.sprintScoreBlock.pending')}</div>
      )}
      {data?.state === 'unavailable' && (
        <div className="text-xs text-gray-500 dark:text-gray-400">
          {t('sidebar.sprintScoreBlock.emptyNotStarted')}
        </div>
      )}
      {score?.status === 'tooEarly' && (
        <div className="text-xs text-gray-500 dark:text-gray-400">{t('sidebar.sprintScoreBlock.tooEarly')}</div>
      )}

      {scored ? (
        <div className="space-y-4">
          {score.components.map((component) => (
            <SprintScoreComponentRow key={component.key} component={component} />
          ))}
        </div>
      ) : null}
      {scored ? (
        <SprintAchievements achievements={data?.achievements ?? []} sprintOpen={score.status !== 'final'} />
      ) : null}
      {unestimatedCount > 0 ? (
        <p className="mt-2 text-xs">
          <UnestimatedTasksCount count={unestimatedCount} />
        </p>
      ) : null}
    </div>
  );
}
