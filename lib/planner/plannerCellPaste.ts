import { parsePlannerVideoLink, type PlannerVideoLink } from './plannerVideoLink';

/**
 * Что вставка из буфера ставит в ячейку свимлейна — решает содержимое буфера, а не выбранный
 * инструмент:
 * 1. ссылка на видео → видео-карточка;
 * 2. в буфере то, что положило «Копировать» заметки (тот же текст или текста нет вовсе) → копия
 *    заметки с цветом и размером;
 * 3. картинка → фотокарточка;
 * 4. любой другой текст → новая заметка.
 * Скопированная заметка уступает, как только в системном буфере появился другой текст.
 */
type PlannerCellPaste =
  | { kind: 'copiedNote' }
  | { kind: 'image' }
  | { kind: 'textNote'; text: string }
  | { kind: 'video'; link: PlannerVideoLink };

function sameClipboardText(a: string, b: string): boolean {
  return a.replace(/\r\n/g, '\n').trim() === b.replace(/\r\n/g, '\n').trim();
}

export function resolvePlannerCellPaste(input: {
  /** Текст заметки из «Копировать»; `null` — заметку не копировали. */
  copiedNoteText: string | null;
  hasImage: boolean;
  text: string;
}): PlannerCellPaste | null {
  const text = input.text.trim();
  const link = parsePlannerVideoLink(text);
  if (link) {
    return { kind: 'video', link };
  }
  if (input.copiedNoteText != null && (text === '' || sameClipboardText(text, input.copiedNoteText))) {
    return { kind: 'copiedNote' };
  }
  if (input.hasImage) {
    return { kind: 'image' };
  }
  return text === '' ? null : { kind: 'textNote', text };
}

/** Старт карточки, сдвинутый влево так, чтобы она поместилась до конца спринта. */
export function clampPlannerPasteStartCell(
  cellIndex: number,
  durationParts: number,
  timelineTotalParts: number
): number {
  return Math.max(0, Math.min(cellIndex, timelineTotalParts - Math.max(1, durationParts)));
}
