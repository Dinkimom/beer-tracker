'use client';

import type { TaskCardEditing } from '../TaskCard';
import type { TaskCardSlotItemContext } from '@/features/task/components/TaskCard/slots/taskCardSlotItemContext';
import type { PlanningPhaseCardColorScheme } from '@/hooks/useLocalStorage';
import type { ResolvedTaskCardSlotItem } from '@/lib/taskCard/taskCardSlots';
import type { Developer, Task, TaskCardVariant } from '@/types';

import { useLayoutEffect, useRef, useState } from 'react';

import { Icon } from '@/components/Icon';
import { useIssueTrackerIssueWebUrl } from '@/contexts/IssueTrackerProviderKindContext';
import { useI18n } from '@/contexts/LanguageContext';
import { StickyNoteRichEditor } from '@/features/comments/components/StickyNoteRichEditor';
import { syncStickyNoteCommentContentOverflowFlag } from '@/features/comments/utils/stickyNoteCommentContentOverflow';
import {
  resolveStickyNoteDisplayModes,
} from '@/features/comments/utils/stickyNoteSurfaceClasses';
import { parseSwimlaneCommentTaskId } from '@/features/comments/utils/swimlaneCommentTaskBridge';
import { TicTacToeBoard } from '@/features/widgets/components/TicTacToeBoard';
import { observeLayoutSize } from '@/lib/planner/observeLayoutSize';

import { isSwimlaneSingleTimeslotWidth } from '../taskCardLayoutHelpers';

import {
  adjustTaskCardTitleEditorHeight,
  isQuickAddChooserDraft,
  isSidebarTaskCardVariant,
  resolveSwimlaneDisplayModes,
  resolveTaskCardDisplayId,
  resolveTaskCardSwimlaneContentWrapperClass,
  resolveTaskCardTeamTextColor,
  resolveTaskCardTitleMaxLinesFallback,
} from './taskCardContentHelpers';
import { TaskCardSidebarContent } from './TaskCardSidebarContent';
import { TaskCardSwimlaneDiagramContent } from './TaskCardSwimlaneDiagramContent';
import { TaskCardSwimlaneImageContent } from './TaskCardSwimlaneImageContent';
import { TaskCardSwimlaneInlineEditor } from './TaskCardSwimlaneInlineEditor';
import { TaskCardSwimlaneReadOnlyContent } from './TaskCardSwimlaneReadOnlyContent';
import { useTaskCardKeyLinkProps } from './useTaskCardKeyLinkProps';
import { useTaskCardTitleEditorEffects } from './useTaskCardTitleEditorEffects';

/** Дорожка без ведущих слотов заголовка — пустой список (сайдбар их просто не рисует). */
const NO_TITLE_LEAD_ITEMS: readonly ResolvedTaskCardSlotItem[] = [];

interface TaskCardContentProps {
  centerTitle?: boolean;
  developers?: readonly Developer[];
  displayDuration: number;
  editing?: TaskCardEditing;
  fontDuration?: number;
  isDragging?: boolean;
  isResizing?: boolean;
  phaseCardColorScheme?: PlanningPhaseCardColorScheme;
  slotContext?: TaskCardSlotItemContext;
  task: Task;
  titleLeadItems?: readonly ResolvedTaskCardSlotItem[];
  variant?: TaskCardVariant;
}

export function TaskCardContent({
  centerTitle = false,
  developers = [],
  task,
  displayDuration,
  editing = {},
  fontDuration,
  variant = 'swimlane',
  isDragging = false,
  isResizing = false,
  phaseCardColorScheme = 'status',
  slotContext,
  titleLeadItems,
}: TaskCardContentProps) {
  const { inlineTitleEditor, onCommentUpdate, onPhotoClick } = editing;
  const { t } = useI18n();
  const teamTextColor = resolveTaskCardTeamTextColor(task, phaseCardColorScheme);
  const displayId = resolveTaskCardDisplayId(task);
  const trackerUrl = useIssueTrackerIssueWebUrl(displayId);

  const wrapperRef = useRef<HTMLDivElement>(null);
  const textRef = useRef<HTMLDivElement>(null);
  const titleInputRef = useRef<HTMLTextAreaElement>(null);
  const pendingTitleEditorSelectionRef = useRef<{ end: number; start: number } | null>(null);
  const packedTitleLines = isSwimlaneSingleTimeslotWidth(displayDuration);
  const [maxLines, setMaxLines] = useState(() =>
    resolveTaskCardTitleMaxLinesFallback(packedTitleLines)
  );

  useTaskCardTitleEditorEffects({
    inlineTitleEditor,
    maxLines,
    pendingTitleEditorSelectionRef,
    setMaxLines,
    textRef,
    titleFitKey: `${task.name}:${displayDuration}`,
    titleInputRef,
    variant,
    wrapperRef,
  });

  const isCommentCard = task.localDraftKind === 'comment';

  useLayoutEffect(() => {
    if (variant !== 'swimlane' || !isCommentCard || inlineTitleEditor) {
      return;
    }
    const contentRoot = textRef.current;
    if (!contentRoot) {
      return;
    }

    const update = () => {
      syncStickyNoteCommentContentOverflowFlag(contentRoot);
    };

    const stop = observeLayoutSize(contentRoot, update);
    update();
    return stop;
  }, [inlineTitleEditor, isCommentCard, maxLines, task.name, variant]);

  const keyLinkProps = useTaskCardKeyLinkProps({
    displayId,
    isDragging,
    t,
    trackerUrl,
  });

  if (isSidebarTaskCardVariant(variant)) {
    return (
      <TaskCardSidebarContent
        displayId={displayId}
        keyLinkProps={keyLinkProps}
        slotContext={slotContext}
        task={task}
        teamTextColor={teamTextColor}
        titleLeadItems={titleLeadItems}
      />
    );
  }

  const { lineHeightClass, textSize } =
    task.localDraftKind === 'comment'
      ? resolveStickyNoteDisplayModes()
      : resolveSwimlaneDisplayModes(fontDuration ?? displayDuration);
  const isDiagramCard = task.localDraftKind === 'diagram';
  const isImageCard = task.localDraftKind === 'image';
  const isWidgetCard = task.localDraftKind === 'widget';
  const isChooserDraft = isQuickAddChooserDraft(task);
  const textClassName = `${textSize} ${lineHeightClass} ${teamTextColor}`;

  let contentEl: React.ReactNode;
  if (isChooserDraft) {
    contentEl = (
      <div className="flex h-full w-full items-center justify-center">
        <Icon className="h-5 w-5" name="plus" />
      </div>
    );
  } else if (isDiagramCard) {
    contentEl = (
      <TaskCardSwimlaneDiagramContent
        isDragging={isDragging}
        isResizing={isResizing}
        name={task.name}
        namePlaceholder={t('sprintPlanner.swimlane.quickAddMenu.diagramNamePlaceholder')}
        sceneText={task.excalidrawSceneText}
        sceneUrl={task.diagramSceneUrl}
        untitledName={t('sprintPlanner.swimlane.quickAddMenu.diagramUntitledName')}
      />
    );
  } else if (isWidgetCard) {
    const commentId = parseSwimlaneCommentTaskId(task.id);
    contentEl = (
      <TicTacToeBoard
        isDragging={isDragging}
        text={task.name}
        onChange={
          commentId && onCommentUpdate
            ? (next) => {
                onCommentUpdate(commentId, next);
              }
            : undefined
        }
      />
    );
  } else if (isImageCard) {
    contentEl = (
      <TaskCardSwimlaneImageContent
        caption={task.name?.trim()}
        emptyLabel={t('sprintPlanner.swimlane.quickAddMenu.imageEmptySlot')}
        imageUrl={task.imageUrl}
        isDragging={isDragging}
        isResizing={isResizing}
        taskId={task.id}
        videoUrl={task.videoUrl}
        onPhotoClick={onPhotoClick}
      />
    );
  } else if (inlineTitleEditor && isCommentCard) {
    contentEl = (
      <StickyNoteRichEditor
        className={textClassName}
        developers={developers}
        placeholder={inlineTitleEditor.placeholder}
        value={inlineTitleEditor.value}
        onCancel={inlineTitleEditor.onCancel}
        onChange={inlineTitleEditor.onChange}
        onSubmit={inlineTitleEditor.onSubmit}
      />
    );
  } else {
    contentEl = inlineTitleEditor ? (
      <TaskCardSwimlaneInlineEditor
        inlineTitleEditor={inlineTitleEditor}
        slotContext={slotContext}
        task={task}
        textClassName={textClassName}
        titleInputRef={titleInputRef}
        titleLeadItems={titleLeadItems ?? NO_TITLE_LEAD_ITEMS}
        onTitleChange={(value, selection) => {
          pendingTitleEditorSelectionRef.current = selection;
          inlineTitleEditor.onChange(value);
          adjustTaskCardTitleEditorHeight(titleInputRef.current, wrapperRef.current);
        }}
      />
    ) : (
      <TaskCardSwimlaneReadOnlyContent
        displayId={displayId}
        isDragging={isDragging}
        lineHeightClass={lineHeightClass}
        maxLines={maxLines}
        slotContext={slotContext}
        t={t}
        task={task}
        teamTextColor={teamTextColor}
        textRef={textRef}
        textSize={textSize}
        titleLeadItems={titleLeadItems ?? NO_TITLE_LEAD_ITEMS}
        onCommentUpdate={onCommentUpdate}
      />
    );
  }

  const wrapperClassName = resolveTaskCardSwimlaneContentWrapperClass({
    centerTitle,
    isCommentCard: isCommentCard || isImageCard || isDiagramCard || isWidgetCard || isChooserDraft,
  });
  return (
    <div ref={wrapperRef} className={wrapperClassName}>
      {contentEl}
    </div>
  );
}
