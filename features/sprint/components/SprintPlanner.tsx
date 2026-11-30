'use client';

import type { SprintInfo, SprintListItem } from '@/types/tracker';

import { observer } from 'mobx-react-lite';

import { useSprintPlannerViewModel } from './SprintPlanner/hooks/useSprintPlannerViewModel';
import { SprintPlannerView } from './SprintPlanner/SprintPlannerView';

interface SprintPlannerProps {
  /** Доска страницы: её называет адрес планера (в демо — фикстура). На неё идут все запросы данных. */
  boardId: number;
  /** Для `/demo/planner`: UUID организации в БД для загрузки правил интеграции без активного tenant. */
  demoPlannerRulesOrganizationId?: string;
  goalTaskIds?: string[];
  loading?: boolean;
  selectedSprintId: number | null;
  sprintInfo: SprintInfo | null;
  sprints: SprintListItem[];
  sprintsLoading?: boolean;
  /** Идёт перезагрузка задач по кнопке «Обновить задачи» */
  tasksReloading?: boolean;
  onSprintChange: (sprintId: number | null) => void;
  onTasksReload?: (options?: { showToast?: boolean }) => void;
}

export const SprintPlanner = observer(function SprintPlanner({
  sprintInfo,
  sprints,
  selectedSprintId,
  onSprintChange,
  loading: tasksLoading = false,
  sprintsLoading = false,
  goalTaskIds = [],
  onTasksReload,
  tasksReloading = false,
  demoPlannerRulesOrganizationId,
  boardId,
}: SprintPlannerProps) {
  const viewModel = useSprintPlannerViewModel({
    demoPlannerRulesOrganizationId,
    goalTaskIds,
    boardId,
    onSprintChange,
    onTasksReload,
    selectedSprintId,
    sprintInfo,
    sprints,
    sprintsLoading,
    tasksLoading,
    tasksReloading,
  });

  return <SprintPlannerView {...viewModel} />;
});
