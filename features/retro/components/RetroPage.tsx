'use client';

import type { Task } from '@/types';
import type { SprintListItem } from '@/types/tracker';

import { useMemo, useState } from 'react';

import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { ZIndex } from '@/constants';
import { useI18n } from '@/contexts/LanguageContext';
import { useRetroBoardCollaboration } from '@/features/retro/hooks/useRetroBoardCollaboration';
import { SprintScoreBlock } from '@/features/sidebar/components/tabs/SprintScoreBlock';
import { SprintPlannerPresenceAvatars } from '@/features/sprint/components/SprintPlanner/components/SprintPlannerPresenceAvatars';
import { SprintPlannerTimer } from '@/features/sprint/components/SprintPlanner/components/SprintPlannerTimer';
import { SprintSelectorWithCreate } from '@/features/sprint/components/SprintSelectorWithCreate';
import { STORAGE_KEYS } from '@/hooks/localStorage/storageKeys';
import { useDebouncedNumericLocalStorage } from '@/hooks/localStorage/useDebouncedNumericLocalStorage';
import { useHeightCssVar } from '@/hooks/useHeightCssVar';
import { useLocalStorage } from '@/hooks/useLocalStorage';
import { useProductTenantOrganizations } from '@/hooks/useProductTenantOrganizations';
import { useSprintTaskCompletionRules } from '@/hooks/useSprintTaskCompletionRules';
import { resolveAdjacentSprintIds } from '@/lib/retro/retroBoard';

import { RetroBoardView } from './RetroBoardView';
import { RetroFactsBlock } from './RetroFactsBlock';
import { RetroGoalsBlock } from './RetroGoalsBlock';
import { RetroMetricsSidebar } from './RetroMetricsSidebar';

interface RetroPageProps {
  boardId: number;
  selectedSprintId: number | null;
  sprints: SprintListItem[];
  sprintsLoading: boolean;
  tasks: Task[];
  tasksPending: boolean;
  onSprintChange: (sprintId: number | null) => void;
}

export function RetroPage({
  boardId,
  selectedSprintId,
  sprints,
  sprintsLoading,
  tasks,
  tasksPending,
  onSprintChange,
}: RetroPageProps) {
  const { t } = useI18n();
  const { activeOrganizationId } = useProductTenantOrganizations({ pollIntervalMs: 0 });
  const completionRules = useSprintTaskCompletionRules();
  const tasksForScore = tasksPending ? undefined : tasks;
  const selectedSprint = useMemo(
    () => sprints.find((sprint) => sprint.id === selectedSprintId) ?? null,
    [selectedSprintId, sprints]
  );
  const previousSprintId = useMemo(
    () => (selectedSprintId == null ? null : resolveAdjacentSprintIds(sprints, selectedSprintId).previousSprintId),
    [selectedSprintId, sprints]
  );
  const boardViewers = useRetroBoardCollaboration(selectedSprintId, previousSprintId);
  const [metricsOpen, setMetricsOpen] = useLocalStorage(STORAGE_KEYS.RETRO_METRICS_OPEN, true);
  const [metricsWidth, setMetricsWidth] = useDebouncedNumericLocalStorage(STORAGE_KEYS.RETRO_METRICS_WIDTH, 320);
  const [boardFrameEl, setBoardFrameEl] = useState<HTMLDivElement | null>(null);
  const [controlsEl, setControlsEl] = useState<HTMLDivElement | null>(null);
  const [boardToolbarEl, setBoardToolbarEl] = useState<HTMLDivElement | null>(null);

  useHeightCssVar(boardFrameEl, controlsEl, '--retro-controls-h');

  return (
    <div
      className="relative flex min-h-0 flex-1 gap-3 overflow-hidden"
      style={{ width: '100%', height: '100%' }}
    >
      <div
        ref={setBoardFrameEl}
        className="retro-board-frame relative flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden rounded-2xl border border-gray-200 bg-white dark:border-gray-700 dark:bg-ds-surface-header"
      >
        <div
          className="absolute inset-0 flex min-h-0 flex-col overflow-hidden dark:bg-transparent"
          style={{ zIndex: ZIndex.base }}
        >
          {selectedSprintId == null ? (
            <div
              className="flex min-h-0 flex-1 items-center justify-center px-6 text-sm text-gray-500 dark:text-gray-400"
              style={{ paddingTop: 'var(--retro-controls-h, 0px)' }}
            >
              {t('retro.selectSprint')}
            </div>
          ) : (
            <RetroBoardView
              organizationId={activeOrganizationId}
              sprintId={selectedSprintId}
              sprints={sprints}
              toolbarSlot={boardToolbarEl}
            />
          )}
        </div>

        <div
          ref={setControlsEl}
          className="absolute inset-x-0 top-0"
          style={{ zIndex: ZIndex.plannerControls }}
        >
          {/* Полоса без заливки — фон доски виден до самого верха. На картинке группы встают на стекло
              (`.retro-toolbar-capsule` в globals.css); отступ капсулы есть всегда, чтобы шапка не прыгала. */}
          <div className="relative z-10 flex shrink-0 items-center justify-between gap-4 px-3 py-2">
            <div className="retro-toolbar-capsule">
            <SprintSelectorWithCreate
              boardId={boardId}
              selectedSprintId={selectedSprintId}
              sprints={sprints}
              sprintsLoading={sprintsLoading}
              surface="glass"
              onSprintChange={onSprintChange}
            />
            </div>
            <div className="retro-toolbar-capsule flex shrink-0 items-center gap-2">
              <SprintPlannerPresenceAvatars viewers={boardViewers} />
              <SprintPlannerTimer selectedSprintId={selectedSprintId} surface="glass" />
              <div ref={setBoardToolbarEl} className="contents" />
              {selectedSprintId == null ? null : (
                <Button
                  aria-label={metricsOpen ? t('retro.hideMetrics') : t('retro.showMetrics')}
                  aria-pressed={metricsOpen}
                  className={`!h-8 !w-8 !min-w-0 shrink-0 !justify-center !px-0 ${
                    metricsOpen ? '' : 'text-gray-600 dark:text-gray-400'
                  }`}
                  title={metricsOpen ? t('retro.hideMetrics') : t('retro.showMetrics')}
                  type="button"
                  variant={metricsOpen ? 'accent' : 'outline'}
                  onClick={() => setMetricsOpen(!metricsOpen)}
                >
                  <Icon className="h-4 w-4" name="menu" />
                </Button>
              )}
            </div>
          </div>
        </div>
      </div>

      {selectedSprintId == null ? null : (
        <RetroMetricsSidebar
          open={metricsOpen}
          width={metricsWidth}
          onOpenChange={setMetricsOpen}
          onWidthChange={setMetricsWidth}
        >
          <SprintScoreBlock boardId={boardId} localTasks={tasksForScore} sprintId={selectedSprintId} />
          <RetroGoalsBlock boardId={boardId} sprintId={selectedSprintId} />
          <RetroFactsBlock
            key={selectedSprintId}
            completionRules={completionRules}
            sprint={selectedSprint}
            tasks={tasksForScore}
            tasksPending={tasksPending}
          />
        </RetroMetricsSidebar>
      )}
    </div>
  );
}
