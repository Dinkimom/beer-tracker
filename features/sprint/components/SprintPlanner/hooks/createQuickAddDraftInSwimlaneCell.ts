import type { QuickAddDraftKind } from '@/features/task/components/TaskBar/components/quickAddMenu/types';
import type { SwimlanePlacementTool } from '@/lib/layers';
import type { Comment, Developer, Task, TaskParent, TaskPosition } from '@/types';

import toast from 'react-hot-toast';

import { playStickyNoteSaveMotion } from '@/features/comments/utils/stickyNoteSaveMotion';
import {
  createLocalPlannerImageObjectUrl,
  prepareLocalPlannerImageFile,
} from '@/features/task/utils/localPlannerImageFile';
import { buildTicTacToeComment } from '@/features/widgets/buildTicTacToeComment';
import { parseStickyNoteColor, type StickyNoteColor } from '@/lib/comments/stickyNoteColor';
import { isPlannerQuickAddDraftId, PLANNER_QUICK_ADD_DRAFT_ID_PREFIX } from '@/lib/planner/plannerCardKind';
import { randomUuid } from '@/lib/randomUuid';
import { isTeamSwimlaneAssigneeId } from '@/lib/swimlane/teamSwimlaneAssignee';

import {
  canQuickAddOnSwimlaneLane,
  placementToolToDraftKind,
  releaseCardPlacementTool,
} from '../utils/swimlanePlacementToolbar';

import { resolveQuickAddDraftDurationParts } from './applyQuickAddDraftFields';

interface CreateQuickAddDraftInSwimlaneCellInput {
  assigneeId: string;
  boardIdForPlannerData: number | null;
  day: number;
  developers: Developer[];
  imageUrl?: string;
  kind?: QuickAddDraftKind;
  parent?: TaskParent;
  part: number;
  stickyNoteColor?: StickyNoteColor;
  tasksMap: Map<string, Task>;
  timelineTotalParts: number;
  getQueueByBoardId: (boardId: number | null) => string | null;
  onCreated?: (taskId: string, kind: QuickAddDraftKind | undefined) => void;
  setTaskPositions: (
    updater: (prev: Map<string, TaskPosition>) => Map<string, TaskPosition>,
    options: { recordHistory: boolean }
  ) => void;
  setTasks: (updater: (prev: Task[]) => Task[]) => void;
}

/** `null` — вид не помещается от ячейки до конца спринта: черновик не создаём (T4). */
export function createQuickAddDraftInSwimlaneCell(
  input: CreateQuickAddDraftInSwimlaneCellInput
): string | null {
  const kind = input.kind;
  const duration = resolveQuickAddDraftDurationParts(
    kind ?? 'task',
    input.day,
    input.part,
    input.timelineTotalParts
  );
  if (duration == null) {
    return null;
  }
  const draftTaskId = `${PLANNER_QUICK_ADD_DRAFT_ID_PREFIX}${randomUuid()}`;
  const assigneeName = input.developers.find((dev) => dev.id === input.assigneeId)?.name;
  const defaultQueue = input.getQueueByBoardId(input.boardIdForPlannerData) ?? undefined;
  input.setTasks((prev) => {
    const withoutDrafts = prev.filter((task) => task.isLocalTask !== true);
    return [
      ...withoutDrafts,
      {
        assignee: input.assigneeId,
        assigneeName,
        id: draftTaskId,
        imageUrl: input.imageUrl,
        isLocalTask: true,
        link: '#',
        localDraftKind: kind,
        name: '',
        ...(input.parent ? { parent: input.parent } : {}),
        status: 'todo',
        stickyNoteColor: kind === 'comment' ? parseStickyNoteColor(input.stickyNoteColor) : undefined,
        storyPoints: kind === 'task' ? 1 : 0,
        team: 'Back',
        trackerQueue: defaultQueue,
        type: 'task',
      },
    ];
  });
  input.setTaskPositions((prev) => {
    const next = new Map(prev);
    for (const [taskId] of next) {
      const task = input.tasksMap.get(taskId);
      const isLocalDraft =
        task?.isLocalTask === true ||
        (task == null && isPlannerQuickAddDraftId(String(taskId)));
      if (isLocalDraft) {
        next.delete(taskId);
      }
    }
    next.set(draftTaskId, {
      assignee: input.assigneeId,
      duration,
      plannedDuration: duration,
      plannedStartDay: input.day,
      plannedStartPart: input.part,
      startDay: input.day,
      startPart: input.part,
      taskId: draftTaskId,
    });
    return next;
  }, { recordHistory: true });
  if (kind === 'comment') {
    playStickyNoteSaveMotion(draftTaskId, 'place');
  }
  input.onCreated?.(draftTaskId, kind);
  return draftTaskId;
}

export async function openQuickAddDraftInSwimlaneCell(
  input: CreateQuickAddDraftInSwimlaneCellInput & {
    allowImageDraft?: boolean;
    imageFile?: File;
    t: (key: string) => string;
  }
): Promise<string | null> {
  if (input.imageFile && input.allowImageDraft === false) {
    return null;
  }
  const kind = input.imageFile ? 'image' : input.kind;
  if (resolveQuickAddDraftDurationParts(kind, input.day, input.part, input.timelineTotalParts) == null) {
    toast.error(input.t('sprintPlanner.swimlane.quickAddMenu.kindDoesNotFitSprint'));
    return null;
  }
  if (!input.imageFile) {
    return createQuickAddDraftInSwimlaneCell(input);
  }
  const prepared = await prepareLocalPlannerImageFile(input.imageFile);
  if (!prepared.ok) {
    toast.error(
      input.t(
        prepared.reason === 'type'
          ? 'sprintPlanner.swimlane.quickAddMenu.imageInvalidType'
          : 'sprintPlanner.swimlane.quickAddMenu.imageTooLarge'
      )
    );
    return null;
  }
  return createQuickAddDraftInSwimlaneCell({
    ...input,
    imageUrl: createLocalPlannerImageObjectUrl(prepared.file),
    kind: 'image',
  });
}

export async function createSwimlaneCellFromPlacementTool(
  input: CreateQuickAddDraftInSwimlaneCellInput & {
    allowImageDraft?: boolean;
    imageFile?: File;
    placementTool: SwimlanePlacementTool;
    t: (key: string) => string;
    onCommentCreate?: (comment: Comment) => void;
    getPlacementTool?: () => SwimlanePlacementTool;
    keepInlineCardDraftRef?: { current: boolean };
    setPlacementTool?: (tool: SwimlanePlacementTool) => void;
  }
): Promise<boolean> {
  const placed = await placeSwimlaneCellFromPlacementTool(input);
  if (input.getPlacementTool && input.keepInlineCardDraftRef && input.setPlacementTool) {
    releaseCardPlacementTool({
      activeTool: input.getPlacementTool(),
      keepInlineCardDraftRef: input.keepInlineCardDraftRef,
      placed,
      placementTool: input.placementTool,
      setPlacementTool: input.setPlacementTool,
    });
  }
  return placed;
}

async function placeSwimlaneCellFromPlacementTool(
  input: CreateQuickAddDraftInSwimlaneCellInput & {
    allowImageDraft?: boolean;
    imageFile?: File;
    placementTool: SwimlanePlacementTool;
    t: (key: string) => string;
    onCommentCreate?: (comment: Comment) => void;
  }
): Promise<boolean> {
  // Картинка из буфера ставится при любом инструменте, в том числе курсоре.
  if (
    !input.imageFile &&
    !canQuickAddOnSwimlaneLane({
      isTeamLane: isTeamSwimlaneAssigneeId(input.assigneeId),
      placementTool: input.placementTool,
    })
  ) {
    return false;
  }
  if (!input.imageFile && input.placementTool === 'tictactoe') {
    input.onCommentCreate?.(
      buildTicTacToeComment({
        assigneeId: input.assigneeId,
        day: input.day,
        parent: input.parent,
        part: input.part,
        timelineTotalParts: input.timelineTotalParts,
      })
    );
    return input.onCommentCreate != null;
  }
  if (!input.imageFile && input.placementTool === 'availability') {
    return false;
  }
  const draftId = await openQuickAddDraftInSwimlaneCell({
    allowImageDraft: input.allowImageDraft,
    assigneeId: input.assigneeId,
    boardIdForPlannerData: input.boardIdForPlannerData,
    day: input.day,
    developers: input.developers,
    getQueueByBoardId: input.getQueueByBoardId,
    imageFile: input.imageFile,
    kind: input.imageFile ? 'image' : placementToolToDraftKind(input.placementTool),
    onCreated: input.onCreated,
    parent: input.parent,
    part: input.part,
    stickyNoteColor: input.stickyNoteColor,
    setTaskPositions: input.setTaskPositions,
    setTasks: input.setTasks,
    t: input.t,
    tasksMap: input.tasksMap,
    timelineTotalParts: input.timelineTotalParts,
  });
  return draftId != null;
}
