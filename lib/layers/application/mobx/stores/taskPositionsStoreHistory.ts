import type { LaneLayerHistoryEntry } from './swimlaneLaneLayersStore';
import type { GetTaskInfoFn } from '@/lib/layers/data/taskPositionsTypes';
import type { TaskPosition } from '@/types';

import { stripPositionSource } from '@/lib/layers/data/mappers/taskPositionToApi';

import {
  laneLayerEntriesHaveChange,
  planHistorySideEffectsHaveChange,
  resolveAppliedComments,
  resolveAppliedTaskParents,
  type PlanHistoryAppliedPayload,
  type PlanHistorySideEffects,
  type PlanHistoryStep,
  type PositionHistoryValue,
} from './planHistoryTypes';

function positionHistoryValuesEqual(
  left: PositionHistoryValue,
  right: PositionHistoryValue
): boolean {
  const normalize = (value: PositionHistoryValue) =>
    value == null ? null : stripPositionSource(value);
  return JSON.stringify(normalize(left)) === JSON.stringify(normalize(right));
}

export function historyStepHasChange(step: PlanHistoryStep): boolean {
  const taskIds = new Set([...step.before.keys(), ...step.after.keys()]);
  for (const taskId of taskIds) {
    if (!positionHistoryValuesEqual(step.before.get(taskId) ?? null, step.after.get(taskId) ?? null)) {
      return true;
    }
  }
  return (
    laneLayerEntriesHaveChange(step.laneLayers) ||
    planHistorySideEffectsHaveChange({
      comments: step.comments,
      taskParents: step.taskParents,
    })
  );
}

/** Слой, заданный в том же обработчике (дроп), откатывается одним шагом с позицией. */
export function withStagedLaneLayers(
  step: PlanHistoryStep,
  staged: ReadonlyMap<string, LaneLayerHistoryEntry> | undefined
): PlanHistoryStep {
  if (!staged) {
    return step;
  }
  return { ...step, laneLayers: new Map([...(step.laneLayers ?? []), ...staged]) };
}

function withSideEffects(
  step: PlanHistoryStep,
  sideEffects?: PlanHistorySideEffects
): PlanHistoryStep {
  if (!sideEffects) {
    return step;
  }
  return {
    ...step,
    comments: sideEffects.comments,
    taskParents: sideEffects.taskParents,
  };
}

export function pendingUpdateForPosition(
  resolveTaskInfo: GetTaskInfoFn | undefined,
  position: TaskPosition
): { devTaskKey?: string; isQa: boolean; position: TaskPosition } {
  const info = resolveTaskInfo ? resolveTaskInfo(position.taskId) : { isQa: false };
  return {
    devTaskKey: info.devTaskKey,
    isQa: info.isQa,
    position,
  };
}

export function planHistoryAppliedPayload(
  values: ReadonlyMap<string, PositionHistoryValue>,
  step: PlanHistoryStep,
  direction: 'after' | 'before',
  resolveTaskInfo: GetTaskInfoFn | undefined
): PlanHistoryAppliedPayload | null {
  const replaced = step[direction === 'before' ? 'after' : 'before'];
  const saves = [];
  for (const [taskId, position] of values) {
    if (position != null) {
      const previous = replaced.get(taskId);
      saves.push({
        ...pendingUpdateForPosition(resolveTaskInfo, position),
        durationChanged: previous != null && previous.duration !== position.duration,
      });
    }
  }
  const taskParents = resolveAppliedTaskParents(step, direction);
  const comments = resolveAppliedComments(step, direction);
  if (saves.length === 0 && !taskParents && !comments) {
    return null;
  }
  return { comments, saves, taskParents };
}

export function historyStepForTask(
  positions: ReadonlyMap<string, TaskPosition>,
  taskId: string,
  nextPosition: PositionHistoryValue,
  sideEffects?: PlanHistorySideEffects
): PlanHistoryStep {
  return withSideEffects(
    {
      after: new Map([[taskId, nextPosition == null ? null : stripPositionSource(nextPosition)]]),
      before: new Map([[taskId, positions.get(taskId) ?? null]]),
    },
    sideEffects
  );
}

export function historyStepForMap(
  positions: ReadonlyMap<string, TaskPosition>,
  updated: ReadonlyMap<string, TaskPosition>,
  sideEffects?: PlanHistorySideEffects
): PlanHistoryStep {
  const taskIds = new Set<string>([...positions.keys(), ...updated.keys()]);
  const before = new Map<string, PositionHistoryValue>();
  const after = new Map<string, PositionHistoryValue>();
  for (const taskId of taskIds) {
    const previous = positions.get(taskId) ?? null;
    const next = updated.get(taskId) ?? null;
    // Только изменённые: шаг отмены не должен трогать карточки, которых правка не касалась.
    if (!positionHistoryValuesEqual(previous, next)) {
      before.set(taskId, previous);
      after.set(taskId, next);
    }
  }
  return withSideEffects({ after, before }, sideEffects);
}
