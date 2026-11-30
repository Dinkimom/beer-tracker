'use client';

import type { FeaturePlanTerm } from '@/lib/quarterlyPlans/quarterlyPlanSprintFeatures';

import { TextTooltip } from '@/components/TextTooltip';
import { useI18n } from '@/contexts/LanguageContext';
import { intlLocaleFor } from '@/lib/i18n/model';
import { formatIsoDayMonth } from '@/lib/isoDateOnlyCalendar';

const STATE_CLASS: Record<FeaturePlanTerm['state'], string> = {
  endsInSprint: 'font-semibold text-blue-700 dark:text-blue-300',
  later: '',
  overdue: 'font-semibold text-red-700 dark:text-red-300',
};

const STATE_LABEL_KEY: Record<FeaturePlanTerm['state'], string | null> = {
  endsInSprint: 'sprintPlanner.featureLanes.planTermEndsInSprint',
  later: null,
  overdue: 'sprintPlanner.featureLanes.planTermOverdue',
};

/**
 * Срок фичи по роадмэпу в шапке её строки: «По плану до 13.11», а если план ждёт её в этом спринте
 * или срок уже прошёл — это сказано рядом. Даты плана — в подсказке.
 */
export function FeatureLanePlanTerm({ term }: { term: FeaturePlanTerm }) {
  const { language, t } = useI18n();
  const locale = intlLocaleFor(language);
  const stateKey = STATE_LABEL_KEY[term.state];
  return (
    <TextTooltip
      content={t('sprintPlanner.featureLanes.planTermTooltip', {
        end: formatIsoDayMonth(term.endDate, locale),
        start: formatIsoDayMonth(term.startDate, locale),
      })}
    >
      <span
        className={`min-w-0 text-[11px] [overflow-wrap:anywhere] tabular-nums leading-tight text-gray-500 dark:text-gray-400 ${STATE_CLASS[term.state]}`}
        data-feature-plan-term={term.state}
      >
        {t('sprintPlanner.featureLanes.planTermUntil', { date: formatIsoDayMonth(term.endDate, locale) })}
        {stateKey ? ` · ${t(stateKey)}` : ''}
      </span>
    </TextTooltip>
  );
}
