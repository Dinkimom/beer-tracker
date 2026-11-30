import type { Task } from '@/types';

import {
  resolveTaskCardSlots,
  taskCardDensityFromDuration,
  taskCardBoardFieldsOutsideSlots,
  taskCardFieldsSuppressedByKind,
  type ResolvedTaskCardSlots,
  type TaskCardBoard,
  type TaskCardSlotLayout,
} from '@/lib/taskCard/taskCardSlots';

export function resolveSwimlaneTaskCardSlots(input: {
  /**
   * Исполнитель из правой группы подвала — в левую, за статус и оценку. В режиме «по фичам» правый край
   * длинной карточки уходит за экран, и исполнителя там не видно.
   */
  assigneeNextToStatus?: boolean;
  board?: TaskCardBoard;
  displayDuration?: number;
  hasAssignee: boolean;
  hasEstimate: boolean;
  hasKey: boolean;
  hideParent: boolean;
  layout: TaskCardSlotLayout;
  task: Pick<
    Task,
    | 'customFieldValues'
    | 'isLocalTask'
    | 'localDraftKind'
    | 'originalStatus'
    | 'originalStatusDisplay'
    | 'parent'
    | 'priority'
    | 'type'
  >;
}): ResolvedTaskCardSlots {
  const suppressFields = [
    ...taskCardFieldsSuppressedByKind(input.task),
    ...taskCardBoardFieldsOutsideSlots(input.board ?? 'swimlane'),
  ];
  if (input.hideParent) {
    suppressFields.push('parent');
  }
  const slots = resolveTaskCardSlots({
    customFieldValues: input.task.customFieldValues,
    density: taskCardDensityFromDuration(input.displayDuration),
    hasAssignee: input.hasAssignee,
    hasEstimate: input.hasEstimate,
    hasKey: input.hasKey,
    hasParent: Boolean(input.task.parent),
    hasPriority: Boolean(input.task.priority),
    hasStatus: Boolean(input.task.originalStatus?.trim() || input.task.originalStatusDisplay?.trim()),
    hasType: Boolean(input.task.type),
    layout: input.layout,
    suppressFields,
  });
  const assignee = input.assigneeNextToStatus
    ? slots.footerEnd.filter((item) => item.field === 'assignee')
    : [];
  if (assignee.length === 0) {
    return slots;
  }
  return {
    ...slots,
    footer: [...slots.footer, ...assignee],
    footerEnd: slots.footerEnd.filter((item) => item.field !== 'assignee'),
  };
}
