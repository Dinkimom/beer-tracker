'use client';

import type { SwimlaneInProgressFactSegment } from '@/features/swimlane/utils/mergeInProgressDurationsForAssignee';
import type { StatusPhaseCell } from '@/lib/planner-timeline';
import type { Developer, Task } from '@/types';
import type { ChangelogEntry, IssueComment } from '@/types/tracker';
import type { ReactElement } from 'react';

import { useMemo } from 'react';

import { TextTooltip } from '@/components/TextTooltip';
import { useI18n } from '@/contexts/LanguageContext';
import { FLOATING_TOOLTIP_GLASS_SHELL } from '@/features/context-menu/contextMenuClasses';
import { mergeIssueDataForSwimlaneFactTooltip } from '@/features/swimlane/utils/mergeInProgressDurationsForAssignee';

import { SwimlaneFactPhaseComments } from './SwimlaneFactPhaseComments';
import { SwimlaneFactPhaseReestimations } from './SwimlaneFactPhaseReestimations';
import {
  collectCommentsInPhaseWindow,
  collectReestimationsInPhaseWindow,
  collectStatusTransitionsForPhase,
  formatFactPhaseTaskLine,
  formatFactTimelineDuration,
  normalizeFactStatusKey,
} from './SwimlaneFactPhaseTooltipHelpers';
import { SwimlaneFactPhaseTransitions } from './SwimlaneFactPhaseTransitions';

interface SwimlaneFactPhaseTooltipProps {
  assigneeRole: Developer['role'];
  changelogsByTaskId: Map<string, ChangelogEntry[]>;
  /** Полоска или маркер фазы — триггер подсказки */
  children: ReactElement;
  commentsByTaskId: Map<string, IssueComment[]>;
  developerMap: Map<string, Developer>;
  hideTaskSummary: boolean;
  phase: StatusPhaseCell;
  seg: SwimlaneInProgressFactSegment;
  tasksMap: Map<string, Task>;
  /** Id в группе тултипов таймлайна: одновременно открыт один */
  tooltipId: string;
}

/**
 * Тултип колбасы факта: длительность, переходы статуса, переоценки и комментарии за интервал фазы.
 * Клик по полоске закрепляет его — комментарии можно дочитать и прокрутить.
 */
export function SwimlaneFactPhaseTooltip({
  assigneeRole,
  changelogsByTaskId,
  children,
  commentsByTaskId,
  developerMap,
  hideTaskSummary,
  phase,
  seg,
  tasksMap,
  tooltipId,
}: SwimlaneFactPhaseTooltipProps) {
  const { changelog, comments: issueComments } = useMemo(
    () =>
      mergeIssueDataForSwimlaneFactTooltip(
        seg.taskId,
        assigneeRole,
        tasksMap,
        changelogsByTaskId,
        commentsByTaskId
      ),
    [assigneeRole, changelogsByTaskId, commentsByTaskId, seg.taskId, tasksMap]
  );

  const { t } = useI18n();
  const durationStr = formatFactTimelineDuration(phase.durationMs, t);
  const isClosedStatus = normalizeFactStatusKey(phase.statusKey) === 'closed';

  /** Полосок на доске много, подсказка открыта у одной — журнал не перебирать на каждый рендер. */
  const { phaseComments, reestimations, transitions } = useMemo(() => {
    const phaseStartMs = new Date(phase.startTime).getTime();
    const phaseEndMs = phase.endTime ? new Date(phase.endTime).getTime() : seg.endTimeMs;
    return {
      phaseComments: collectCommentsInPhaseWindow(issueComments, phaseStartMs, phaseEndMs),
      reestimations: collectReestimationsInPhaseWindow(changelog, phaseStartMs, phaseEndMs),
      transitions: collectStatusTransitionsForPhase(changelog, phase),
    };
  }, [changelog, issueComments, phase, seg.endTimeMs]);

  return (
    <TextTooltip
      content={
        <div className="min-w-[280px] max-w-[400px] max-h-[min(70vh,480px)] overflow-y-auto">
          <div className="px-3 pt-2.5 pb-2">
            <div className="flex items-baseline justify-between gap-3">
              <h3 className="min-w-0 truncate text-sm font-semibold text-gray-900 dark:text-gray-100">
                {phase.statusName.trim() || phase.statusKey}
              </h3>
              {!isClosedStatus && (
                <span className="shrink-0 text-xs tabular-nums text-ds-text-muted">{durationStr}</span>
              )}
            </div>

            {!hideTaskSummary && (
              <p className="mt-1 text-xs leading-snug break-words text-gray-600 dark:text-gray-300">
                {formatFactPhaseTaskLine(seg.taskId, tasksMap)}
              </p>
            )}
          </div>

          <SwimlaneFactPhaseTransitions developerMap={developerMap} transitions={transitions} />

          <SwimlaneFactPhaseReestimations developerMap={developerMap} reestimations={reestimations} />

          <SwimlaneFactPhaseComments comments={phaseComments} developerMap={developerMap} />
        </div>
      }
      contentClassName={FLOATING_TOOLTIP_GLASS_SHELL}
      delayDuration={200}
      pinOnClick
      side="bottom"
      singleInGroupId={tooltipId}
    >
      {children}
    </TextTooltip>
  );
}
