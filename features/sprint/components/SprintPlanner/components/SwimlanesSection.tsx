'use client';

/**
 * Компонент секции со свимлейнами
 * Отвечает за отображение DaysHeader, Swimlanes и TaskArrows
 */

import type { SwimlanesSectionProps } from './SwimlanesSection.types';

import { observer } from 'mobx-react-lite';
import { useCallback, useEffect, useMemo, useState } from 'react';

import { WORKING_DAYS, getPartsPerDay } from '@/constants';
import { useI18n } from '@/contexts/LanguageContext';
import {
  sprintPlannerContentRowWidthCss,
  sprintPlannerDaysHeaderContentWidthCss,
  sprintPlannerOverflowTimelineWidthCss,
} from '@/features/sprint/components/SprintPlanner/layout/sprintPlannerSwimlaneLayoutWidths';
import { SprintPlannerTimelineFill } from '@/features/sprint/components/SprintPlanner/layout/SprintPlannerTimelineFill';
import { timelineOverflowCellCount } from '@/features/sprint/components/SprintPlanner/layout/timelineOverflowCellCount';
import {
  countPlacementToolbarExtras,
  resolvePlacementToolbarScrollPadPx,
} from '@/features/sprint/components/SprintPlanner/utils/swimlanePlacementToolbar';
import {
  buildDeveloperAvailabilityMap,
  computeHoverConnectedTaskIds,
} from '@/features/sprint/components/SprintPlanner/utils/swimlanesSectionHelpers';
import { mergeSwimlanePositionsWithVisibleComments } from '@/features/sprint/components/SprintPlanner/utils/swimlanesSectionSwimlanePropsHelpers';
import { useHolidayDays } from '@/features/sprint/hooks/useHolidayDays';
import { useSprintBoard } from '@/features/sprint/model/SprintBoardContext';
import { buildAssigneeUnavailableDays, getOccupancyErrorDays, getOccupancyErrorDetailsByDay, getOccupancyErrorReasons, getOccupancyErrorTaskIds } from '@/features/sprint/utils/occupancyValidation';
import { useCardShadowFactFocusTaskId } from '@/features/swimlane/components/in-progress-fact/useCardShadowFactFocusTaskId';
import { useSwimlaneTaskHoverIntent } from '@/features/swimlane/hooks/useSwimlaneTaskHoverIntent';
import {
  buildSwimlaneInProgressFactSegmentsForAssignee,
  type SwimlaneInProgressFactSegment,
} from '@/features/swimlane/utils/mergeInProgressDurationsForAssignee';
import { resolvePlanAnchorFocusTaskId } from '@/features/swimlane/utils/planAnchorShift';
import { isSwimlaneLinkingSessionActive } from '@/features/swimlane/utils/swimlaneLinkingHelpers';
import { useRootStore } from '@/lib/layers';
import { isPlannerAnnotation } from '@/lib/planner/plannerCardKind';
import {
  insertOnboardingAssigneeRow,
  pickOnboardingSampleDayIndex,
  withOnboardingSample,
} from '@/lib/plannerOnboarding/onboardingDemoLane';
import {
  createTeamSwimlaneDeveloper,
  isTeamSwimlaneRowHidden,
} from '@/lib/swimlane/teamSwimlaneAssignee';
import { getDayStatus } from '@/utils/dateUtils';

import { DaysHeader } from '../../DaysHeader';
import { useSwimlaneLinkingHandlers } from '../hooks/useSwimlaneLinkingHandlers';
import { usePlannerOnboardingChrome } from '../onboarding/plannerOnboardingChrome';

import { ParticipantsColumnResizeHandle } from './ParticipantsColumnResizeHandle';
import { PlannerParticipantsColumnGlass } from './PlannerParticipantsColumnGlass';
import { SwimlanesSectionLanes } from './SwimlanesSectionLanes';

function swimlaneHoverValueWhileIdle<T>(suspended: boolean, value: T): T | null {
  return suspended ? null : value;
}

export const SwimlanesSection = observer(function SwimlanesSection(props: SwimlanesSectionProps) {
  const {
    allTasksForDrag,
    boardId,
    comments,
    developersManagement,
    hideTeamLane = false,
    occupancyValidationPositions,
    dragAndDrop,
    removeParticipantFromTeam,
    scrollContainerRef,
    taskDurationsByTaskId,
    taskPositions,
    tasksMap,
    viewMode,
  } = props;
  const { boardAvailabilityEvents, sprintStartDate, sprintTimelineWorkingDays = WORKING_DAYS } = props.timeline;
  const { items: filteredTaskLinks, onAdd: onAddLink } = props.links;
  const { width: participantsColumnWidth, onWidthChange: onParticipantsColumnWidthChange } =
    props.participantsColumn;
  const {
    commentsVisible,
    factTimelineEnabled: swimlaneFactTimelineEnabled,
    imagesVisible: swimlaneImagesVisible,
    linksVisible: showLinks,
    notesVisible: swimlaneNotesVisible,
  } = props.display;
  const { sprintPlannerUi, taskPositions: positionsStore } = useRootStore();
  const { developers, qaTasksMap } = useSprintBoard();
  const { sidebarOpen } = sprintPlannerUi.overlays;
  const { t } = useI18n();
  const globalNameFilter = sprintPlannerUi.focus.globalNameFilter;
  const hoveredTaskId = sprintPlannerUi.cards.hoveredTaskId;
  const linkingFromTaskId = sprintPlannerUi.tools.linkingFromTaskId;
  const linkToolArmed = sprintPlannerUi.tools.placementTool === 'link';
  const linkingSessionActive = isSwimlaneLinkingSessionActive(
    linkingFromTaskId,
    linkToolArmed
  );
  const segmentEditTaskId = sprintPlannerUi.tools.segmentEditTaskId;
  const { cardShadowTaskId, syncCardShadowHover } = useCardShadowFactFocusTaskId();

  const [factHoveredTaskId, setFactHoveredTaskId] = useState<string | null>(null);

  useEffect(() => {
    if (!swimlaneFactTimelineEnabled) {
      setFactHoveredTaskId(null);
    }
  }, [swimlaneFactTimelineEnabled]);

  useEffect(() => {
    if (dragAndDrop.isDraggingTask) {
      setFactHoveredTaskId(null);
    }
  }, [dragAndDrop.isDraggingTask]);

  const holidayDayIndices = useHolidayDays(sprintStartDate, sprintTimelineWorkingDays);

  const swimlaneFactDeveloperMap = useMemo(
    () => new Map(developers.map((d) => [d.id, d] as const)),
    [developers]
  );

  const assigneeUnavailableDays = useMemo(
    () =>
      buildAssigneeUnavailableDays(boardAvailabilityEvents, sprintStartDate, sprintTimelineWorkingDays),
    [boardAvailabilityEvents, sprintStartDate, sprintTimelineWorkingDays]
  );

  const validationPositions = occupancyValidationPositions ?? taskPositions;
  const occupancyErrorTaskIds = useMemo(
    () => getOccupancyErrorTaskIds(allTasksForDrag, validationPositions, assigneeUnavailableDays),
    [allTasksForDrag, validationPositions, assigneeUnavailableDays]
  );
  const occupancyErrorDays = useMemo(
    () => getOccupancyErrorDays(allTasksForDrag, validationPositions, assigneeUnavailableDays),
    [allTasksForDrag, validationPositions, assigneeUnavailableDays]
  );
  const occupancyErrorReasons = useMemo(
    () => getOccupancyErrorReasons(allTasksForDrag, validationPositions, assigneeUnavailableDays),
    [allTasksForDrag, validationPositions, assigneeUnavailableDays]
  );
  const occupancyErrorDetailsByDay = useMemo(
    () => getOccupancyErrorDetailsByDay(allTasksForDrag, validationPositions, assigneeUnavailableDays),
    [allTasksForDrag, validationPositions, assigneeUnavailableDays]
  );

  const swimlaneInProgressFactSegmentsByDev = useMemo(() => {
    const map = new Map<string, SwimlaneInProgressFactSegment[]>();
    if (!swimlaneFactTimelineEnabled || !taskDurationsByTaskId?.size) {
      return map;
    }
    for (const dev of developersManagement.visibleDevelopers) {
      map.set(
        dev.id,
        buildSwimlaneInProgressFactSegmentsForAssignee(
          dev.id,
          dev.role,
          taskPositions,
          taskDurationsByTaskId,
          tasksMap
        )
      );
    }
    return map;
  }, [
    swimlaneFactTimelineEnabled,
    taskDurationsByTaskId,
    taskPositions,
    tasksMap,
    developersManagement.visibleDevelopers,
  ]);

  const developerAvailabilityMap = useMemo(
    () => buildDeveloperAvailabilityMap(boardAvailabilityEvents, developers),
    [boardAvailabilityEvents, developers]
  );

  const onboardingDemo = usePlannerOnboardingChrome();
  const swimlaneRows = useMemo(() => {
    const participantRows = developersManagement.visibleDevelopers;
    const withTeam =
      hideTeamLane ||
      !commentsVisible ||
      isTeamSwimlaneRowHidden(developersManagement.hiddenIds)
        ? participantRows
        : [
            createTeamSwimlaneDeveloper(t('sprintPlanner.swimlane.teamLane.name')),
            ...participantRows,
          ];
    if (!onboardingDemo.showAssigneeRow || hideTeamLane) {
      return withTeam;
    }
    return insertOnboardingAssigneeRow(withTeam, onboardingDemo.showSecondAssigneeRow, {
      assigneeName: t('sprintPlanner.onboarding.assigneeName'),
      secondAssigneeName: t('sprintPlanner.onboarding.secondAssigneeName'),
    });
  }, [
    commentsVisible,
    developersManagement.hiddenIds,
    developersManagement.visibleDevelopers,
    hideTeamLane,
    onboardingDemo.showAssigneeRow,
    onboardingDemo.showSecondAssigneeRow,
    t,
  ]);

  const visibleSwimlaneAssigneeIds = useMemo(
    () => new Set(swimlaneRows.map((row) => row.id)),
    [swimlaneRows]
  );

  // Не мемоизировать по ссылке Map: positions мутирует на месте (MobX), снимок иначе залипает пустым.
  const demoDayIndex = pickOnboardingSampleDayIndex(
    sprintTimelineWorkingDays,
    (dayIndex) => getDayStatus(dayIndex, sprintStartDate, sprintTimelineWorkingDays) === 'today'
  );
  const demoBoard =
    onboardingDemo.showAssigneeRow &&
    !hideTeamLane &&
    onboardingDemo.sampleDurationParts != null
      ? withOnboardingSample({
          dayCount: sprintTimelineWorkingDays,
          dayIndex: demoDayIndex,
          durationParts: onboardingDemo.sampleDurationParts,
          includeSecondCard: onboardingDemo.showDemoLink,
          partsPerDay: getPartsPerDay(),
          positions: taskPositions,
          startPart: onboardingDemo.sampleStartPart,
          taskName: t('sprintPlanner.onboarding.sampleTaskName'),
          tasks: tasksMap,
        })
      : null;
  const laneSection = demoBoard
    ? {
        ...props,
        filteredTaskLinks: demoBoard.link
          ? [...filteredTaskLinks, demoBoard.link]
          : filteredTaskLinks,
        taskPositions: demoBoard.positions,
        tasksMap: demoBoard.tasks,
      }
    : props;

  const swimlanePositions = mergeSwimlanePositionsWithVisibleComments({
    comments,
    commentsVisible,
    swimlaneImagesVisible,
    swimlaneNotesVisible,
    taskPositions: demoBoard?.positions ?? taskPositions,
  });

  /** Кластер связей при hover: все входящие позади + одна исходящая вперёд. Несвязанные затемняются только если в кластере >1 задачи. */
  const hoverConnectedTaskIds = useMemo(
    () => computeHoverConnectedTaskIds(hoveredTaskId, filteredTaskLinks, qaTasksMap, swimlanePositions),
    [hoveredTaskId, filteredTaskLinks, qaTasksMap, swimlanePositions]
  );

  const laneTasksMap = laneSection.tasksMap;
  /** Заметки, фото и схемы откликаются на каждый hover сразу; задачи — через hover-intent. */
  const isAnnotationHoverTarget = useCallback(
    (taskId: string | null) => {
      if (taskId == null) return false;
      return isPlannerAnnotation(laneTasksMap.get(taskId) ?? { id: taskId });
    },
    [laneTasksMap]
  );

  const applyTaskHover = useCallback(
    (taskId: string | null) => {
      if (dragAndDrop.isDraggingTask || taskId == null) {
        sprintPlannerUi.cards.setHoveredTaskId(null);
        sprintPlannerUi.focus.setPlanPatchFocusTaskId(null);
        syncCardShadowHover(null);
        return;
      }
      sprintPlannerUi.cards.setHoveredTaskId(taskId);
      // Факт-таймлайн приглушается только под карточкой задачи: у заметок своего факта нет.
      syncCardShadowHover(isAnnotationHoverTarget(taskId) ? null : taskId);
      const preview = positionsStore.planPatchPreviews.get(taskId);
      if (preview && !preview.remove) {
        sprintPlannerUi.focus.setPlanPatchFocusTaskId(taskId);
        return;
      }
      sprintPlannerUi.focus.setPlanPatchFocusTaskId(null);
    },
    [
      dragAndDrop.isDraggingTask,
      isAnnotationHoverTarget,
      positionsStore,
      sprintPlannerUi,
      syncCardShadowHover,
    ]
  );
  const getHoveredTaskId = useCallback(() => sprintPlannerUi.cards.hoveredTaskId, [sprintPlannerUi]);
  const scheduleTaskHover = useSwimlaneTaskHoverIntent(getHoveredTaskId, applyTaskHover);
  const handleTaskHover = useCallback(
    (taskId: string | null) =>
      scheduleTaskHover(
        taskId,
        dragAndDrop.isDraggingTask ||
          isAnnotationHoverTarget(taskId ?? sprintPlannerUi.cards.hoveredTaskId)
      ),
    [dragAndDrop.isDraggingTask, isAnnotationHoverTarget, scheduleTaskHover, sprintPlannerUi]
  );
  // Обработчики уходят в контекст доски: новая функция на рендер перерисовала бы все дорожки.
  const handleTaskHoverEnd = useCallback(() => handleTaskHover(null), [handleTaskHover]);
  const handleSegmentEditCancel = useCallback(
    () => sprintPlannerUi.tools.setSegmentEditTaskId(null),
    [sprintPlannerUi]
  );
  const isDraggingTask = dragAndDrop.isDraggingTask;
  const handleFactSegmentHover = useCallback(
    (taskId: string | null) => {
      if (!isDraggingTask) setFactHoveredTaskId(taskId);
    },
    [isDraggingTask]
  );

  const {
    handleSwimlanesClickCapture,
    handleTaskClickWithLinking,
  } = useSwimlaneLinkingHandlers({
    linkToolArmed,
    linkingFromTaskId,
    onAddLink,
    setLinkingFromTaskId: sprintPlannerUi.tools.setLinkingFromTaskId,
    showLinks,
    taskLinks: filteredTaskLinks,
    taskPositions: swimlanePositions,
  });

  const hoverDimSuspended = linkingSessionActive || dragAndDrop.isDraggingTask;
  const planAnchorFocusTaskId = resolvePlanAnchorFocusTaskId({
    anchors: positionsStore.planAnchors,
    hoveredTaskId,
    partsPerDay: getPartsPerDay(),
    positions: swimlanePositions,
    tasks: tasksMap,
  });
  const effectiveFactHoveredTaskId = swimlaneHoverValueWhileIdle(
    hoverDimSuspended,
    factHoveredTaskId ?? planAnchorFocusTaskId
  );
  const effectiveCardShadowTaskId = swimlaneHoverValueWhileIdle(hoverDimSuspended, cardShadowTaskId);
  const effectiveHoverConnectedTaskIds = swimlaneHoverValueWhileIdle(
    hoverDimSuspended,
    hoverConnectedTaskIds
  );

  const timelineTotalCells = sprintTimelineWorkingDays * getPartsPerDay();
  const overflowCells = timelineOverflowCellCount(swimlanePositions.values(), timelineTotalCells);
  const overflowWidthCss = sprintPlannerOverflowTimelineWidthCss(
    viewMode,
    participantsColumnWidth,
    sprintTimelineWorkingDays,
    overflowCells,
    timelineTotalCells
  );
  const afterSprintTone = overflowCells > 0 ? 'shards' : 'neutral';
  const swimlanesContentWidth = sprintPlannerDaysHeaderContentWidthCss(
    viewMode,
    participantsColumnWidth,
    sprintTimelineWorkingDays
  );
  const swimlanesRowWidth = sprintPlannerContentRowWidthCss(
    viewMode,
    participantsColumnWidth,
    sprintTimelineWorkingDays,
    overflowWidthCss
  );
  const showAfterSprintRail = viewMode === 'full';
  const placementToolbarClearancePx = resolvePlacementToolbarScrollPadPx(
    countPlacementToolbarExtras(positionsStore.planDraftCount)
  );

  return (
    <div
      ref={scrollContainerRef}
      className={`planner-board-scroll overflow-y-auto min-h-0 ${viewMode === 'full' ? 'overflow-x-auto' : 'overflow-x-hidden'} scrollbar-thin-custom scrollbar-gutter-stable`}
      style={sidebarOpen
        ? { flex: 1, minWidth: 0, transition: 'none' }
        : { flex: 1, transition: 'none' }
      }
      onClickCapture={handleSwimlanesClickCapture}
    >
      {/* min-h-full: при коротком списке участников футер добирает высоту до viewport */}
      <div
        className="relative flex min-h-full flex-col"
        style={{
          minWidth: swimlanesRowWidth,
          // Масштаб доски (Ctrl/⌘ + колесо): шапка поверх доски не масштабируется, отступ под неё — в px экрана.
          paddingTop: 'calc(var(--planner-controls-h, 0px) / var(--planner-zoom, 1))',
          width: swimlanesRowWidth,
          zoom: 'var(--planner-zoom, 1)',
        }}
      >
        {onParticipantsColumnWidthChange ? (
          <ParticipantsColumnResizeHandle
            columnWidth={participantsColumnWidth}
            scrollContainerRef={scrollContainerRef}
            onWidthChange={onParticipantsColumnWidthChange}
          />
        ) : null}
        {/* DaysHeader: sticky top внутри этого flex-col (высота = весь контент скролла) */}
        <DaysHeader
          afterSprintTone={afterSprintTone}
          boardId={boardId}
          developers={developers}
          developersManagement={developersManagement}
          errorDayDetails={occupancyErrorDetailsByDay}
          errorDayIndices={occupancyErrorDays}
          holidayDayIndices={holidayDayIndices}
          participantsColumnWidth={participantsColumnWidth}
          removeParticipantFromTeam={removeParticipantFromTeam}
          scrollContainerRef={scrollContainerRef}
          sprintStartDate={sprintStartDate}
          sprintTimelineWorkingDays={sprintTimelineWorkingDays}
          viewMode={viewMode}
        />

        {/* Строка: таймлайн + зона после спринта; flex-1 — на оставшуюся высоту */}
        <div
          className="relative flex min-h-0 flex-1"
          data-planner-swimlanes-row
          style={{
            transition: 'none',
            zIndex: 0,
          }}
        >
          <div
            className="relative flex shrink-0 flex-col bg-white dark:bg-gray-800"
            data-planner-swimlanes-content
            style={{
              width: swimlanesContentWidth,
              minWidth: swimlanesContentWidth,
              transition: 'none',
            }}
          >
            <PlannerParticipantsColumnGlass
              className="sticky left-0 shrink-0 self-start"
              fillScrollport
              width={participantsColumnWidth}
              zoom={sprintPlannerUi.zoom.effective}
            />
            {/*
              overflow-x-clip: холст SVG у Xarrow шире самой линии (контрольные точки кривой),
              у отрезка в конце спринта он вылезал за сетку и растягивал scrollWidth доски.
              clip, а не hidden — не создаёт второй скролл-контейнер, sticky и стрелки по вертикали живут.
            */}
            <div className="relative shrink-0 overflow-x-clip" data-planner-swimlanes-lanes>
              <SwimlanesSectionLanes
                boardInputs={{
                  errorReasons: occupancyErrorReasons,
                  errorTaskIds: occupancyErrorTaskIds,
                  globalNameFilter,
                  holidayDayIndices,
                  swimlaneFactDeveloperMap,
                  onFactSegmentHover: handleFactSegmentHover,
                  onSegmentEditCancel: handleSegmentEditCancel,
                  onTaskClick: handleTaskClickWithLinking,
                  onTaskHover: handleTaskHover,
                }}
                comments={comments}
                developerAvailabilityMap={developerAvailabilityMap}
                hover={{
                  cardShadowTaskId: effectiveCardShadowTaskId,
                  factHoveredTaskId: effectiveFactHoveredTaskId,
                  hoverConnectedTaskIds: effectiveHoverConnectedTaskIds,
                  hoveredTaskId,
                }}
                linkToolArmed={linkToolArmed}
                linkingFromTaskId={linkingFromTaskId}
                linkingSessionActive={linkingSessionActive}
                section={laneSection}
                segmentEditTaskId={segmentEditTaskId}
                swimlaneInProgressFactSegmentsByDev={swimlaneInProgressFactSegmentsByDev}
                swimlanePositions={swimlanePositions}
                swimlaneRows={swimlaneRows}
                visibleSwimlaneAssigneeIds={visibleSwimlaneAssigneeIds}
                onTaskHoverEnd={handleTaskHoverEnd}
              />
            </div>
            <div
              aria-hidden
              className="flex-1 bg-white dark:bg-gray-800"
              style={{ minHeight: placementToolbarClearancePx }}
            />
          </div>
          {showAfterSprintRail ? (
            <SprintPlannerTimelineFill
              className="min-w-0 flex-1 self-stretch"
              tone={afterSprintTone}
            />
          ) : null}
        </div>
      </div>
    </div>
  );
});
