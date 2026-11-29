'use client';

import { useEffect, useState } from 'react';

import { Button } from '@/components/Button';
import { Modal } from '@/components/Modal';
import { useI18n } from '@/contexts/LanguageContext';
import { useSprintBeerScore } from '@/features/sprint/hooks/useSprintBeerScore';

import { SprintResultsModal } from './SprintResultsModal';

/**
 * Момент выдачи: итоги спринта тому, кто его только что закрыл. Скор запрашивается заново — до закрытия
 * он был прогнозом; пока сервер пересчитывает спринт (`pending`), окно ждёт.
 */
export function SprintFinishedResults({
  boardId,
  sprintId,
  onClose,
}: {
  boardId: number | null | undefined;
  sprintId: number;
  onClose: () => void;
}) {
  const { t } = useI18n();
  const { data, isFetching, refetch } = useSprintBeerScore(boardId, sprintId);
  const [asked, setAsked] = useState(false);

  useEffect(() => {
    let active = true;
    refetch()
      .catch(() => undefined)
      .finally(() => {
        if (active) setAsked(true);
      });
    return () => {
      active = false;
    };
  }, [refetch]);

  if (asked && data?.score?.status === 'final') {
    return <SprintResultsModal results={data} onClose={onClose} />;
  }
  const waiting = !asked || isFetching || data?.state === 'pending';
  return (
    <Modal
      className="max-w-sm"
      footer={
        <Button type="button" onClick={onClose}>
          {t('common.close')}
        </Button>
      }
      title={t('sidebar.sprintScoreBlock.results.title')}
      onClose={onClose}
    >
      <p className="text-center text-sm text-ds-text-muted" data-sprint-results-waiting={waiting}>
        {t(waiting ? 'sidebar.sprintScoreBlock.results.calculating' : 'sidebar.sprintScoreBlock.results.unavailable')}
      </p>
    </Modal>
  );
}
