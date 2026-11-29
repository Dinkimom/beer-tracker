'use client';

import type { SprintBeerScoreResponse } from '@/lib/api/types';

import { useState } from 'react';

import { useI18n } from '@/contexts/LanguageContext';

import { SprintResultsModal } from './SprintResultsModal';

/** Ссылка «Итоги спринта» в блоке скора: открывает окно итогов повторно. Есть только у итогового скора. */
export function SprintResultsButton({ results }: { results: SprintBeerScoreResponse | undefined }) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);

  if (results?.score?.status !== 'final') {
    return null;
  }
  return (
    <>
      <button
        className="cursor-pointer self-start rounded text-xs font-medium text-blue-600 transition-colors hover:text-blue-700 active:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300 dark:active:text-blue-200"
        type="button"
        onClick={() => setOpen(true)}
      >
        {t('sidebar.sprintScoreBlock.results.open')}
      </button>
      {open ? <SprintResultsModal results={results} onClose={() => setOpen(false)} /> : null}
    </>
  );
}
