'use client';

import type { PlannerHatchTone } from '@/features/sprint/components/SprintPlanner/layout/plannerHatchTones';
import type { DevelopersManagement } from '@/features/sprint/hooks/useDevelopersManagement';
import type { DayErrorDetail } from '@/features/sprint/utils/occupancyValidation';
import type { Developer } from '@/types';

import { useLayoutEffect, useRef, useState, type RefObject } from 'react';
import { createPortal } from 'react-dom';

import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { WORKING_DAYS } from '@/constants';
import { useI18n } from '@/contexts/LanguageContext';
import { FLOATING_TOOLBAR_ITEM_IDLE } from '@/features/context-menu/contextMenuClasses';
import { sprintPlannerSwimlaneTimelineWidthCss } from '@/features/sprint/components/SprintPlanner/layout/sprintPlannerSwimlaneLayoutWidths';
import { SprintPlannerTimelineFill } from '@/features/sprint/components/SprintPlanner/layout/SprintPlannerTimelineFill';
import { usePlannerChromeSlot } from '@/features/sprint/components/SprintPlanner/plannerChromeSlot';
import { useFeatureLaneColumnUi } from '@/features/task/components/TaskCard/FeatureLaneCardUiContext';
import { PLANNER_ZOOM_CHANGE_EVENT, PLANNER_ZOOM_GESTURE_EVENT, readPlannerZoom } from '@/lib/planner/plannerZoomAnchor';

import { DaysRow } from './DaysHeader/components/DaysRow';
import { FeatureRowsSettingsPopup } from './DaysHeader/components/FeatureRowsSettingsPopup';
import { ParticipantsSettingsPopup } from './DaysHeader/components/ParticipantsSettingsPopup';

/** Высота шапки дат / левой колонки свимлейна — как в занятости (40 + 1px бордер). */
export const DAYS_HEADER_ROW_HEIGHT_PX = 41;

/** Пауза после последнего шага масштаба, после которой шапку снова ведёт scroll-timeline. */
const DAYS_HEADER_ZOOM_SETTLE_MS = 200;

function canLinkDaysScrollTimeline(): boolean {
  return typeof CSS !== 'undefined'
    && typeof CSS.supports === 'function'
    && CSS.supports('animation-timeline', 'scroll()');
}

interface DaysHeaderProps {
  /** Тон колонки после спринта: штриховка или кладбище, если план вылез за сетку. */
  afterSprintTone?: PlannerHatchTone;
  boardId?: number | null;
  developers?: Developer[];
  developersManagement?: DevelopersManagement;
  /** По каждому дню — список проблемных задач и причин для тултипа иконки ошибки */
  errorDayDetails?: Map<number, DayErrorDetail[]>;
  /** Индексы дней (0..9), в которых есть ошибки планирования — в шапке показывается иконка ошибки */
  errorDayIndices?: Set<number>;
  /** Индексы дней (0..9), которые являются нерабочими/праздничными */
  holidayDayIndices?: Set<number>;
  participantsColumnWidth: number;
  scrollContainerRef?: RefObject<HTMLDivElement | null>;
  sprintStartDate: Date;
  /** Рабочих дней в таймлайне (длина спринта) */
  sprintTimelineWorkingDays?: number;
  viewMode: 'compact' | 'full';
  removeParticipantFromTeam?: (
    developerId: string,
    knownDisplayName?: string | null
  ) => Promise<boolean>;
}

export function DaysHeader({
  boardId = null,
  afterSprintTone = 'neutral',
  sprintStartDate,
  sprintTimelineWorkingDays = WORKING_DAYS,
  viewMode,
  developers = [],
  developersManagement,
  errorDayDetails,
  errorDayIndices,
  holidayDayIndices,
  participantsColumnWidth,
  removeParticipantFromTeam,
  scrollContainerRef,
}: DaysHeaderProps) {
  const { t } = useI18n();
  const featureColumn = useFeatureLaneColumnUi();

  const chromeSlot = usePlannerChromeSlot();
  const daysTrackRef = useRef<HTMLDivElement>(null);
  const [isPopupOpen, setIsPopupOpen] = useState(false);
  const [popupPosition, setPopupPosition] = useState({ top: 0, left: 0 });
  const settingsButtonRef = useRef<HTMLButtonElement>(null);

  const handleSettingsClick = () => {
    if (settingsButtonRef.current) {
      const rect = settingsButtonRef.current.getBoundingClientRect();
      setPopupPosition({
        top: rect.bottom + 8,
        left: rect.left,
      });
      setIsPopupOpen(true);
    }
  };

  const containerWidth = sprintPlannerSwimlaneTimelineWidthCss(
    viewMode,
    participantsColumnWidth,
    sprintTimelineWorkingDays
  );

  const showAfterSprintRail = viewMode === 'full';

  useLayoutEffect(() => {
    if (!chromeSlot) return undefined;
    let cancelled = false;
    let cleanup = () => {};
    let attempts = 0;

    const bind = () => {
      if (cancelled) return;
      const scroller = scrollContainerRef?.current;
      const track = daysTrackRef.current;
      if (!scroller || !track) {
        attempts += 1;
        if (attempts < 60) requestAnimationFrame(bind);
        return;
      }
      // Диапазон задаём до класса анимации и держим равным max scrollLeft.
      // Слушатель scroll обновляет шапку на кадр позже колонок.
      const linked = canLinkDaysScrollTimeline();
      // Шапку за прокруткой ведёт scroll-timeline (композитор) или, без его поддержки, слушатель scroll.
      let following = false;
      // Пока крутят колесо масштаба, сдвиг ставит JS (см. onZoomChange).
      let zooming = false;
      // Идёт жест масштаба: содержимое скролла растянуто, его размеры не настоящие (см. onZoomGesture).
      let gesture = false;
      const scrollerStyle = getComputedStyle(scroller);
      const bordersX = parseFloat(scrollerStyle.borderLeftWidth) + parseFloat(scrollerStyle.borderRightWidth);
      // Полоса прокрутки, занимающая место (Windows, Linux): Chromium считает диапазон scroll-timeline
      // без её вычета, и шапка отстаёт от колонок на её ширину. Тогда шапку ведёт слушатель scroll.
      const canFollow = () =>
        linked && !zooming && scroller.offsetWidth - scroller.clientWidth - bordersX < 0.5;
      const setFollowing = (on: boolean) => {
        following = on;
        track.classList.toggle('planner-days-scroll-track', on);
        if (on) track.style.transform = '';
      };
      // Шапка масштабирована вместе с доской (`--planner-zoom`): размеры скролла (px экрана) переводим
      // в её единицы. Масштаб читаем из той же переменной и в тот же момент, что и размеры, — без рассинхрона.
      const applyMetrics = () => {
        const zoom = readPlannerZoom(scroller);
        if (gesture) {
          track.style.transform = `translate3d(${-scroller.scrollLeft / zoom}px, 0, 0)`;
          return;
        }
        const span = Math.max(0, scroller.scrollWidth - scroller.clientWidth) / zoom;
        track.style.width = `${Math.max(scroller.scrollWidth / zoom - participantsColumnWidth, 0)}px`;
        track.style.setProperty('--planner-days-scroll-span', `${span}px`);
        const follow = canFollow();
        if (follow !== following) setFollowing(follow);
        if (!following) {
          track.style.transform = `translate3d(${-scroller.scrollLeft / zoom}px, 0, 0)`;
        }
      };
      // Во время масштаба прокрутка, её максимум и размах меняются разом, и композитор рисует кадр со старым
      // размахом — шапка дёргается. Пока крутят колесо, сдвиг ставим из JS в том же обработчике, потом обратно.
      let zoomSettleTimer = 0;
      const onZoomChange = () => {
        if (linked) {
          zooming = true;
          window.clearTimeout(zoomSettleTimer);
          zoomSettleTimer = window.setTimeout(() => {
            zooming = false;
            applyMetrics();
          }, DAYS_HEADER_ZOOM_SETTLE_MS);
        }
        applyMetrics();
      };
      // Начало жеста: метрики ещё настоящие — ставим их и переходим на сдвиг из JS; конец — как смена масштаба.
      const onZoomGesture = (event: Event) => {
        const active = event instanceof CustomEvent && event.detail === true;
        if (active) {
          zooming = true;
          window.clearTimeout(zoomSettleTimer);
          applyMetrics();
        }
        gesture = active;
        if (!active) onZoomChange();
      };
      applyMetrics();
      scroller.addEventListener('scroll', applyMetrics, { passive: true });
      scroller.addEventListener(PLANNER_ZOOM_CHANGE_EVENT, onZoomChange);
      scroller.addEventListener(PLANNER_ZOOM_GESTURE_EVENT, onZoomGesture);
      const observer = new ResizeObserver(applyMetrics);
      observer.observe(scroller);
      const content = scroller.firstElementChild;
      if (content) observer.observe(content);
      cleanup = () => {
        window.clearTimeout(zoomSettleTimer);
        scroller.removeEventListener('scroll', applyMetrics);
        scroller.removeEventListener(PLANNER_ZOOM_CHANGE_EVENT, onZoomChange);
        scroller.removeEventListener(PLANNER_ZOOM_GESTURE_EVENT, onZoomGesture);
        observer.disconnect();
      };
    };

    bind();
    return () => {
      cancelled = true;
      cleanup();
    };
  }, [chromeSlot, participantsColumnWidth, scrollContainerRef]);

  const daysRow = (
        <div
          className="flex overflow-hidden border-b border-gray-200 dark:border-gray-700"
          data-planner-days-header
          style={{ height: DAYS_HEADER_ROW_HEIGHT_PX, minHeight: DAYS_HEADER_ROW_HEIGHT_PX, zoom: 'var(--planner-zoom, 1)' }}
        >
            <div
              className="relative flex shrink-0 items-center justify-between gap-3 overflow-hidden border-r border-gray-200 py-2 pl-4 pr-2 dark:border-r-gray-600"
              data-onboarding="lane"
              style={{
                width: participantsColumnWidth,
                minWidth: participantsColumnWidth,
                height: DAYS_HEADER_ROW_HEIGHT_PX,
                minHeight: DAYS_HEADER_ROW_HEIGHT_PX,
              }}
            >
              <div className="flex-1 min-w-0 flex items-center justify-between gap-2">
                <span className="text-sm font-semibold text-gray-900 dark:text-gray-100 truncate">
                  {featureColumn.isFeatureLane
                    ? t('sprintPlanner.featureLanes.columnTitle')
                    : t('sprintPlanner.swimlane.columnTitle')}
                </span>
                <div className="flex shrink-0 items-center gap-1">
                  {developersManagement && (featureColumn.isFeatureLane || developers.length > 0) && (
                    <Button
                      ref={settingsButtonRef}
                      aria-label={
                        featureColumn.isFeatureLane
                          ? t('sprintPlanner.featureLanes.editRowsTitle')
                          : t('sprintPlanner.swimlane.editParticipantsTitle')
                      }
                      className={`!h-6 !w-6 !min-h-0 !min-w-0 shrink-0 !justify-center !rounded-md !p-0 ${FLOATING_TOOLBAR_ITEM_IDLE}`}
                      title={
                        featureColumn.isFeatureLane
                          ? t('sprintPlanner.featureLanes.editRowsTitle')
                          : t('sprintPlanner.swimlane.editParticipantsTitle')
                      }
                      type="button"
                      variant="ghost"
                      onClick={handleSettingsClick}
                    >
                      <Icon className="h-4 w-4 text-gray-600 dark:text-gray-400" name="edit" />
                    </Button>
                  )}
                </div>
              </div>
            </div>
            <div className="relative min-w-0 flex-1 overflow-hidden">
              <div ref={daysTrackRef} className="flex h-full will-change-transform">
                {/* Полоса дней: её растягивает жест масштаба (PlannerBoardZoom), сам трек двигает прокрутка. */}
                <div className="flex h-full min-w-0 flex-1" data-planner-days-strip>
                  <DaysRow
                    containerWidth={containerWidth}
                    errorDayDetails={errorDayDetails}
                    errorDayIndices={errorDayIndices}
                    holidayDayIndices={holidayDayIndices}
                    sprintStartDate={sprintStartDate}
                    workingDaysCount={sprintTimelineWorkingDays}
                  />
                  {showAfterSprintRail && afterSprintTone === 'shards' ? (
                    <div
                      className="flex min-w-0 flex-1 items-center justify-center overflow-hidden border-l border-gray-200 px-2 dark:border-gray-600"
                      style={{
                        height: DAYS_HEADER_ROW_HEIGHT_PX,
                        minHeight: DAYS_HEADER_ROW_HEIGHT_PX,
                      }}
                    >
                      <span
                        className="truncate text-base font-normal leading-none text-gray-400 dark:text-gray-500"
                        style={{
                          fontFamily: 'var(--font-ruslan), "Times New Roman", serif',
                          transform: 'translateY(0.16em)',
                        }}
                      >
                        {t('sprintPlanner.swimlane.overtimeGraveyard')}
                      </span>
                    </div>
                  ) : null}
                  {showAfterSprintRail && afterSprintTone !== 'shards' ? (
                    <SprintPlannerTimelineFill
                      className="min-w-0 flex-1 !bg-transparent"
                      style={{
                        height: DAYS_HEADER_ROW_HEIGHT_PX,
                        minHeight: DAYS_HEADER_ROW_HEIGHT_PX,
                      }}
                      tone={afterSprintTone}
                    />
                  ) : null}
                </div>
              </div>
            </div>
        </div>
  );

  return (
    <>
      {chromeSlot ? createPortal(daysRow, chromeSlot) : null}

    {featureColumn.isFeatureLane && developersManagement && (
      <FeatureRowsSettingsPopup
        developersManagement={developersManagement}
        isOpen={isPopupOpen}
        position={popupPosition}
        onAddRow={(name) => featureColumn.onAddFeatureRow?.(name)}
        onClose={() => setIsPopupOpen(false)}
        onRemoveDraft={(rowId) => featureColumn.removeFeatureRow?.(rowId)}
      />
    )}
    {!featureColumn.isFeatureLane && developersManagement && developers.length > 0 && (
      <ParticipantsSettingsPopup
        boardId={boardId}
        developers={developers}
        developersManagement={developersManagement}
        isOpen={isPopupOpen}
        position={popupPosition}
        onClose={() => setIsPopupOpen(false)}
        onRemoveParticipant={removeParticipantFromTeam}
      />
    )}
    </>
  );
}
