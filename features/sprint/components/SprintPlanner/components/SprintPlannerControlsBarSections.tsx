'use client';

import type { BoardViewMode } from '@/hooks/useLocalStorage';

import { observer } from 'mobx-react-lite';

import { Button } from '@/components/Button';
import { CustomSelect } from '@/components/CustomSelect';
import { Icon } from '@/components/Icon';
import { wrapWithTextTooltip } from '@/components/TextTooltip';
import { useI18n } from '@/contexts/LanguageContext';
import {
  FLOATING_TOOLBAR_ITEM_IDLE,
  FLOATING_TOOLBAR_ITEM_ON,
} from '@/features/context-menu/contextMenuClasses';
import { useSprintBoardPresenceViewers } from '@/features/task/components/TaskCard/SprintCardPresenceContext';
import { useSprintPresenceReveal } from '@/hooks/useSprintPresenceReveal';
import { useRootStore } from '@/lib/layers';

import { PlannerHistoryControls } from './PlannerHistoryControls';
import {
  applyControlsBarViewModeChange,
  resolveControlsBarViewModeSelectValue,
  resolveTasksReloadButtonTitle,
  type ControlsBarViewModeSelectValue,
} from './sprintPlannerControlsBarHelpers';
import { SprintPlannerPresenceAvatars } from './SprintPlannerPresenceAvatars';
import { SprintPlannerTimer } from './SprintPlannerTimer';
import { sprintPlannerGlassIconButtonClassName } from './sprintPlannerTimerStyles';

/** Перезагрузка задач из трекера: идёт ли загрузка и обработчик кнопки. */
export interface ControlsBarReload {
  loading: boolean;
  reloading: boolean;
  /** `showToast` — тост только при явном нажатии кнопки. */
  onReload?: (options?: { showToast?: boolean }) => void;
}

interface SprintPlannerControlsBarRightSectionProps {
  reload: ControlsBarReload;
  selectedSprintId: number | null;
  viewMode: BoardViewMode;
  setViewMode: (value: BoardViewMode | ((prev: BoardViewMode) => BoardViewMode)) => void;
}

/** Правая часть панели: кто на доске, таймер, история плана, обновление, вид, сайдбар. */
export const SprintPlannerControlsBarRightSection = observer(function SprintPlannerControlsBarRightSection({
  reload,
  selectedSprintId,
  setViewMode,
  viewMode,
}: SprintPlannerControlsBarRightSectionProps) {
  const { t } = useI18n();
  const { overlays } = useRootStore().sprintPlannerUi;
  const boardViewers = useSprintBoardPresenceViewers();
  const revealViewer = useSprintPresenceReveal({ setViewMode, viewMode });
  const { onReload } = reload;
  const isReloading = reload.loading || reload.reloading;
  const tasksReloadButtonTitle = resolveTasksReloadButtonTitle(isReloading, selectedSprintId, t);

  return (
    <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-2 sm:ml-auto sm:justify-end">
      <div className="flex min-h-8 flex-wrap items-center gap-2">
        <SprintPlannerPresenceAvatars viewers={boardViewers} onRevealViewer={revealViewer} />
        <SprintPlannerTimer selectedSprintId={selectedSprintId} surface="glass" />
        {viewMode !== 'kanban' && (
          <PlannerHistoryControls className="!border-0 !bg-transparent !p-0 !shadow-none" />
        )}
        {onReload
          ? wrapWithTextTooltip(
              <button
                aria-label={tasksReloadButtonTitle}
                className={sprintPlannerGlassIconButtonClassName()}
                disabled={isReloading || !selectedSprintId}
                type="button"
                onClick={() => onReload({ showToast: true })}
              >
                <Icon className={`h-4 w-4 ${isReloading ? 'animate-spin' : ''}`} name="refresh" />
              </button>,
              tasksReloadButtonTitle,
              { disabled: isReloading || !selectedSprintId }
            )
          : null}
        <CustomSelect<ControlsBarViewModeSelectValue>
          className="w-[148px] shrink-0 md:w-[165px]"
          options={[
            { label: t('sprintPlanner.controls.viewByAssignees'), value: 'swimlanes' },
            { label: t('sprintPlanner.controls.viewByFeatures'), value: 'features' },
            { label: t('sprintPlanner.controls.viewKanban'), value: 'kanban' },
          ]}
          size="compact"
          surface="glass"
          title={t('sprintPlanner.controls.viewModeTitle')}
          value={resolveControlsBarViewModeSelectValue(viewMode)}
          onChange={(v) => applyControlsBarViewModeChange(v, setViewMode)}
        />
        <Button
          aria-label={t('sprintPlanner.controls.sidebarToggle')}
          aria-pressed={overlays.sidebarOpen}
          className={`!h-8 !w-8 !min-w-0 shrink-0 !justify-center !px-0 ${
            overlays.sidebarOpen ? FLOATING_TOOLBAR_ITEM_ON : FLOATING_TOOLBAR_ITEM_IDLE
          }`}
          title={t('sprintPlanner.controls.sidebarToggle')}
          type="button"
          variant="ghost"
          onClick={overlays.toggleSidebar}
        >
          <Icon className="h-4 w-4" name="menu" />
        </Button>
      </div>
    </div>
  );
});
