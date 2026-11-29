'use client';

import type { SprintBeerScoreResponse } from '@/lib/api/types';

import { Button } from '@/components/Button';
import { Modal } from '@/components/Modal';
import { useI18n } from '@/contexts/LanguageContext';
import { sprintResultsVerdict } from '@/lib/sprintMetrics/sprintResultsMoment';

import { SPRINT_ACHIEVEMENT_EMOJI, sprintAchievementTextParams } from './sprintAchievementText';
import { formatSprintScoreGlasses, SprintScoreMarkInline } from './SprintScoreMarkInline';

/** Ачивки появляются по очереди после кружек. */
const POP_BASE_DELAY_MS = 250;
const POP_STEP_MS = 140;

/** Окно «Итоги спринта»: кружки, очки и полученные ачивки закрытого спринта. */
export function SprintResultsModal({
  results,
  onClose,
}: {
  results: SprintBeerScoreResponse;
  onClose: () => void;
}) {
  const { language, t } = useI18n();
  const { score, sprint } = results;
  if (score == null) {
    return null;
  }
  const earned = results.achievements.filter((item) => item.earned);

  return (
    <Modal
      className="max-w-sm"
      description={sprint?.name}
      footer={
        <Button type="button" onClick={onClose}>
          {t('common.close')}
        </Button>
      }
      title={t('sidebar.sprintScoreBlock.results.title')}
      onClose={onClose}
    >
      <div className="flex flex-col items-center gap-2 text-center" data-sprint-results={score.total}>
        <SprintScoreMarkInline
          ariaLabel={t('sidebar.sprintScoreBlock.scoreMarkAria', {
            mark: formatSprintScoreGlasses(score.glasses, language),
          })}
          glasses={score.glasses}
          size="lg"
        />
        <p className="text-xl font-semibold text-gray-900 dark:text-gray-100">
          {t(`sidebar.sprintScoreBlock.results.verdict.${sprintResultsVerdict(score.glasses)}`)}
        </p>
        <p className="text-sm tabular-nums text-ds-text-muted">
          {t('sidebar.sprintScoreBlock.totalPoints', { total: String(score.total) })}
        </p>
      </div>

      {earned.length === 0 ? (
        <p className="text-center text-sm text-ds-text-muted">
          {t('sidebar.sprintScoreBlock.results.noAchievements')}
        </p>
      ) : (
        <div>
          <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
            {t('sidebar.sprintScoreBlock.results.achievementsHeading')}
          </h3>
          <ul className="flex flex-col gap-2">
            {earned.map((item, index) => (
              <li
                key={item.key}
                className="sprint-results-pop flex items-center gap-3 rounded-lg border border-amber-300 bg-amber-100 px-3 py-2 dark:border-amber-500/50 dark:bg-amber-500/20"
                data-result-achievement={item.key}
                style={{ animationDelay: `${POP_BASE_DELAY_MS + index * POP_STEP_MS}ms` }}
              >
                <span aria-hidden className="text-2xl leading-none">
                  {SPRINT_ACHIEVEMENT_EMOJI[item.key]}
                </span>
                <span className="flex min-w-0 flex-col">
                  <span className="text-sm font-semibold text-amber-900 dark:text-amber-100">
                    {t(`sidebar.sprintScoreBlock.achievements.name.${item.key}`)}
                  </span>
                  <span className="text-xs text-amber-900/80 dark:text-amber-100/80">
                    {t(
                      `sidebar.sprintScoreBlock.achievements.earned.${item.key}`,
                      sprintAchievementTextParams(item.values, language)
                    )}
                  </span>
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </Modal>
  );
}
