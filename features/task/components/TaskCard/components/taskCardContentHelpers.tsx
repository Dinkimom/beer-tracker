import type { SwimlaneCardFieldsVisibility } from '@/hooks/useLocalStorage';
import type { PlanningPhaseCardColorScheme } from '@/hooks/useLocalStorage';
import type { Task, TaskCardVariant } from '@/types';

import { TEAM_TEXT_COLORS } from '@/constants';
import { getStickyNotePlaceholderTextClass } from '@/features/comments/utils/stickyNoteSurfaceClasses';
import { isPlannerAnnotation, isPlannerNonTrackerCard } from '@/lib/planner/plannerCardKind';
import { readPlannerZoom } from '@/lib/planner/plannerZoomAnchor';
import { getStatusColors, resolveStatusForPhaseCardColors } from '@/utils/statusColors';

import { isSwimlaneSingleTimeslotWidth } from '../taskCardLayoutHelpers';

type Translate = (key: string, params?: Record<string, string>) => string;

export function resolveTaskCardTeamTextColor(
  task: Task,
  phaseCardColorScheme: PlanningPhaseCardColorScheme
): string {
  const statusForTitle = resolveStatusForPhaseCardColors(
    phaseCardColorScheme,
    task.originalStatus,
    task.statusColorKey
  );
  const statusColors = getStatusColors(statusForTitle);
  if (isPlannerAnnotation(task)) {
    return '';
  }
  if (task.isLocalTask) {
    return 'text-blue-600 dark:text-blue-300';
  }
  return `${statusColors.text || TEAM_TEXT_COLORS[task.team] || 'text-gray-900'} ${statusColors.textDark || ''}`;
}

export function resolveTaskCardDisplayId(task: Task): string {
  return task.originalTaskId || task.id;
}

/** Extra space so glyph descenders are not clipped by the overflow box. */
const TASK_CARD_TITLE_DESCENDER_RESERVE_PX = 2;
const TASK_CARD_TITLE_FIT_EPSILON_PX = 0.5;
/** Высокая заметка (до 10 строк свимлейна) вмещает десятки строк текста — не резать на 8. */
const TITLE_LINE_CLAMP_PROBE_MAX = 64;

export const TASK_CARD_TITLE_DATA_ATTR = 'data-task-card-title';

/** Fallback clamp before the title wrapper has been measured. */
const TITLE_DEFAULT_MAX_LINES = 3;
/** One-timeslot cards hide parent/meta, so the title can use more of the card. */
const TITLE_SINGLE_TIMESLOT_MAX_LINES_FALLBACK = 5;

export function resolveTaskCardTitleMaxLinesFallback(packed: boolean): number {
  return packed ? TITLE_SINGLE_TIMESLOT_MAX_LINES_FALLBACK : TITLE_DEFAULT_MAX_LINES;
}

export function doesTaskCardTitleLineCountOverflow(input: {
  availableHeight: number;
  descenderReservePx: number;
  measuredBoxHeight: number;
  measuredScrollHeight: number;
}): boolean {
  const fitHeight = input.availableHeight - input.descenderReservePx;
  return (
    input.measuredScrollHeight > input.availableHeight + TASK_CARD_TITLE_FIT_EPSILON_PX
    || input.measuredBoxHeight > fitHeight + TASK_CARD_TITLE_FIT_EPSILON_PX
  );
}

function resolveTaskCardTitleClampTarget(textEl: HTMLElement): HTMLElement {
  if (textEl.style.webkitLineClamp || getComputedStyle(textEl).display === '-webkit-box') {
    return textEl;
  }
  const child = textEl.firstElementChild;
  return child instanceof HTMLElement ? child : textEl;
}

export function resolveTaskCardTitleProbeMaxLines(
  availableHeight: number,
  lineHeight: number
): number {
  if (!lineHeight || Number.isNaN(lineHeight) || availableHeight <= 0) {
    return TITLE_LINE_CLAMP_PROBE_MAX;
  }
  return Math.min(
    TITLE_LINE_CLAMP_PROBE_MAX,
    Math.max(1, Math.ceil(availableHeight / lineHeight) + 1)
  );
}

interface TitleFitProbe {
  best: number;
  clampTarget: HTMLElement;
  hi: number;
  lo: number;
  mid: number;
  previousClamp: string;
  wrapperEl: HTMLElement;
  zoom: number;
}

function startTitleFitProbe(job: { textEl: HTMLElement; wrapperEl: HTMLElement }): TitleFitProbe | null {
  if (job.textEl instanceof HTMLTextAreaElement) return null;
  const availableHeight = job.wrapperEl.clientHeight;
  if (availableHeight <= 0) return null;
  const clampTarget = resolveTaskCardTitleClampTarget(job.textEl);
  const lineHeight = Number.parseFloat(getComputedStyle(clampTarget).lineHeight);
  return {
    best: 1,
    clampTarget,
    hi: Math.max(1, resolveTaskCardTitleProbeMaxLines(availableHeight, lineHeight)),
    lo: 1,
    mid: 1,
    previousClamp: clampTarget.style.webkitLineClamp,
    wrapperEl: job.wrapperEl,
    // getBoundingClientRect — px экрана; остальное — px раскладки: при масштабе доски делим.
    zoom: readPlannerZoom(clampTarget),
  };
}

/**
 * Сколько строк названия влезает в каждую карточку: двоичный поиск по `-webkit-line-clamp`, у всех карточек
 * сразу. На каждом шаге сначала пишем clamp всем, потом читаем размеры всех — одна перекладка на шаг для всей
 * доски, а не на каждую пробу каждой карточки (в Safari перекладка доски — десятки мс). `null` — не мерили
 * (редактор названия, карточка без высоты).
 */
export function fitTaskCardTitleLineCounts(
  jobs: ReadonlyArray<{ textEl: HTMLElement; wrapperEl: HTMLElement }>
): Array<number | null> {
  const probes = jobs.map(startTitleFitProbe);
  const live = probes.filter((probe): probe is TitleFitProbe => probe != null);
  for (const { clampTarget } of live) {
    clampTarget.style.display = '-webkit-box';
    clampTarget.style.overflow = 'hidden';
    clampTarget.style.setProperty('-webkit-box-orient', 'vertical');
  }
  for (let active = live; active.length > 0; active = active.filter((probe) => probe.lo <= probe.hi)) {
    for (const probe of active) {
      probe.mid = Math.floor((probe.lo + probe.hi) / 2);
      probe.clampTarget.style.webkitLineClamp = String(probe.mid);
    }
    for (const probe of active) {
      const overflows = doesTaskCardTitleLineCountOverflow({
        availableHeight: probe.wrapperEl.clientHeight,
        descenderReservePx: TASK_CARD_TITLE_DESCENDER_RESERVE_PX,
        measuredBoxHeight: probe.clampTarget.getBoundingClientRect().height / probe.zoom,
        measuredScrollHeight: probe.wrapperEl.scrollHeight,
      });
      if (overflows) {
        probe.hi = probe.mid - 1;
      } else {
        probe.best = probe.mid;
        probe.lo = probe.mid + 1;
      }
    }
  }
  for (const probe of live) probe.clampTarget.style.webkitLineClamp = probe.previousClamp;
  return probes.map((probe) => probe?.best ?? null);
}

export function adjustTaskCardTitleEditorHeight(
  textarea: HTMLTextAreaElement | null,
  wrapper: HTMLDivElement | null
): void {
  if (!textarea || !wrapper) return;
  textarea.style.height = '0px';
  const lineHeight = parseFloat(getComputedStyle(textarea).lineHeight) || 16;
  const maxHeight = Math.max(lineHeight, wrapper.clientHeight);
  textarea.style.height = `${Math.min(textarea.scrollHeight, maxHeight)}px`;
}

export function shouldPreventLinkNavigation(isDragging: boolean, hasMoved: boolean): boolean {
  return isDragging || hasMoved;
}

export function hasLinkDragMoved(
  mouseDownPos: { x: number; y: number } | null,
  clientX: number,
  clientY: number
): boolean {
  if (!mouseDownPos) return false;
  const deltaX = Math.abs(clientX - mouseDownPos.x);
  const deltaY = Math.abs(clientY - mouseDownPos.y);
  return deltaX > 5 || deltaY > 5;
}

export function mergeSwimlaneCardFields(
  swimlaneCardFields: SwimlaneCardFieldsVisibility | undefined
): SwimlaneCardFieldsVisibility {
  return {
    showParent: true,
    showKey: true,
    showPriority: true,
    showType: true,
    showEstimates: true,
    showStatus: true,
    ...swimlaneCardFields,
  };
}

export function resolveTaskCardSwimlaneMetaVisibility(input: {
  displayDuration: number;
  mergedFields: SwimlaneCardFieldsVisibility;
  task: Task;
}) {
  const hideTrackerMeta = isPlannerNonTrackerCard(input.task);
  const hideCompactMeta = isSwimlaneSingleTimeslotWidth(input.displayDuration);
  const showKey = hideTrackerMeta ? false : input.mergedFields.showKey;
  const showType = hideTrackerMeta || hideCompactMeta ? false : input.mergedFields.showType;
  const showPriorityIcon = Boolean(
    !hideCompactMeta && input.mergedFields.showPriority && input.task.priority
  );
  const showTypeIcon = Boolean(showType && input.task.type);
  const showMetaIcons = showPriorityIcon || showTypeIcon;

  return {
    showKey,
    showMetaIcons,
    showPriorityIcon,
    showTypeIcon,
  };
}

export function resolveTaskCardSwimlaneContentWrapperClass(input: {
  centerTitle: boolean;
  isCommentCard: boolean;
}): string {
  if (input.isCommentCard) {
    return 'relative h-full min-h-0 flex-1 overflow-hidden';
  }
  if (input.centerTitle) {
    return 'relative flex min-h-0 flex-1 flex-col justify-center overflow-hidden';
  }
  return 'relative flex min-h-0 flex-1 flex-col justify-start overflow-hidden';
}

/** Title grows at four real timeslots; hover-expand must not change the font. */
export function resolveSwimlaneDisplayModes(durationParts: number): {
  lineHeightClass: string;
  textSize: string;
} {
  return {
    lineHeightClass: 'leading-tight',
    textSize: durationParts < 4 ? 'text-[10px]' : 'text-xs',
  };
}

export function buildTaskCardKeyLinkProps(input: {
  displayId: string;
  isDragging: boolean;
  onKeyLinkClick: (e: React.MouseEvent) => void;
  onLinkMouseDown: (e: React.MouseEvent) => void;
  onLinkMouseMove: (e: React.MouseEvent) => void;
  onLinkPointerDown: (e: React.PointerEvent) => void;
  t: Translate;
  trackerUrl: string;
}) {
  return {
    href: input.trackerUrl,
    rel: 'noopener noreferrer' as const,
    target: '_blank' as const,
    title: input.t('task.card.openInTracker', { id: input.displayId }),
    style: { pointerEvents: input.isDragging ? ('none' as const) : ('auto' as const) },
    onClick: input.onKeyLinkClick,
    onMouseDown: input.onLinkMouseDown,
    onMouseMove: input.onLinkMouseMove,
    onPointerDown: input.onLinkPointerDown,
  };
}

export function resolveTaskCardTitlePlaceholderClass(isCommentDraft: boolean): string {
  return isCommentDraft ? getStickyNotePlaceholderTextClass() : 'font-bold opacity-50';
}

export function isQuickAddChooserDraft(
  task: Pick<Task, 'isLocalTask' | 'localDraftKind'>
): boolean {
  return task.isLocalTask === true && task.localDraftKind === undefined;
}

export function resolveQuickAddGhostPlaceholderKey(
  kind: Task['localDraftKind']
): string {
  if (kind === 'comment') {
    return 'sprintPlanner.swimlane.quickAddMenu.commentGhostPlaceholder';
  }
  if (kind === 'existing') {
    return 'sprintPlanner.swimlane.quickAddMenu.existingGhostPlaceholder';
  }
  if (kind === 'image') {
    return 'sprintPlanner.swimlane.quickAddMenu.imageEmptySlot';
  }
  return 'sprintPlanner.swimlane.quickAddMenu.titlePlaceholder';
}

export function resolveTaskCardTitleText(task: Task, t: Translate): React.ReactNode {
  if (task.isLocalTask && !task.name?.trim()) {
    const isCommentDraft = task.localDraftKind === 'comment';
    return (
      <span className={resolveTaskCardTitlePlaceholderClass(isCommentDraft)}>
        {t(resolveQuickAddGhostPlaceholderKey(task.localDraftKind))}
      </span>
    );
  }
  return task.name || t('task.card.untitled');
}

export function isSidebarTaskCardVariant(variant: TaskCardVariant): boolean {
  return variant === 'sidebar';
}
