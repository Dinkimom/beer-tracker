'use client';

import type { StickyNoteColor } from '@/lib/comments/stickyNoteColor';
import type { SwimlaneNoteClipboard } from '@/lib/comments/swimlaneNoteClipboard';
import type { Comment } from '@/types';
import type { PointerEvent as ReactPointerEvent } from 'react';

import { useEffect, useMemo, useRef } from 'react';

import { getPartsPerDay } from '@/constants';
import {
  PASTED_VIDEO_CARD_SIZE,
  pasteNoteAtSwimlaneCell,
  pasteVideoAtSwimlaneCell,
} from '@/features/sprint/components/SprintPlanner/hooks/pasteQuickAddNoteDraft';
import { fileFromClipboardData } from '@/features/task/utils/localPlannerImageFile';
import { useSwimlaneImagesVisibleStorage, useSwimlaneNotesVisibleStorage } from '@/hooks/useLocalStorage';
import { PLANNER_COMMENT_TEXT_MAX_LENGTH } from '@/lib/comments/excalidrawCommentPayload';
import { DEFAULT_PLANNER_COMMENT_CARD_ROW_HEIGHT } from '@/lib/comments/plannerCommentCardRow';
import { useRootStore } from '@/lib/layers';
import { clampPlannerPasteStartCell, resolvePlannerCellPaste } from '@/lib/planner/plannerCellPaste';

/** Длительность фотокарточки при вставке — как у черновика фото. */
const PASTED_PHOTO_DURATION_PARTS = 2;

interface SwimlaneCellPasteInput {
  assigneeId: string;
  cellIndex: number;
  clipboardData: DataTransfer | null;
  /** Слой «Фото» включён: фото и видео. */
  imagesVisible: boolean;
  /** Заметка из «Копировать». */
  noteClipboard: SwimlaneNoteClipboard | null;
  /** Слой «Заметки» включён. */
  notesVisible: boolean;
  stickyNoteColor: StickyNoteColor;
  timelineTotalParts: number;
  onCommentCreate?: (comment: Comment) => void;
  /** Черновик фото из файла; `undefined` — хранилище файлов не настроено. */
  onCreateTaskInCell?: (payload: {
    assigneeId: string;
    day: number;
    imageFile: File;
    part: number;
  }) => void;
}

function dayPartAt(input: SwimlaneCellPasteInput, durationParts: number): { day: number; part: number } {
  const cell = clampPlannerPasteStartCell(input.cellIndex, durationParts, input.timelineTotalParts);
  return { day: Math.floor(cell / getPartsPerDay()), part: cell % getPartsPerDay() };
}

function pasteNote(input: SwimlaneCellPasteInput, clipboard: SwimlaneNoteClipboard): boolean {
  const { onCommentCreate } = input;
  if (!input.notesVisible || !onCommentCreate) {
    return false;
  }
  pasteNoteAtSwimlaneCell({
    assigneeId: input.assigneeId,
    clipboard,
    onCommentCreate,
    ...dayPartAt(input, clipboard.width),
  });
  return true;
}

/**
 * Ставит содержимое буфера в ячейку: что именно — решает `resolvePlannerCellPaste`.
 * `false` — вставлять нечего или слой/хранилище для этого вида выключены.
 */
export function applySwimlaneCellPaste(input: SwimlaneCellPasteInput): boolean {
  const file = fileFromClipboardData(input.clipboardData);
  const paste = resolvePlannerCellPaste({
    copiedNoteText: input.noteClipboard?.text ?? null,
    hasImage: file != null,
    text: input.clipboardData?.getData?.('text/plain') ?? '',
  });
  if (!paste) {
    return false;
  }
  if (paste.kind === 'video') {
    if (!input.imagesVisible || !input.onCommentCreate) {
      return false;
    }
    pasteVideoAtSwimlaneCell({
      assigneeId: input.assigneeId,
      link: paste.link,
      onCommentCreate: input.onCommentCreate,
      ...dayPartAt(input, PASTED_VIDEO_CARD_SIZE.durationParts),
    });
    return true;
  }
  if (paste.kind === 'image') {
    if (!input.imagesVisible || !input.onCreateTaskInCell || !file) {
      return false;
    }
    input.onCreateTaskInCell({
      assigneeId: input.assigneeId,
      imageFile: file,
      ...dayPartAt(input, PASTED_PHOTO_DURATION_PARTS),
    });
    return true;
  }
  if (paste.kind === 'copiedNote') {
    return input.noteClipboard ? pasteNote(input, input.noteClipboard) : false;
  }
  return pasteNote(input, {
    color: input.stickyNoteColor,
    height: DEFAULT_PLANNER_COMMENT_CARD_ROW_HEIGHT,
    text: paste.text.slice(0, PLANNER_COMMENT_TEXT_MAX_LENGTH),
    width: DEFAULT_PLANNER_COMMENT_CARD_ROW_HEIGHT,
  });
}

/** Ячейка таймлайна под указателем: строка поделена на равные части по ширине. */
export function swimlaneCellIndexAtClientX(
  rect: { left: number; width: number },
  clientX: number,
  timelineTotalParts: number
): number | null {
  if (rect.width <= 0 || timelineTotalParts <= 0) {
    return null;
  }
  const cell = Math.floor(((clientX - rect.left) / rect.width) * timelineTotalParts);
  return cell >= 0 && cell < timelineTotalParts ? cell : null;
}

function isEditableElement(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) {
    return false;
  }
  return target.isContentEditable || target.matches('input, textarea, select');
}

interface HoverPoint {
  element: HTMLElement;
  x: number;
  y: number;
}

/**
 * Ячейка под указателем прямо сейчас. `null`, если строку перекрыло окно или меню либо она
 * уехала из-под указателя при прокрутке: `pointerleave` в этих случаях не приходит.
 */
function hoveredCellIndex(point: HoverPoint | null, timelineTotalParts: number): number | null {
  if (!point) {
    return null;
  }
  const top = document.elementFromPoint(point.x, point.y);
  if (!top || !point.element.contains(top)) {
    return null;
  }
  return swimlaneCellIndexAtClientX(point.element.getBoundingClientRect(), point.x, timelineTotalParts);
}

/**
 * Ctrl+V над строкой свимлейна ставит содержимое буфера в ячейку под указателем — при любом
 * инструменте, в том числе курсоре. Возвращает обработчики указателя для таймлайна строки.
 */
export function useSwimlaneHoverCellPaste(input: {
  assigneeId: string;
  /** `false` — идёт перетаскивание, связь или открыт черновик: вставку забирает он. */
  enabled: boolean;
  timelineTotalParts: number;
  onCommentCreate?: (comment: Comment) => void;
  onCreateTaskInCell?: SwimlaneCellPasteInput['onCreateTaskInCell'];
}): {
  onPointerLeave: () => void;
  onPointerMove: (event: ReactPointerEvent<HTMLElement>) => void;
} {
  const { assigneeId, enabled, onCommentCreate, onCreateTaskInCell, timelineTotalParts } = input;
  const { sprintPlannerUi } = useRootStore();
  const [notesVisible] = useSwimlaneNotesVisibleStorage();
  const [imagesVisible] = useSwimlaneImagesVisibleStorage();
  const hoverRef = useRef<HoverPoint | null>(null);

  useEffect(() => {
    if (!enabled) {
      return;
    }
    const onPaste = (event: ClipboardEvent) => {
      if (isEditableElement(event.target) || isEditableElement(document.activeElement)) {
        return;
      }
      const cellIndex = hoveredCellIndex(hoverRef.current, timelineTotalParts);
      if (cellIndex == null) {
        return;
      }
      const applied = applySwimlaneCellPaste({
        assigneeId,
        cellIndex,
        clipboardData: event.clipboardData,
        imagesVisible,
        noteClipboard: sprintPlannerUi.tools.noteClipboard,
        notesVisible,
        onCommentCreate,
        onCreateTaskInCell,
        stickyNoteColor: sprintPlannerUi.tools.stickyNoteColor,
        timelineTotalParts,
      });
      if (applied) {
        event.preventDefault();
      }
    };
    document.addEventListener('paste', onPaste);
    return () => document.removeEventListener('paste', onPaste);
  }, [
    assigneeId,
    enabled,
    imagesVisible,
    notesVisible,
    onCommentCreate,
    onCreateTaskInCell,
    sprintPlannerUi,
    timelineTotalParts,
  ]);

  return useMemo(
    () => ({
      onPointerLeave: () => {
        hoverRef.current = null;
      },
      onPointerMove: (event: ReactPointerEvent<HTMLElement>) => {
        hoverRef.current = { element: event.currentTarget, x: event.clientX, y: event.clientY };
      },
    }),
    []
  );
}
