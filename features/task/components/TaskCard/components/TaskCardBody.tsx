'use client';

import type { TaskCardEditing } from '../TaskCard';
import type { TaskCardSlotItemContext } from '@/features/task/components/TaskCard/slots/taskCardSlotItemContext';
import type { PlanningPhaseCardColorScheme } from '@/hooks/useLocalStorage';
import type { Task, Developer, TaskCardVariant } from '@/types';

import { useI18n } from '@/contexts/LanguageContext';
import { resolveFeatureDraftParentLabel } from '@/features/swimlane/utils/featureDraftParentLabel';
import { useResolvedTaskCardSlotLayout } from '@/hooks/useLocalStorage';
import {
  formatTaskStoryPointsForDisplay,
  formatTaskTestPointsForDisplay,
} from '@/lib/pointsUtils';

import { useFeatureDraftRowNames } from '../FeatureDraftRowNamesContext';
import { useFeatureLaneShowAssigneeAvatar } from '../FeatureLaneCardUiContext';
import { resolveSwimlaneTaskCardSlots } from '../slots/resolveSwimlaneTaskCardSlots';
import { TaskCardSlotItems } from '../slots/TaskCardSlotItems';
import { useTaskCardBoard } from '../TaskCardBoardContext';
import { resolveTaskCardEstimateVisibility } from '../taskCardEstimateVisibility';
import { useTaskCardEstimateMapping } from '../useTaskCardEstimateMapping';

import {
  resolveTaskCardBodyContext,
} from './taskCardBodyContextHelpers';
import { resolveSwimlaneStoryPointsForDisplay } from './taskCardBodyHelpers';
import {
  isTaskCardTrackerTask,
  resolveTaskCardBodyStackClass,
  resolveTaskCardContentDisplayDuration,
  shouldShowTaskCardSwimlaneAssigneeAvatar,
  TaskCardSidebarAssigneeRow,
} from './taskCardBodyLayoutHelpers';
import { TaskCardContent } from './TaskCardContent';
import { TaskCardDueDateChip } from './TaskCardDueDateChip';

interface TaskCardBodyProps {
  actualDuration?: number;
  assigneeName?: string;
  developers?: Developer[];
  displayDuration?: number;
  /** Правка листа дорожки (заголовок черновика, текст заметки, фото); у сайдбара нет. */
  editing?: TaskCardEditing;
  isDragging?: boolean;
  isQATask?: boolean;
  isResizing?: boolean;
  phaseCardColorScheme?: PlanningPhaseCardColorScheme;
  task: Task;
  variant?: TaskCardVariant;
}

/**
 * Исполнитель для слота карточки. В режиме «по фичам» (`markUnassigned`) задача трекера без исполнителя
 * так и подписана: по ней тоже планируют нагрузку.
 */
function resolveSlotAssignee(
  bodyContext: ReturnType<typeof resolveTaskCardBodyContext>,
  task: Task,
  markUnassigned: boolean,
  unassignedLabel: string
): TaskCardSlotItemContext['assignee'] {
  const canMarkUnassigned = markUnassigned && isTaskCardTrackerTask(task);
  const label = bodyContext.assigneeDisplayName ?? (canMarkUnassigned ? unassignedLabel : undefined);
  if (!label) {
    return undefined;
  }
  return {
    avatarUrl: bodyContext.assigneeDeveloper?.avatarUrl,
    initials: bodyContext.assigneeInitials,
    initialsVariant: bodyContext.assigneeAvatarVariant,
    label,
    unassigned: !bodyContext.assigneeDisplayName,
  };
}

export function TaskCardBody({
  actualDuration,
  task,
  developers = [],
  assigneeName,
  variant = 'swimlane',
  displayDuration,
  editing,
  isQATask: explicitIsQATask,
  isDragging = false,
  isResizing = false,
  phaseCardColorScheme = 'status',
}: TaskCardBodyProps) {
  const { t } = useI18n();
  const estimateMapping = useTaskCardEstimateMapping();
  const showFeatureLaneAssigneeAvatar = useFeatureLaneShowAssigneeAvatar();
  const featureDraftRowNames = useFeatureDraftRowNames();
  const board = useTaskCardBoard();
  const slotLayout = useResolvedTaskCardSlotLayout(board);
  // Канбан рисует sidebar-карточку, но поля раскладывает своими слотами.
  const kanbanSlots = variant === 'sidebar' && board === 'kanban';
  const parentLabel = task.parent
    ? resolveFeatureDraftParentLabel(task.parent, featureDraftRowNames)
    : '';
  const bodyContext = resolveTaskCardBodyContext({
    assigneeName,
    developers,
    displayDuration,
    explicitIsQATask,
    t,
    task,
    variant,
  });
  const hasEstimate = resolveTaskCardEstimateVisibility({
    hideTestPoints: bodyContext.hideTestPoints,
    isQATask: bodyContext.isQATask,
    mapping: estimateMapping,
    showEstimatesSetting: true,
    taskId: task.id,
  }).showPrimaryEstimate;
  const slotAssignee = resolveSlotAssignee(
    bodyContext,
    task,
    showFeatureLaneAssigneeAvatar,
    t('task.card.noAssignee')
  );
  const hasAssignee = shouldShowTaskCardSwimlaneAssigneeAvatar({
    hasAssignee: Boolean(slotAssignee),
    showAssigneeAvatar: showFeatureLaneAssigneeAvatar,
    task,
    variant,
  });
  const slots = variant === 'swimlane' || kanbanSlots
    ? resolveSwimlaneTaskCardSlots({
        assigneeNextToStatus: showFeatureLaneAssigneeAvatar,
        board,
        // Ширина карточки канбана не зависит от оценки — правила коротких карточек к ней не применяются.
        displayDuration: kanbanSlots ? undefined : displayDuration,
        hasAssignee,
        hasEstimate,
        hasKey: true,
        hideParent: showFeatureLaneAssigneeAvatar,
        layout: slotLayout,
        task,
      })
    : null;
  const estimateLabel = bodyContext.isQATask && !bodyContext.hideTestPoints
    ? formatTaskTestPointsForDisplay(task, 'compact')
    : formatTaskStoryPointsForDisplay(
        { storyPoints: resolveSwimlaneStoryPointsForDisplay(task, actualDuration ?? displayDuration) },
        'compact'
      );
  const slotContext: TaskCardSlotItemContext = {
    assignee: slotAssignee,
    developers,
    estimateLabel,
    isDragging,
    parentLabel,
  };
  const showEyebrow = Boolean(slots && slots.eyebrow.length > 0);
  const showFooter = Boolean(slots && (slots.footer.length > 0 || slots.footerEnd.length > 0));
  return (
    <div
      className={resolveTaskCardBodyStackClass(variant, task.localDraftKind === 'diagram' || task.localDraftKind === 'image' || task.localDraftKind === 'widget', kanbanSlots)}
      data-task-card-body=""
    >
      {showEyebrow && slots ? (
        <TaskCardSlotItems context={slotContext} items={slots.eyebrow} task={task} />
      ) : null}

      <TaskCardContent
        centerTitle={showEyebrow}
        developers={developers}
        displayDuration={resolveTaskCardContentDisplayDuration(variant, displayDuration)}
        editing={editing}
        fontDuration={actualDuration ?? displayDuration}
        isDragging={isDragging}
        isResizing={isResizing}
        phaseCardColorScheme={phaseCardColorScheme}
        slotContext={slotContext}
        task={task}
        titleLeadItems={slots?.titleLead}
        variant={variant}
      />

      {variant === 'sidebar' ? <TaskCardDueDateChip task={task} /> : null}

      {variant === 'sidebar' && (
        <TaskCardSidebarAssigneeRow
          assigneeAvatarUrl={bodyContext.assigneeDeveloper?.avatarUrl}
          assigneeAvatarVariant={bodyContext.assigneeAvatarVariant}
          assigneeDisplayName={bodyContext.assigneeDisplayName}
          assigneeInitials={bodyContext.assigneeInitials}
          assigneeLabel={bodyContext.assigneeLabel}
          assigneeMargin={bodyContext.assigneeMargin}
          assigneeTextSize={bodyContext.assigneeTextSize}
          sidebarAssigneeContent={bodyContext.sidebarAssigneeContent}
        />
      )}

      {showFooter && slots ? (
        <div className="flex min-w-0 shrink-0 items-center gap-1.5">
          <TaskCardSlotItems context={slotContext} items={slots.footer} task={task} />
          <TaskCardSlotItems alignEnd context={slotContext} items={slots.footerEnd} task={task} />
        </div>
      ) : null}
    </div>
  );
}

