'use client';

import type { DeveloperHeaderLaneLabelItem } from '@/features/swimlane/components/DeveloperHeaderLaneLabels';
import type { SwimlaneRowResizeHandleState } from '@/features/swimlane/components/SwimlaneRowBorderResizeHandle';
import type { SwimlanePointTotals } from '@/features/swimlane/hooks/useSwimlaneLayoutHelpers';
import type { Developer } from '@/types';

import { wrapWithTextTooltip } from '@/components/TextTooltip';
import { ZIndex } from '@/constants';
import { PlannerHatchOverlay } from '@/features/sprint/components/SprintPlanner/layout/PlannerHatchOverlay';
import { DeveloperHeaderLaneLabels } from '@/features/swimlane/components/DeveloperHeaderLaneLabels';
import { FeatureLaneDraftRowActions } from '@/features/swimlane/components/FeatureLaneDraftRowActions';
import { SwimlaneDeveloperSummary } from '@/features/swimlane/components/SwimlaneDeveloperSummary';
import { SwimlanePinControl } from '@/features/swimlane/components/SwimlanePinControl';
import { SwimlaneRowBorderResizeHandle } from '@/features/swimlane/components/SwimlaneRowBorderResizeHandle';
import { useFeatureLaneColumnUi } from '@/features/task/components/TaskCard/FeatureLaneCardUiContext';

interface SwimlaneDeveloperHeaderProps {
  developer: Developer;
  /**
   * Закреплённая строка: рисуется выше остальных имён и с вуалью. Ячейка сама `sticky left`,
   * поэтому вуаль на ней: фон кадра строки при боковом скролле уезжает.
   */
  isPinned: boolean;
  /** Общая строка команды: штриховка вместо имени, без аватара и SP/TP. */
  isTeamLane: boolean;
  /** Подписи дорожек факта / календаря, выровненные по таймлайну. */
  laneLabels: DeveloperHeaderLaneLabelItem[];
  /**
   * Итоги SP/TP строки и высота зоны карточек: исполнитель центрируется по ней,
   * а не по всей строке свимлейна (факт / календарь ниже).
   */
  layout: {
    points: SwimlanePointTotals;
    totalHeight: number;
  };
  participantsColumnWidth: number;
  rowResize: SwimlaneRowResizeHandleState;
  /** Низ всей строки (задачи + факт + календарь) — позиция ручки высоты. */
  rowResizeHandleTopPx: number;
  onTogglePin?: (assigneeId: string) => void;
}

/** Колонка исполнителя (в режиме фич — фичи): шапка строки и ручка высоты на её нижней границе. */
export function SwimlaneDeveloperHeader({
  developer,
  isPinned,
  isTeamLane,
  laneLabels,
  layout,
  onTogglePin,
  participantsColumnWidth,
  rowResize,
  rowResizeHandleTopPx,
}: SwimlaneDeveloperHeaderProps) {
  const { isFeatureLane } = useFeatureLaneColumnUi();

  return wrapWithTextTooltip(
    <div
      // border-b внутри ячейки (как у колонок дней): overflow-hidden иначе срезает box-shadow.
      className={`planner-gesture-stuck-x group relative sticky left-0 flex-shrink-0 self-stretch overflow-hidden border-b border-r border-gray-200 bg-transparent dark:border-b-gray-700 dark:border-r-gray-600${isPinned ? ' planner-pinned-lane-glass' : ''}`}
      style={{
        width: participantsColumnWidth,
        minWidth: participantsColumnWidth,
        // Закреплённая строка — выше остальных имён, но всё ещё над общим стеклом колонки.
        zIndex: isPinned ? ZIndex.stickyPinnedRows : ZIndex.stickyLeftColumn,
      }}
    >
      {isTeamLane ? (
        <>
          <PlannerHatchOverlay />
          <span className="sr-only">{developer.name}</span>
        </>
      ) : null}
      <div className="absolute top-2 right-2 z-10 flex h-6 items-center gap-0.5 leading-none">
        {isFeatureLane ? <FeatureLaneDraftRowActions rowId={developer.id} /> : null}
        <SwimlanePinControl assigneeId={developer.id} isPinned={isPinned} onTogglePin={onTogglePin} />
      </div>
      {isTeamLane ? null : (
        <>
          <DeveloperHeaderLaneLabels items={laneLabels} />
          <div
            className="flex w-full items-center"
            style={{ height: layout.totalHeight, paddingLeft: 12, paddingRight: 12 }}
          >
            <SwimlaneDeveloperSummary developer={developer} points={layout.points} rowHeight={layout.totalHeight} />
          </div>
        </>
      )}
      <div className="absolute inset-x-0 z-10" style={{ height: 0, top: rowResizeHandleTopPx }}>
        <div className="-translate-y-full">
          <SwimlaneRowBorderResizeHandle rowResize={rowResize} />
        </div>
      </div>
    </div>,
    isTeamLane ? developer.name : undefined
  );
}
