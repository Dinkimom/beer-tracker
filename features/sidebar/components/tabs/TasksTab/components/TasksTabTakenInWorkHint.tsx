"use client";

import { observer } from "mobx-react-lite";

import { Button } from "@/components/Button";
import { useI18n } from "@/contexts/LanguageContext";
import { useTaskSidebar } from "@/features/sidebar/contexts/TaskSidebarContext";
import { useSprintBoard } from "@/features/sprint/model/SprintBoardContext";

/**
 * Подсказка вкладки «Задачи»: задачи спринта уже в работе, а в плане их нет (взяли мимо доски,
 * например через агента). Какие это задачи — правило модели (`board.takenOutsidePlan`).
 */
export const TasksTabTakenInWorkHint = observer(
  function TasksTabTakenInWorkHint() {
    const { t } = useI18n();
    const { takenOutsidePlan } = useSprintBoard();
    const { onAddTakenToPlan } = useTaskSidebar();

    if (!onAddTakenToPlan || takenOutsidePlan.length === 0) {
      return null;
    }
    const keys = takenOutsidePlan.map((task) => task.id).join(", ");

    return (
      <div className="border-b border-black/10 px-4 py-2 dark:border-white/10">
        <div
          className="flex items-center gap-2 rounded-md border border-amber-500/30 bg-amber-500/10 px-2.5 py-1.5"
          data-testid="taken-in-work-hint"
          role="status"
        >
          <div className="min-w-0 flex-1">
            <p className="text-xs font-medium text-amber-900 dark:text-amber-100">
              {t("sidebar.tasksTab.takenInWork.title", {
                count: takenOutsidePlan.length,
              })}
            </p>
            <p
              className="truncate text-[11px] text-amber-900 dark:text-amber-100"
              title={keys}
            >
              {keys}
            </p>
          </div>
          <Button
            className="h-6 shrink-0 px-2 py-0 text-[11px] font-semibold"
            title={t("sidebar.tasksTab.takenInWork.addTitle")}
            type="button"
            variant="accent"
            onClick={onAddTakenToPlan}
          >
            {t("sidebar.tasksTab.takenInWork.add")}
          </Button>
        </div>
      </div>
    );
  },
);
