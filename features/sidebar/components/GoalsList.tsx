/**
 * Компонент списка целей
 */

import type { useGoalsTab } from '@/features/sidebar/hooks/useGoalsTab';
import type { GoalPlanRowOption, SprintGoalPlanRow } from '@/lib/sprintGoals/sprintGoalPlanRow';
import type { PlanPatchGoalPreview } from '@/lib/sprints/sprintPlanPatchGoalPreview';
import type { ChecklistItem } from '@/types/tracker';

import { GoalItem, type GoalItemActions, type GoalItemEditing } from '@/features/sidebar/components/GoalItem';
import { GoalPlanPatchToolbar } from '@/features/sidebar/components/GoalPlanPatchToolbar';
import { GoalPlanPatchUpdateDiff } from '@/features/sidebar/components/GoalPlanPatchUpdateDiff';
import { GoalPlanRowSelect } from '@/features/sidebar/components/GoalPlanRowSelect';
import { usePlanPatchGoalPreviewDecisions } from '@/features/sprint/hooks/usePlanPatchGoalPreviewDecisions';

/** Цель в списке: пункт чек-листа и его строка квартального плана (QG5). */
type GoalListItem = ChecklistItem & { planRow?: SprintGoalPlanRow | null };

export interface GoalsListProps {
  canEdit: boolean;
  checklistItems: GoalListItem[];
  goalType: 'delivery' | 'discovery';
  /** Строки плана для привязки; null — планы кварталов ещё грузятся. */
  planRowOptions: readonly GoalPlanRowOption[] | null;
  sprintId: number | null;
  /** Правка, добавление и удаление целей этой секции (`useGoalsTab`). */
  tab: ReturnType<typeof useGoalsTab>;
  updatingItems: Set<string>;
  onCheckboxChange: (itemId: string, checked: boolean) => void;
  onPlanRowChange: (itemId: string, planRow: SprintGoalPlanRow | null) => void;
}

const noop = () => {};
/** Строка без действий: удаляемая цель и черновик агента показываются как обычные, но неактивны. */
const INERT_ACTIONS: GoalItemActions = { canEdit: false, onDelete: noop, onStartEdit: noop };

function shownGoalItem(item: ChecklistItem, preview: PlanPatchGoalPreview | undefined): ChecklistItem {
  if (preview?.action !== 'update') {
    return item;
  }
  return { ...item, checked: preview.done, text: preview.text };
}

function goalChecklistItem(preview: PlanPatchGoalPreview): ChecklistItem {
  return {
    checked: preview.done,
    checklistItemType: 'standard',
    id: preview.goalId,
    text: preview.text,
  };
}

export function GoalsList({
  canEdit,
  checklistItems,
  goalType,
  onCheckboxChange,
  onPlanRowChange,
  planRowOptions,
  sprintId,
  tab,
  updatingItems,
}: GoalsListProps) {
  const { deletingItems, editingId, newGoalId } = tab;
  const editing: GoalItemEditing = {
    text: tab.editingText,
    onCancel: tab.handleCancelEdit,
    onChange: tab.setEditingText,
    onSave: tab.handleSaveEdit,
  };
  const decisions = usePlanPatchGoalPreviewDecisions(sprintId);
  const previews = decisions.previews.filter((preview) => preview.goalType === goalType);
  const previewById = new Map(
    previews.filter((preview) => preview.action !== 'create').map((preview) => [preview.goalId, preview])
  );
  const knownIds = new Set(checklistItems.map((item) => item.id));
  const creates = previews.filter((preview) => preview.action === 'create' && !knownIds.has(preview.goalId));
  const total = checklistItems.length;
  const completed = checklistItems.filter((i) => i.checked).length;
  const displayTotal = total || (newGoalId ? 1 : 0);
  const hasRows = checklistItems.length > 0 || Boolean(newGoalId) || creates.length > 0;

  return (
    <div className="px-4 pb-2">
      <div className="flex items-center gap-2 mt-3 mb-3">
        <div className="flex-1 h-1.5 bg-gray-200 dark:bg-gray-600 rounded-full overflow-hidden min-w-0">
          <div
            className="h-full bg-blue-600 dark:bg-blue-500 rounded-full transition-all duration-200"
            style={{ width: displayTotal ? `${(completed / displayTotal) * 100}%` : '0%' }}
          />
        </div>
        <span className="text-xs text-gray-500 dark:text-gray-400 tabular-nums flex-shrink-0">
          {completed}/{displayTotal}
        </span>
      </div>
      {hasRows ? (
        <div className="space-y-0.5">
          {checklistItems.map((item, index) => {
            const isDeleting = deletingItems.has(item.id);
            const isAnotherGoalEditing = editingId !== null && editingId !== item.id;
            const preview = previewById.get(item.id);
            return (
              <div key={item.id}>
                <GoalItem
                  actions={{
                    canEdit: canEdit && !isAnotherGoalEditing && preview == null,
                    onDelete: () => tab.handleDeleteGoal(item.id),
                    onStartEdit: () => tab.handleStartEdit(item),
                  }}
                  dimmed={preview?.action === 'delete' || preview?.action === 'update'}
                  editing={editingId === item.id ? editing : undefined}
                  index={index + 1}
                  isUpdating={updatingItems.has(item.id) || isDeleting}
                  item={shownGoalItem(item, preview)}
                  onCheckboxChange={(checked) => onCheckboxChange(item.id, checked)}
                />
                {planRowOptions && editingId !== item.id && !item.id.startsWith('temp-') ? (
                  <div className="-mt-1.5 pb-1 pl-6">
                    <GoalPlanRowSelect
                      canEdit={canEdit && preview == null}
                      disabled={updatingItems.has(item.id) || isDeleting}
                      options={planRowOptions}
                      planRow={item.planRow ?? null}
                      onChange={(planRow) => onPlanRowChange(item.id, planRow)}
                    />
                  </div>
                ) : null}
                {preview?.action === 'update' ? (
                  <GoalPlanPatchUpdateDiff fromText={item.text} />
                ) : null}
                {preview ? (
                  <GoalPlanPatchToolbar
                    preview={preview}
                    sprintId={sprintId}
                    onApprove={(goalId) => {
                      decisions.approve(goalId).catch(() => undefined);
                    }}
                    onReject={(goalId) => {
                      decisions.reject(goalId).catch(() => undefined);
                    }}
                  />
                ) : null}
              </div>
            );
          })}
          {Array.from(deletingItems.entries())
            .filter(([id]) => !checklistItems.some(item => item.id === id))
            .map(([id, item]) => (
              <GoalItem key={id} actions={INERT_ACTIONS} index={0} isUpdating item={item} onCheckboxChange={noop} />
            ))}
          {creates.map((preview, index) => (
            <div key={preview.goalId}>
              <GoalItem
                actions={INERT_ACTIONS}
                dimmed
                index={checklistItems.length + index + 1}
                isUpdating={false}
                item={goalChecklistItem(preview)}
                onCheckboxChange={noop}
              />
              <GoalPlanPatchToolbar
                preview={preview}
                sprintId={sprintId}
                onApprove={(goalId) => {
                  decisions.approve(goalId).catch(() => undefined);
                }}
                onReject={(goalId) => {
                  decisions.reject(goalId).catch(() => undefined);
                }}
              />
            </div>
          ))}
          {newGoalId && (
            <GoalItem
              key={newGoalId}
              actions={{ ...INERT_ACTIONS, canEdit }}
              editing={editingId === newGoalId ? editing : undefined}
              index={checklistItems.length + creates.length + 1}
              isUpdating={tab.isAdding}
              item={{
                id: newGoalId,
                text: '',
                checked: false,
                checklistItemType: 'standard',
              }}
            />
          )}
        </div>
      ) : null}
    </div>
  );
}
