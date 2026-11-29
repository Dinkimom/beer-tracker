import type { TaskPosition } from '@/types';

import { getPositionEffectiveDuration } from '@/lib/planner-timeline/occupancyUtils';
import { timeslotsToStoryPoints } from '@/lib/pointsUtils';

/**
 * Плановые пункты меню карточки: оценка, родитель, отрезки. В бэклоге их нет; в канбане нет оценки
 * и отрезков (нет таймлайна); отрезки — только у карточки на плане длиннее одной ячейки.
 */
export function resolveContextMenuPlanItems(input: {
  canChangeParent: boolean;
  canSplitPhase: boolean;
  isBacklogTask: boolean;
  isKanbanView: boolean;
  /** Экран с раскладкой (свимлейн): у бэклога и списков позиций нет. */
  onTimeline: boolean;
  position: TaskPosition | undefined;
}): { showEstimate: boolean; showParent: boolean; showSplitPhase: boolean; suggestedEstimate: number } {
  const { canChangeParent, canSplitPhase, isBacklogTask, isKanbanView, onTimeline, position } = input;
  const duration = position ? getPositionEffectiveDuration(position) : 0;
  return {
    showEstimate: onTimeline && !isBacklogTask && !isKanbanView,
    showParent: canChangeParent && !isBacklogTask,
    showSplitPhase: canSplitPhase && !isKanbanView && duration > 1,
    // Оценка, которую подсказывает длина карточки на плане.
    suggestedEstimate: timeslotsToStoryPoints(duration),
  };
}
