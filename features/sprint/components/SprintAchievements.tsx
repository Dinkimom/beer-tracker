'use client';

import type { SprintAchievement } from '@/lib/api/types';

import { TextTooltip } from '@/components/TextTooltip';
import { useI18n } from '@/contexts/LanguageContext';

const EMOJI: Record<SprintAchievement['key'], string> = {
  bottomsUp: '🍻',
  cycleRecord: '⚡',
  dryLaw: '🚱',
  evenPour: '🌊',
  flowRecord: '🏆',
  noFoam: '🫧',
  streak: '🔥',
};

const CHIP_BASE = 'inline-flex items-center gap-1 rounded-full border px-2 py-1 text-xs font-medium';
const CHIP_EARNED =
  'border-amber-300 bg-amber-100 text-amber-900 dark:border-amber-500/50 dark:bg-amber-500/20 dark:text-amber-100';
const CHIP_LOCKED =
  'border-dashed border-gray-300 text-gray-500 dark:border-gray-600 dark:text-gray-400';

/** Значки ачивок спринта: полученные — цветные, с фактом в подсказке; остальные — с условием получения. */
export function SprintAchievements({
  achievements,
  sprintOpen,
}: {
  achievements: SprintAchievement[];
  /** Спринт идёт: ачивки выдаются после закрытия. */
  sprintOpen: boolean;
}) {
  const { language, t } = useI18n();
  if (achievements.length === 0) {
    return null;
  }
  const earnedCount = achievements.filter((item) => item.earned).length;
  const sorted = [...achievements].sort((a, b) => Number(b.earned) - Number(a.earned));

  return (
    <div className="mt-4" data-sprint-achievements={earnedCount}>
      <div className="mb-2 flex items-baseline justify-between gap-2">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
          {t('sidebar.sprintScoreBlock.achievements.heading')}
        </h3>
        <span className="text-xs tabular-nums text-gray-500 dark:text-gray-400">
          {earnedCount}/{achievements.length}
        </span>
      </div>
      <ul className="flex flex-wrap gap-1.5">
        {sorted.map((item) => {
          const name = t(`sidebar.sprintScoreBlock.achievements.name.${item.key}`);
          const params = Object.fromEntries(
            Object.entries(item.values).map(([key, value]) => [
              key,
              language === 'en' ? String(value) : String(value).replace('.', ','),
            ])
          );
          const hint = item.earned
            ? t(`sidebar.sprintScoreBlock.achievements.earned.${item.key}`, params)
            : t(`sidebar.sprintScoreBlock.achievements.how.${item.key}`);
          return (
            <li key={item.key}>
              <TextTooltip content={hint}>
                <span
                  aria-label={`${name}: ${hint}`}
                  className={`${CHIP_BASE} ${item.earned ? CHIP_EARNED : CHIP_LOCKED}`}
                  data-achievement={item.key}
                  data-earned={item.earned}
                  role="img"
                >
                  <span aria-hidden className={item.earned ? undefined : 'opacity-50 grayscale'}>
                    {EMOJI[item.key]}
                  </span>
                  {name}
                </span>
              </TextTooltip>
            </li>
          );
        })}
      </ul>
      {sprintOpen ? (
        <p className="mt-2 text-xs text-gray-500 dark:text-gray-400">
          {t('sidebar.sprintScoreBlock.achievements.afterClose')}
        </p>
      ) : null}
    </div>
  );
}
