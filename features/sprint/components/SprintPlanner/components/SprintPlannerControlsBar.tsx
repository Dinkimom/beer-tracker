'use client';

import type { ControlsBarReload } from './SprintPlannerControlsBarSections';
import type { BoardViewMode } from '@/hooks/useLocalStorage';
import type { Task } from '@/types';
import type { SprintListItem } from '@/types/tracker';

import { observer } from 'mobx-react-lite';
import { useCallback, useMemo } from 'react';

import { ReleaseHoroscopeChip } from '@/components/ReleaseHoroscopeChip';
import { SearchInput } from '@/components/SearchInput';
import { useI18n } from '@/contexts/LanguageContext';
import { BacklogAssigneeFilter } from '@/features/backlog/components/BacklogAssigneeFilter';
import { collectBacklogFilterPeople } from '@/features/backlog/utils/backlogFilterPeople';
import { FeatureLanePeopleLoad } from '@/features/sprint/components/SprintPlanner/feature-lanes/FeatureLanePeopleLoad';
import { useSprintBoard } from '@/features/sprint/model/SprintBoardContext';
import { taskMatchesNameFilter } from '@/features/task/utils/taskMatchesNameFilter';
import { useRootStore } from '@/lib/layers';

import { SprintSelectorWithCreate } from '../../SprintSelectorWithCreate';

import { SprintPlannerControlsBarRightSection } from './SprintPlannerControlsBarSections';
import { SprintPlannerScoreMark } from './SprintPlannerScoreMark';

interface SprintPlannerControlsBarProps {
  /** Аватар-фильтр канбана (как на бэклоге): задачи спринта и выбранные люди. */
  assigneeFilter: {
    selectedIds: Set<string>;
    tasks: Task[];
    setSelectedIds: (ids: Set<string> | ((prev: Set<string>) => Set<string>)) => void;
  };
  reload: ControlsBarReload;
  /** Выбор спринта — уходит в селектор целиком. */
  sprint: {
    boardId: number | null;
    selectedSprintId: number | null;
    sprints: SprintListItem[];
    sprintsLoading: boolean;
    onSprintChange: (sprintId: number | null) => void;
  };
  viewMode: BoardViewMode;
  setViewMode: (value: BoardViewMode | ((prev: BoardViewMode) => BoardViewMode)) => void;
}

/**
 * Панель контролов спринт-планнера: спринт, поиск, фильтр исполнителей, режим отображения.
 * Поиск, история плана, сайдбар и присутствие секции читают из стора и модели сами.
 */
export const SprintPlannerControlsBar = observer(function SprintPlannerControlsBar({
  assigneeFilter,
  reload,
  setViewMode,
  sprint,
  viewMode,
}: SprintPlannerControlsBarProps) {
  const { t } = useI18n();
  const { focus } = useRootStore().sprintPlannerUi;
  const sprintBoard = useSprintBoard();
  const { globalNameFilter } = focus;
  // Поиск без совпадений: карточки только гаснут, поэтому говорим об этом словами рядом с полем.
  const searchHasNoMatches =
    globalNameFilter.trim() !== '' && !sprintBoard.tasks.some((task) => taskMatchesNameFilter(task, globalNameFilter));

  const { selectedIds, setSelectedIds, tasks: assigneeFilterTasks } = assigneeFilter;
  const handleAssigneeToggle = useCallback(
    (id: string) => {
      setSelectedIds((current) => {
        const next = new Set(current);
        if (next.has(id)) next.delete(id);
        else next.add(id);
        return next;
      });
    },
    [setSelectedIds]
  );

  // Люди фильтра канбана — по строкам доски, как и сам фильтр (`SprintBoard.rowAssigneeOf`).
  const { developers, rowAssigneeOf } = sprintBoard;
  const kanban = viewMode === 'kanban';
  const assigneeFilterPeople = useMemo(
    () =>
      kanban
        ? collectBacklogFilterPeople({
            assigneeOf: rowAssigneeOf,
            backlogDevelopers: developers,
            backlogTasks: assigneeFilterTasks,
            sprintBundles: [],
          })
        : [],
    [assigneeFilterTasks, developers, kanban, rowAssigneeOf]
  );

  return (
    <div
      className={`relative z-10 flex-shrink-0 px-4 py-3 ${
        kanban ? 'border-b border-transparent' : 'border-b border-gray-200 dark:border-gray-700'
      }`}
    >
      <div className="flex w-full min-w-0 flex-col gap-2">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          <div className="flex flex-1 items-center gap-x-3">
            <div className="max-w-[min(100%,24rem)] shrink-0">
              <SprintSelectorWithCreate {...sprint} loading={reload.loading} surface="glass" />
            </div>
            <SprintPlannerScoreMark />
            <div className="min-w-[9rem] max-w-[16rem] flex-1 basis-[12rem]">
              <SearchInput
                className="min-w-0 max-w-full"
                placeholder={t('sprintPlanner.controls.searchPlaceholder')}
                size="md"
                surface="glass"
                value={globalNameFilter}
                onChange={focus.setGlobalNameFilter}
              />
            </div>
            {searchHasNoMatches ? (
              <span className="shrink-0 text-xs text-ds-text-muted" role="status">
                {t('sprintPlanner.controls.searchNoMatches')}
              </span>
            ) : null}
            {assigneeFilterPeople.length > 0 ? (
              <BacklogAssigneeFilter
                people={assigneeFilterPeople}
                selectedIds={selectedIds}
                onToggle={handleAssigneeToggle}
              />
            ) : null}
            <ReleaseHoroscopeChip />
          </div>
          <SprintPlannerControlsBarRightSection
            reload={reload}
            selectedSprintId={sprint.selectedSprintId}
            setViewMode={setViewMode}
            viewMode={viewMode}
          />
        </div>
        {viewMode === 'features' ? <FeatureLanePeopleLoad /> : null}
      </div>
    </div>
  );
});
