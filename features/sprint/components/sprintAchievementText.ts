import type { SprintAchievement } from '@/lib/api/types';

export const SPRINT_ACHIEVEMENT_EMOJI: Record<SprintAchievement['key'], string> = {
  bottomsUp: '🍻',
  cycleRecord: '⚡',
  dryLaw: '🚱',
  evenPour: '🌊',
  flowRecord: '🏆',
  noFoam: '🫧',
  streak: '🔥',
};

/** Числа ачивки для подстановки в текст: десятичная запятая в русском и казахском. */
export function sprintAchievementTextParams(
  values: SprintAchievement['values'],
  language: string
): Record<string, string> {
  return Object.fromEntries(
    Object.entries(values).map(([key, value]) => [
      key,
      language === 'en' ? String(value) : String(value).replace('.', ','),
    ])
  );
}
