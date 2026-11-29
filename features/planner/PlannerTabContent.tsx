'use client';

import type { SprintTab } from '@/components/PageHeader';
import type { Task } from '@/types';
import type { SprintInfo, SprintListItem } from '@/types/tracker';

import dynamic from 'next/dynamic';

import { SprintPlanner } from '@/features/sprint/components/SprintPlanner';

const BacklogPage = dynamic(
  () => import('@/features/backlog/components/BacklogPage').then((mod) => mod.BacklogPage),
  { ssr: false }
);

const BurndownChart = dynamic(
  () => import('@/features/burndown/components/BurndownChart').then((mod) => mod.BurndownChart),
  { ssr: false }
);

const SprintMetricsPage = dynamic(
  () =>
    import('@/features/sprint-metrics/components/SprintMetricsPage').then(
      (mod) => mod.SprintMetricsPage
    ),
  { ssr: false }
);

const QuarterlyPlanPage = dynamic(
  () => import('@/features/quarterly-plan/QuarterlyPlanPage').then((mod) => mod.QuarterlyPlanPage),
  { ssr: false }
);

const RetroPage = dynamic(
  () => import('@/features/retro/components/RetroPage').then((mod) => mod.RetroPage),
  { ssr: false }
);

interface PlannerTabContentProps {
  activeTab: SprintTab;
  /**
   * Демо-планер: организация, чьи правила интеграции берёт доска. Доска тогда задана страницей
   * (`lockedBoardId`), а не выбором, сохранённым в браузере.
   */
  demoRulesOrganizationId?: string;
  goalTaskIds: string[];
  loading: boolean;
  reloadTasksPending: boolean;
  selectedBoardId: number;
  sprintInfo: SprintInfo | null;
  /** Выбор спринта: список, выбранный и его смена — вкладкам со своим селектором спринта уходит целиком. */
  sprintSelection: {
    selectedSprintId: number | null;
    sprints: SprintListItem[];
    sprintsLoading: boolean;
    onSprintChange: (sprintId: number | null) => void;
  };
  tasks: Task[];
  tasksPending: boolean;
  onTasksReload: (options?: { showToast?: boolean }) => void;
}

/** Экран активной вкладки планера — один на боевую страницу и на демо. */
export function PlannerTabContent({
  activeTab,
  demoRulesOrganizationId,
  goalTaskIds,
  loading,
  reloadTasksPending,
  selectedBoardId,
  sprintInfo,
  sprintSelection,
  tasks,
  tasksPending,
  onTasksReload,
}: PlannerTabContentProps) {
  const lockedBoardId = demoRulesOrganizationId == null ? undefined : selectedBoardId;

  return (
    <>
      {activeTab === 'backlog' && (
        <BacklogPage
          lockedBoardId={lockedBoardId}
          sprints={sprintSelection.sprints}
          sprintsLoading={sprintSelection.sprintsLoading}
        />
      )}

      {activeTab === 'board' && (
        <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
          <SprintPlanner
            {...sprintSelection}
            demoPlannerRulesOrganizationId={demoRulesOrganizationId}
            goalTaskIds={goalTaskIds}
            loading={loading}
            lockedBoardId={lockedBoardId}
            sprintInfo={sprintInfo}
            tasksReloading={reloadTasksPending}
            onTasksReload={onTasksReload}
          />
        </div>
      )}

      {activeTab === 'burndown' && (
        <BurndownChart
          {...sprintSelection}
          boardId={selectedBoardId}
          goalTaskIdsForTiles={goalTaskIds}
          sprintTasksForTiles={tasksPending ? undefined : tasks}
        />
      )}

      {activeTab === 'metrics' && <SprintMetricsPage boardId={selectedBoardId} />}

      {/* План общий на организацию: доска и спринт его не меняют. */}
      {activeTab === 'quarter' && <QuarterlyPlanPage />}

      {activeTab === 'retro' && (
        <RetroPage {...sprintSelection} boardId={selectedBoardId} tasks={tasks} tasksPending={tasksPending} />
      )}
    </>
  );
}
