'use client';

import { observer } from 'mobx-react-lite';
import { useCallback } from 'react';

import { useI18n } from '@/contexts/LanguageContext';
import { SprintResultsMoment } from '@/features/sprint/components/SprintResultsMoment';
import {
  formatSprintScoreGlasses,
  SprintScoreMarkInline,
} from '@/features/sprint/components/SprintScoreMarkInline';
import { useSprintBeerScore } from '@/features/sprint/hooks/useSprintBeerScore';
import { useSprintBoard } from '@/features/sprint/model/SprintBoardContext';
import { useRootStore } from '@/lib/layers';
import { replaceUrlQuery } from '@/utils/replaceUrlQuery';

const ARIA_KEY = {
  final: 'sidebar.sprintScoreBlock.openMetricsAria',
  forecast: 'sidebar.sprintScoreBlock.openMetricsForecastAria',
  tooEarly: 'sidebar.sprintScoreBlock.openMetricsTooEarlyAria',
} as const;

/**
 * Пять кружек скора на панели спринта (доска и спринт — из модели): клик открывает сайдбар на вкладке метрик.
 * Здесь же — момент выдачи: итоги недавно закрытого спринта открываются сами.
 */
export const SprintPlannerScoreMark = observer(function SprintPlannerScoreMark() {
  const { language, t } = useI18n();
  const { sprintPlannerUi } = useRootStore();
  const board = useSprintBoard();
  const { data } = useSprintBeerScore(board.boardId, board.sprintId);
  const score = data?.score;

  const openMetricsSidebar = useCallback(() => {
    replaceUrlQuery((params) => params.set('sidebarTab', 'metrics'));
    sprintPlannerUi.overlays.setSidebarOpen(true);
  }, [sprintPlannerUi]);

  if (score == null) {
    return null;
  }

  return (
    <>
      <SprintScoreMarkInline
        ariaLabel={t(ARIA_KEY[score.status], { mark: formatSprintScoreGlasses(score.glasses, language) })}
        forecast={score.status === 'forecast'}
        glasses={score.glasses}
        size="bar"
        onClick={openMetricsSidebar}
      />
      <SprintResultsMoment boardId={board.boardId} sprintId={board.sprintId} />
    </>
  );
});
