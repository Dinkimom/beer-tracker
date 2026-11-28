import type { SwimlaneNoteClipboard } from '@/lib/comments/swimlaneNoteClipboard';
import type { PlannerVideoLink } from '@/lib/planner/plannerVideoLink';
import type { Comment, Task, TaskParent, TaskPosition } from '@/types';

import { playStickyNoteSaveMotion } from '@/features/comments/utils/stickyNoteSaveMotion';
import { createIdKeepingStickyNoteTilt } from '@/features/comments/utils/stickyNoteTilt';
import { toSwimlaneCommentTaskId } from '@/features/comments/utils/swimlaneCommentTaskBridge';
import { resolveAnnotationPersistFromLaneDraft } from '@/features/swimlane/utils/featureSwimlaneRows';
import { revokeLocalPlannerImageObjectUrl } from '@/features/task/utils/localPlannerImageFile';
import { DEFAULT_STICKY_NOTE_COLOR } from '@/lib/comments/stickyNoteColor';
import { randomUuid } from '@/lib/randomUuid';

import { findQuickAddDraftTask, removeQuickAddDraft } from './quickAddLocalDraft';

interface PasteQuickAddNoteDraftInput {
  clipboard: SwimlaneNoteClipboard;
  taskId: string;
  taskPositions: Map<string, TaskPosition>;
  tasks: Task[];
  onCommentCreate: (comment: Comment) => void;
  setTaskPositions: (
    updater: (prev: Map<string, TaskPosition>) => Map<string, TaskPosition>,
    options: { recordHistory: boolean }
  ) => void;
  setTasks: (updater: (prev: Task[]) => Task[]) => void;
}

export function pasteNoteAtSwimlaneCell(input: {
  assigneeId: string;
  clipboard: SwimlaneNoteClipboard;
  day: number;
  /** Черновик, на месте которого встаёт заметка: наклон листа сохраняется. */
  draftTaskId?: string;
  parent?: TaskParent;
  part: number;
  onCommentCreate: (comment: Comment) => void;
}): void {
  const newId = input.draftTaskId
    ? createIdKeepingStickyNoteTilt(input.draftTaskId, toSwimlaneCommentTaskId)
    : randomUuid();
  playStickyNoteSaveMotion(toSwimlaneCommentTaskId(newId), 'stick');
  input.onCommentCreate({
    id: newId,
    clientInstanceId: newId,
    text: input.clipboard.text,
    color: input.clipboard.color,
    assigneeId: input.assigneeId,
    day: input.day,
    part: input.part,
    skipMentionNotifications: true,
    x: 0,
    y: 0,
    width: input.clipboard.width,
    height: input.clipboard.height,
    ...(input.parent ? { parent: input.parent } : {}),
  });
}

/** Видео-карточка на день в ширину и три строки в высоту: в такой плеер уже можно смотреть. */
export const PASTED_VIDEO_CARD_SIZE = { durationParts: 3, rowSpan: 3 } as const;

/** Видео-карточка: фотокарточка (`kind = 'image'`) без файла, со ссылкой. */
export function pasteVideoAtSwimlaneCell(input: {
  assigneeId: string;
  caption?: string;
  day: number;
  /** Ширина в частях; по умолчанию — `PASTED_VIDEO_CARD_SIZE`. */
  durationParts?: number;
  link: PlannerVideoLink;
  parent?: TaskParent;
  part: number;
  onCommentCreate: (comment: Comment) => void;
}): void {
  const id = randomUuid();
  input.onCommentCreate({
    id,
    clientInstanceId: id,
    kind: 'image',
    videoUrl: input.link.url,
    text: input.caption?.trim() ?? '',
    color: DEFAULT_STICKY_NOTE_COLOR,
    assigneeId: input.assigneeId,
    day: input.day,
    part: input.part,
    skipMentionNotifications: true,
    x: 0,
    y: 0,
    width: input.durationParts ?? PASTED_VIDEO_CARD_SIZE.durationParts,
    height: PASTED_VIDEO_CARD_SIZE.rowSpan,
    ...(input.parent ? { parent: input.parent } : {}),
  });
}

/** Куда встаёт карточка вместо черновика: его ячейка, исполнитель и родитель. `null` — черновика нет. */
function resolveQuickAddDraftCell(input: Omit<PasteQuickAddNoteDraftInput, 'clipboard'>): {
  cell: { assigneeId: string; day: number; parent?: TaskParent; part: number };
  draftTask: Task;
  durationParts: number;
} | null {
  const draftTask = findQuickAddDraftTask(input);
  const draftPosition = input.taskPositions.get(input.taskId);
  if (!draftTask || !draftPosition) {
    return null;
  }
  const persist = resolveAnnotationPersistFromLaneDraft(draftTask, draftPosition.assignee);
  return {
    cell: { ...persist, day: draftPosition.startDay, part: draftPosition.startPart },
    draftTask,
    durationParts: draftPosition.duration,
  };
}

/** Ссылка на видео, вставленная в черновик фото: черновик сразу становится видео-карточкой. */
export function pasteQuickAddVideoDraft(
  input: Omit<PasteQuickAddNoteDraftInput, 'clipboard'> & { caption?: string; link: PlannerVideoLink }
): 'created' | 'noop' {
  const draft = resolveQuickAddDraftCell(input);
  if (!draft) {
    return 'noop';
  }
  pasteVideoAtSwimlaneCell({
    ...draft.cell,
    caption: input.caption ?? draft.draftTask.name,
    // Черновик фото уже занял место на доске: шире него карточка не становится.
    durationParts: draft.durationParts,
    link: input.link,
    onCommentCreate: input.onCommentCreate,
  });
  revokeLocalPlannerImageObjectUrl(draft.draftTask.imageUrl);
  removeQuickAddDraft(input);
  return 'created';
}

export function pasteQuickAddNoteDraft(input: PasteQuickAddNoteDraftInput): 'created' | 'noop' {
  const draft = resolveQuickAddDraftCell(input);
  if (!draft) {
    return 'noop';
  }
  pasteNoteAtSwimlaneCell({
    ...draft.cell,
    clipboard: input.clipboard,
    draftTaskId: input.taskId,
    onCommentCreate: input.onCommentCreate,
  });
  removeQuickAddDraft(input);
  return 'created';
}
