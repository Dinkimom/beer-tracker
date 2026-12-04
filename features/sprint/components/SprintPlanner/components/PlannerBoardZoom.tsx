'use client';

import { reaction } from 'mobx';
import { observer } from 'mobx-react-lite';
import { useEffect, useLayoutEffect, useRef } from 'react';

import { Icon } from '@/components/Icon';
import { ZIndex } from '@/constants';
import { useI18n } from '@/contexts/LanguageContext';
import { FLOATING_MENU_SHELL, FLOATING_TOOLBAR_GLASS, FLOATING_TOOLBAR_ITEM_IDLE } from '@/features/context-menu/contextMenuClasses';
import { STORAGE_KEYS } from '@/hooks/localStorage/storageKeys';
import { getFromStorage, saveToStorage } from '@/hooks/localStorage/storagePrimitives';
import { HEIGHT_VAR_FROZEN_ATTR } from '@/hooks/useHeightCssVar';
import { useRootStore } from '@/lib/layers';
import { resolvePlannerZoomShortcut, wheelZoomFactor } from '@/lib/layers/application/mobx/stores/plannerZoomView';
import { PLANNER_ZOOM_CHANGE_EVENT, PLANNER_ZOOM_GESTURE_EVENT, zoomAroundCursor } from '@/lib/planner/plannerZoomAnchor';

import { SWIMLANE_PLACEMENT_TOOLBAR_INSET_PX } from '../utils/swimlanePlacementToolbar';

import { formatModKeyShortcutHint, isPlannerHistoryShortcutBlockedTarget } from './plannerHistoryKeyboard';
import { formatPlannerShortcutAria, PlannerShortcutTooltip } from './PlannerShortcutTooltip';

/**
 * Ставит масштаб доски и, если задано, прокрутку после него, затем сообщает шапке, колонке и стрелкам.
 * Тот же масштаб второй раз не применяется: рендер плашки после шага колеса не пересчитывает доску заново.
 */
function applyZoom(frame: HTMLElement, zoom: number, scroll?: { left: number; top: number }): void {
  const scroller = frame.querySelector('.planner-board-scroll');
  if (frame.style.getPropertyValue('--planner-zoom') === String(zoom) && !scroll) return;
  frame.style.setProperty('--planner-zoom', String(zoom));
  if (!(scroller instanceof HTMLElement)) return;
  if (scroll) {
    scroller.scrollLeft = scroll.left;
    scroller.scrollTop = scroll.top;
  }
  scroller.dispatchEvent(new Event(PLANNER_ZOOM_CHANGE_EVENT));
}

/**
 * Жест масштаба. Пока крутят колесо, доску и шапку дней только растягивают трансформацией вокруг курсора —
 * это работа видеокарты, без пересчёта раскладки. Настоящий масштаб (`zoom`, пересчёт всей доски, прокрутка,
 * событие для шапки и стрелок) ставится один раз, после паузы в жесте. Растяжение повторяет будущую раскладку
 * точно, включая упор прокрутки в край, поэтому в конце жеста доска не прыгает.
 */
interface ZoomGesture {
  /** Всё про скролл и курсор на начало жеста, кроме прокрутки — её читаем на каждом шаге. */
  anchor: Omit<Parameters<typeof zoomAroundCursor>[0], 'scroll' | 'to'>;
  /** Содержимое скролла: масштабировано само, его единицы — px доски при `from`. */
  content: HTMLElement;
  /**
   * Шапка дней (вне скролла, масштабирована сама): строка растёт в высоту, ячейка «Команда» — в ширину,
   * полоса дней — в ширину вокруг курсора (`cursorX` — в её единицах).
   */
  days: {
    cell: HTMLElement | null;
    /** Ширина ячейки «Команда» в единицах шапки: по ней обрезается полоса дней. */
    cellWidth: number;
    /** Окно полосы дней: обрезает её у ячейки «Команда». */
    clip: HTMLElement | null;
    cursorX: number;
    row: HTMLElement;
    strip: HTMLElement;
  } | null;
  scroller: HTMLElement;
  /**
   * Невидимая распорка размером с доску до жеста: уменьшенное содержимое не сжимает диапазон прокрутки,
   * и браузер не обрезает её на полпути.
   */
  spacer: HTMLElement;
  /**
   * Кто читает переменные жеста (липкие элементы, заливка колонки, слот шапки дней): переменные пишем на них,
   * а не на рамку — смена переменной на рамке пересчитывает стили всей доски (в Safari — сотни мс на шаг).
   */
  varTargets: HTMLElement[];
}

/**
 * Распорка живёт в скролле постоянно (вне жеста — нулевого размера): вставка узла в скролл в Safari
 * перекладывает всю доску (~0,3 с на старте жеста), а смена размера уже вставленного — нет.
 */
const gestureSpacers = new WeakMap<HTMLElement, HTMLElement>();

function gestureSpacer(scroller: HTMLElement): HTMLElement {
  const existing = gestureSpacers.get(scroller);
  if (existing?.parentElement === scroller) return existing;
  const spacer = document.createElement('div');
  Object.assign(spacer.style, {
    height: '0',
    left: '0',
    pointerEvents: 'none',
    position: 'absolute',
    top: '0',
    visibility: 'hidden',
    width: '0',
  });
  scroller.append(spacer);
  gestureSpacers.set(scroller, spacer);
  return spacer;
}

/** Сдвиг липких элементов на время жеста (`.planner-gesture-stuck-*` в globals.css); вне жеста переменных нет. */
const GESTURE_STUCK_X_VAR = '--planner-gesture-stuck-x';
const GESTURE_STUCK_Y_VAR = '--planner-gesture-stuck-y';
const GESTURE_GLASS_SY_VAR = '--planner-gesture-glass-sy';
/** Масштаб шапки дней на время жеста: по нему растёт панель над доской (`SprintPlannerView`). */
const GESTURE_HEADER_ZOOM_VAR = '--planner-gesture-header-zoom';
const GESTURE_VARS = [GESTURE_STUCK_X_VAR, GESTURE_STUCK_Y_VAR, GESTURE_GLASS_SY_VAR, GESTURE_HEADER_ZOOM_VAR];
/** Элементы, которые читают переменные жеста (globals.css, `SprintPlannerView`). */
const GESTURE_VAR_TARGETS =
  '.planner-gesture-stuck-x, .planner-gesture-stuck-y, .planner-gesture-stuck-xy, .planner-lane-glass-fill, [data-planner-gesture-header]';

function setGestureVar(gesture: ZoomGesture, name: string, value: string): void {
  for (const element of gesture.varTargets) element.style.setProperty(name, value);
}

/** Пауза после последнего шага колеса, после которой масштаб ставится в раскладку. */
const ZOOM_COMMIT_DELAY_MS = 150;

function startGesture(frame: HTMLElement, scroller: HTMLElement, from: number, cursor: { x: number; y: number }): ZoomGesture | null {
  const content = scroller.firstElementChild;
  if (!(content instanceof HTMLElement)) return null;
  // Шапка дней ставит свои метрики, пока они настоящие, и дальше ведёт полосу дней сама.
  scroller.dispatchEvent(new CustomEvent(PLANNER_ZOOM_GESTURE_EVENT, { detail: true }));
  // Сначала все чтения: ни одна запись ещё не сбросила раскладку.
  const rect = scroller.getBoundingClientRect();
  const row = frame.querySelector<HTMLElement>('[data-planner-days-header]');
  const strip = row?.querySelector<HTMLElement>('[data-planner-days-strip]');
  const stripLeft = strip?.getBoundingClientRect().left ?? 0;
  const cell = row?.querySelector<HTMLElement>('[data-onboarding="lane"]') ?? null;
  const cellWidth = (cell?.getBoundingClientRect().width ?? 0) / from;
  const size = { height: scroller.scrollHeight, width: scroller.scrollWidth };
  const topInset = Number.parseFloat(getComputedStyle(frame).getPropertyValue('--planner-controls-h')) || 0;
  const gesture: ZoomGesture = {
    anchor: {
      content: size,
      cursor: { x: cursor.x - rect.left, y: cursor.y - rect.top },
      from,
      scaledTopInset: row?.getBoundingClientRect().height ?? 0,
      topInset,
      viewport: { height: scroller.clientHeight, width: scroller.clientWidth },
    },
    content,
    days:
      row && strip
        ? { cell, cellWidth, clip: strip.parentElement?.parentElement ?? null, cursorX: (cursor.x - stripLeft) / from, row, strip }
        : null,
    scroller,
    spacer: gestureSpacer(scroller),
    varTargets: [...frame.querySelectorAll<HTMLElement>(GESTURE_VAR_TARGETS)],
  };
  // Панель над доской растёт и сжимается вместе с шапкой дней по-настоящему (это дёшево — не доска),
  // а отступ доски под ней ставим сами в конце жеста: наблюдатель высоты пока молчит.
  frame.setAttribute(HEIGHT_VAR_FROZEN_ATTR, '');
  gesture.spacer.style.width = `${size.width}px`;
  gesture.spacer.style.height = `${size.height}px`;
  return gesture;
}

function setTransform(element: HTMLElement, origin: string, transform: string): void {
  element.style.transformOrigin = origin;
  element.style.transform = transform;
}

function gestureStep(gesture: ZoomGesture, to: number) {
  return zoomAroundCursor({
    ...gesture.anchor,
    scroll: { left: gesture.scroller.scrollLeft, top: gesture.scroller.scrollTop },
    to,
  });
}

/**
 * Растягивает содержимое скролла, полосу дней и липкие элементы так, как они встанут после масштаба `to`.
 * Трансформация задаётся в единицах содержимого (px доски при `from`).
 */
function previewGesture(gesture: ZoomGesture, to: number): void {
  const { anchor, content, days, scroller } = gesture;
  const { shift, stuck } = gestureStep(gesture, to);
  const { from } = anchor;
  const ratio = to / from;
  const originX = (scroller.scrollLeft + anchor.cursor.x) / from;
  const originY = (scroller.scrollTop + anchor.cursor.y) / from;
  setTransform(content, `${originX}px ${originY}px`, `translate(${shift.x / from}px, ${shift.y / from}px) scale(${ratio})`);
  if (days) {
    setTransform(days.row, '0 0', `scaleY(${ratio})`);
    if (days.cell) setTransform(days.cell, '0 0', `scaleX(${ratio})`);
    setTransform(days.strip, `${days.cursorX}px 0`, `translateX(${shift.x / from}px) scaleX(${ratio})`);
    // Окно полосы начинается там, где кончалась ячейка до жеста: открываем его и режем по ячейке после.
    if (days.clip) {
      days.clip.style.overflow = 'visible';
      days.clip.style.clipPath = `inset(0 -100000px 0 ${days.cellWidth * (ratio - 1)}px)`;
    }
  }
  setGestureVar(gesture, GESTURE_HEADER_ZOOM_VAR, String(to));
  setGestureVar(gesture, GESTURE_STUCK_X_VAR, `${stuck.x / from}px`);
  setGestureVar(gesture, GESTURE_STUCK_Y_VAR, `${stuck.y / from}px`);
  // Заливка колонки участников — на всю видимую высоту под панелью: растяжение её укоротило бы или удлинило.
  const { scaledTopInset, topInset, viewport } = anchor;
  const paneBefore = viewport.height - topInset;
  const paneAfter = viewport.height - topInset - scaledTopInset * (ratio - 1);
  if (paneBefore > 0) setGestureVar(gesture, GESTURE_GLASS_SY_VAR, String(paneAfter / (paneBefore * ratio)));
}

/** Снимает растяжение и ставит масштаб в раскладку. */
function commitGesture(frame: HTMLElement, gesture: ZoomGesture, to: number): void {
  // Прокрутку читаем до записей: за паузу её могли сдвинуть обычным колесом.
  const { scroll } = gestureStep(gesture, to);
  for (const element of gesture.varTargets) {
    for (const name of GESTURE_VARS) element.style.removeProperty(name);
  }
  for (const element of [gesture.content, gesture.days?.row, gesture.days?.cell, gesture.days?.strip]) {
    if (element) setTransform(element, '', '');
  }
  if (gesture.days?.clip) {
    gesture.days.clip.style.overflow = '';
    gesture.days.clip.style.clipPath = '';
  }
  gesture.spacer.style.width = '0';
  gesture.spacer.style.height = '0';
  frame.removeAttribute(HEIGHT_VAR_FROZEN_ATTR);
  if (to === gesture.anchor.from) {
    gesture.scroller.dispatchEvent(new CustomEvent(PLANNER_ZOOM_GESTURE_EVENT, { detail: false }));
    return;
  }
  // Высоту панели над доской (с выросшей или уменьшенной шапкой дней) обычно пишет ResizeObserver — кадром
  // позже, и доска на кадр съезжала бы. Она известна заранее: ставим в том же кадре, что и масштаб.
  const { scaledTopInset, topInset } = gesture.anchor;
  if (scaledTopInset > 0) {
    frame.style.setProperty('--planner-controls-h', `${topInset + scaledTopInset * (to / gesture.anchor.from - 1)}px`);
  }
  applyZoom(frame, to, scroll);
  // После масштаба: шапка дней пересчитывает метрики один раз, уже по новой раскладке.
  gesture.scroller.dispatchEvent(new CustomEvent(PLANNER_ZOOM_GESTURE_EVENT, { detail: false }));
}

/** Пауза после последнего шага масштаба, после которой он пишется в localStorage. */
const SAVE_ZOOM_DELAY_MS = 300;

/** Щипок тачпада в Safari: свои события WebKit вместо колеса с Ctrl. */
const PINCH_EVENTS = ['gesturestart', 'gesturechange', 'gestureend'] as const;

/** Строка колеса в пикселях: Firefox с мышью отдаёт `deltaY` строками. */
const WHEEL_LINE_PX = 16;

const ZOOM_BUTTON_CLASS = `cursor-pointer rounded-lg transition-all duration-200 active:scale-[0.98] disabled:pointer-events-none ${FLOATING_TOOLBAR_ITEM_IDLE}`;

/** Центр видимой части доски (под панелью сверху): вокруг него масштабируют кнопки. */
function boardViewportCenter(frame: HTMLElement, scroller: HTMLElement): { x: number; y: number } {
  const rect = scroller.getBoundingClientRect();
  const topInset = Number.parseFloat(getComputedStyle(frame).getPropertyValue('--planner-controls-h')) || 0;
  return { x: rect.left + rect.width / 2, y: rect.top + topInset + (rect.height - topInset) / 2 };
}

interface PlannerBoardZoomProps {
  /** Рамка доски: на ней живёт `--planner-zoom`, внутри — скролл свимлейна. */
  frame: HTMLElement | null;
  /** Вид доски масштабируется (свимлейн по людям или по фичам), не канбан. */
  zoomable: boolean;
}

/**
 * Плавный масштаб свимлейна: Ctrl/⌘ + колесо (и щипок тачпада) уменьшает или увеличивает доску целиком,
 * точка под курсором остаётся на месте. В углу доски всегда видна плашка «− процент +»: по ней масштаб
 * находят, не зная про колесо (подсказка кнопок его называет); клик по проценту возвращает 100%.
 * Клавиши: ⌘/Ctrl + `=` крупнее, `−` мельче, `0` — 100%.
 */
export const PlannerBoardZoom = observer(function PlannerBoardZoom({ frame, zoomable }: PlannerBoardZoomProps) {
  const { t } = useI18n();
  const { sprintPlannerUi } = useRootStore();
  const zoom = sprintPlannerUi.zoom;
  const effective = zoom.effective;
  // Идёт жест: масштаб в сторе уже новый (плашка показывает его), а в раскладку он попадёт в конце жеста.
  const gestureRef = useRef<ZoomGesture | null>(null);
  // Шаг кнопки «−» или «+»: тот же жест, что у колеса, вокруг центра доски (ставит эффект ниже).
  const zoomToRef = useRef<((target: number) => void) | null>(null);

  // Масштаб переживает перезагрузку: читаем до первой отрисовки доски, пишем после паузы.
  useLayoutEffect(() => {
    zoom.setValue(getFromStorage<number>(STORAGE_KEYS.PLANNER_ZOOM, 1));
  }, [zoom]);

  useEffect(() => {
    let timer = 0;
    const dispose = reaction(
      () => zoom.value,
      (value) => {
        window.clearTimeout(timer);
        timer = window.setTimeout(() => saveToStorage(STORAGE_KEYS.PLANNER_ZOOM, value), SAVE_ZOOM_DELAY_MS);
      }
    );
    return () => {
      dispose();
      window.clearTimeout(timer);
    };
  }, [zoom]);

  useLayoutEffect(() => {
    zoom.setAvailable(zoomable);
  }, [zoom, zoomable]);

  useLayoutEffect(() => {
    if (frame && !gestureRef.current) applyZoom(frame, effective);
  }, [effective, frame]);

  useEffect(() => {
    if (!frame || !zoomable) return undefined;
    // Распорку — заранее: и первый жест не платит за вставку узла в скролл.
    const boardScroller = frame.querySelector('.planner-board-scroll');
    if (boardScroller instanceof HTMLElement) gestureSpacer(boardScroller);
    // Тачпад и мышь шлют несколько событий за кадр: копим множитель масштаба и растягиваем доску раз в кадр.
    let pendingFactor = 1;
    // Идёт щипок Safari (gesturestart … gestureend): масштаб — из его `scale`, колесо в это время не трогаем.
    let pinchScale = 0;
    let cursor = { x: 0, y: 0 };
    let frameRequest = 0;
    let commitTimer = 0;
    const commit = () => {
      const gesture = gestureRef.current;
      gestureRef.current = null;
      if (gesture) commitGesture(frame, gesture, zoom.effective);
    };
    const flush = () => {
      frameRequest = 0;
      const scroller = frame.querySelector('.planner-board-scroll');
      if (!gestureRef.current && scroller instanceof HTMLElement) {
        gestureRef.current = startGesture(frame, scroller, zoom.effective, cursor);
      }
      zoom.zoomBy(pendingFactor);
      pendingFactor = 1;
      if (!gestureRef.current) return;
      previewGesture(gestureRef.current, zoom.effective);
      window.clearTimeout(commitTimer);
      commitTimer = window.setTimeout(commit, ZOOM_COMMIT_DELAY_MS);
    };
    // Обычная прокрутка или нажатие на доску сразу завершают жест: действие идёт уже по новой раскладке.
    const finishNow = () => {
      if (frameRequest) {
        cancelAnimationFrame(frameRequest);
        flush();
      }
      window.clearTimeout(commitTimer);
      commit();
    };
    const onPointerDown = () => {
      if (gestureRef.current || frameRequest) finishNow();
    };
    const step = (factor: number, x: number, y: number) => {
      // Пауза конца жеста — от последнего шага, а не от кадра: на медленной машине кадр дольше паузы.
      window.clearTimeout(commitTimer);
      pendingFactor *= factor;
      cursor = { x, y };
      if (!frameRequest) frameRequest = requestAnimationFrame(flush);
    };
    const onWheel = (event: WheelEvent) => {
      if (pinchScale) {
        event.preventDefault();
        return;
      }
      if (!event.ctrlKey && !event.metaKey) {
        if (gestureRef.current || frameRequest) finishNow();
        return;
      }
      event.preventDefault();
      step(
        wheelZoomFactor(event.deltaMode === WheelEvent.DOM_DELTA_LINE ? event.deltaY * WHEEL_LINE_PX : event.deltaY),
        event.clientX,
        event.clientY
      );
    };
    // Safari: щипок тачпада приходит не колесом с Ctrl, как в Chrome, а событиями gesture* (только WebKit).
    // Без preventDefault Safari сам растягивает всю страницу — доска увеличивается картинкой, а не масштабом.
    const onPinch = (event: Event) => {
      event.preventDefault();
      const pinch = event as Event & Partial<Record<'clientX' | 'clientY' | 'scale', number>>;
      const scale = pinch.scale ?? 1;
      if (event.type === 'gesturestart') {
        pinchScale = 1;
      } else if (event.type === 'gestureend') {
        pinchScale = 0;
      } else if (pinchScale && scale > 0) {
        step(scale / pinchScale, pinch.clientX ?? cursor.x, pinch.clientY ?? cursor.y);
        pinchScale = scale;
      }
    };
    zoomToRef.current = (target) => {
      const scroller = frame.querySelector('.planner-board-scroll');
      if (!(scroller instanceof HTMLElement) || zoom.value <= 0) return;
      const center = boardViewportCenter(frame, scroller);
      step(target / zoom.value, center.x, center.y);
    };
    // ⌘= / ⌘− / ⌘0 на доске вместо масштаба всей страницы браузером; в полях ввода и в редакторе схемы — их клавиши.
    const onKeyDown = (event: KeyboardEvent) => {
      if (sprintPlannerUi.tools.diagramEditorTaskId != null || isPlannerHistoryShortcutBlockedTarget(event.target)) return;
      const shortcut = resolvePlannerZoomShortcut(event);
      if (!shortcut) return;
      event.preventDefault();
      if (shortcut === 'reset') {
        finishNow();
        zoom.reset();
      } else {
        zoomToRef.current?.(zoom.stepTarget(shortcut));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    frame.addEventListener('wheel', onWheel, { passive: false });
    frame.addEventListener('pointerdown', onPointerDown, { capture: true });
    for (const type of PINCH_EVENTS) frame.addEventListener(type, onPinch, { passive: false });
    return () => {
      zoomToRef.current = null;
      window.removeEventListener('keydown', onKeyDown);
      frame.removeEventListener('wheel', onWheel);
      frame.removeEventListener('pointerdown', onPointerDown, { capture: true });
      for (const type of PINCH_EVENTS) frame.removeEventListener(type, onPinch);
      cancelAnimationFrame(frameRequest);
      window.clearTimeout(commitTimer);
      commit();
    };
  }, [frame, sprintPlannerUi, zoom, zoomable]);

  if (!zoom.available) return null;

  const wheelHint = formatModKeyShortcutHint(t('sprintPlanner.swimlane.zoom.wheel'));
  const zoomOutLabel = t('sprintPlanner.swimlane.zoom.zoomOut');
  const zoomInLabel = t('sprintPlanner.swimlane.zoom.zoomIn');
  const resetTitle = t('sprintPlanner.swimlane.zoom.resetTitle');
  const zoomOutHint = `${formatModKeyShortcutHint('−')} · ${wheelHint}`;
  const zoomInHint = `${formatModKeyShortcutHint('=')} · ${wheelHint}`;
  const resetHint = formatModKeyShortcutHint('0');

  return (
    <div
      aria-label={t('sprintPlanner.swimlane.zoom.label')}
      className={`absolute right-4 flex items-center gap-0.5 p-1 !rounded-xl ${FLOATING_MENU_SHELL} ${FLOATING_TOOLBAR_GLASS}`}
      data-testid="planner-zoom"
      role="group"
      style={{ bottom: SWIMLANE_PLACEMENT_TOOLBAR_INSET_PX, zIndex: ZIndex.floatingControls }}
    >
      <PlannerShortcutTooltip label={zoomOutLabel} shortcut={zoomOutHint}>
        <span className="inline-flex">
          <button
            aria-label={formatPlannerShortcutAria(zoomOutLabel, zoomOutHint)}
            className={`${ZOOM_BUTTON_CLASS} p-1.5 disabled:opacity-40`}
            disabled={!zoom.canZoomOut}
            type="button"
            onClick={() => zoomToRef.current?.(zoom.stepTarget('out'))}
          >
            <Icon className="h-4 w-4" name="minus" />
          </button>
        </span>
      </PlannerShortcutTooltip>
      <PlannerShortcutTooltip label={zoom.isZoomed ? resetTitle : t('sprintPlanner.swimlane.zoom.label')} shortcut={zoom.isZoomed ? resetHint : wheelHint}>
        <span className="inline-flex">
          <button
            aria-label={zoom.isZoomed ? formatPlannerShortcutAria(resetTitle, resetHint) : undefined}
            className={`${ZOOM_BUTTON_CLASS} min-w-[3.25rem] px-1 py-1 text-center text-sm font-medium tabular-nums text-gray-700 dark:text-gray-200`}
            disabled={!zoom.isZoomed}
            type="button"
            onClick={zoom.reset}
          >
            {zoom.percent}%
          </button>
        </span>
      </PlannerShortcutTooltip>
      <PlannerShortcutTooltip label={zoomInLabel} shortcut={zoomInHint}>
        <span className="inline-flex">
          <button
            aria-label={formatPlannerShortcutAria(zoomInLabel, zoomInHint)}
            className={`${ZOOM_BUTTON_CLASS} p-1.5 disabled:opacity-40`}
            disabled={!zoom.canZoomIn}
            type="button"
            onClick={() => zoomToRef.current?.(zoom.stepTarget('in'))}
          >
            <Icon className="h-4 w-4" name="plus" />
          </button>
        </span>
      </PlannerShortcutTooltip>
    </div>
  );
});
