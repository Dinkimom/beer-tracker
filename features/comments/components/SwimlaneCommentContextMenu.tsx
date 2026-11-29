'use client';

import type { SwimlaneAnnotationContextMenuVariant } from '@/features/comments/utils/swimlaneCommentTaskBridge';
import type { StickyNoteColor } from '@/lib/comments/stickyNoteColor';
import type { SprintPlannerContextMenuState } from '@/lib/layers';
import type { Task, TaskParent } from '@/types';
import type { SprintListItem } from '@/types/tracker';

import { useLayoutEffect, useRef, useState } from 'react';

import { CardLinkIcon } from '@/components/CardLinkIcon';
import { Icon } from '@/components/Icon';
import { OVERLAY_PANEL_ENTER } from '@/components/overlayAnimationClasses';
import { ZIndex } from '@/constants';
import { useI18n } from '@/contexts/LanguageContext';
import {
  AssigneeSubmenu,
  type ContextMenuAssigneeOptions,
} from '@/features/context-menu/components/AssigneeSubmenu';
import { ContextMenuGroup } from '@/features/context-menu/components/ContextMenuGroup';
import { ContextMenuRow } from '@/features/context-menu/components/ContextMenuRow';
import { ParentSubmenu } from '@/features/context-menu/components/ParentSubmenu';
import { SprintSubmenu } from '@/features/context-menu/components/SprintSubmenu';
import {
  FLOATING_MENU_GLASS_SHELL,
  MENU_PANEL_PADDING,
  MENU_ROW_ICON,
  MENU_SECTION_LABEL,
} from '@/features/context-menu/contextMenuClasses';
import {
  measureContextMenuLayoutSize,
  resolveContextMenuViewportPosition,
} from '@/features/context-menu/utils/resolveContextMenuViewportPosition';
import { StickyNoteColorSwatches } from '@/features/task/components/TaskBar/StickyNoteColorSwatches';
import { useFollowAnchorRectByElementId } from '@/hooks/useFollowAnchorRect';
import { useDeferredOverlayClose } from '@/hooks/useOverlayPresence';

function contextMenuDeleteLabel(
  t: (key: string) => string,
  variant: SwimlaneAnnotationContextMenuVariant
): string {
  if (variant === 'pending') {
    return t('comments.agentRejectAria');
  }
  if (variant === 'image') {
    return t('sprintPlanner.contextMenu.deleteImage');
  }
  if (variant === 'diagram') {
    return t('sprintPlanner.contextMenu.deleteDiagram');
  }
  if (variant === 'widget') {
    return t('sprintPlanner.contextMenu.deleteCard');
  }
  return t('sprintPlanner.contextMenu.deleteNote');
}

/** У черновика агента «удалить» — это «отклонить». */
function contextMenuDeleteIcon(variant: SwimlaneAnnotationContextMenuVariant): 'trash' | 'x' {
  return variant === 'pending' ? 'x' : 'trash';
}

interface SwimlaneCommentContextMenuProps {
  /** Подменю исполнителя; нет среза — пункта нет. */
  assignee?: { options: ContextMenuAssigneeOptions; onSelect: (assigneeId: string) => void };
  /** Цвет стикера (только у заметки); нет среза — палитры нет. */
  color?: { value: StickyNoteColor; onChange: (color: StickyNoteColor) => void };
  /** Открытое меню: точка клика и якорь (DOM id полосы свимлейна — меню следует за живым getBoundingClientRect). */
  menu: Pick<SprintPlannerContextMenuState, 'anchorElementId' | 'anchorRect' | 'position'>;
  /** Подменю родителя; нет среза — пункта нет. */
  parent?: { boardId: number | null; options: TaskParent[]; onSelect: (parent: TaskParent | null) => void };
  /** Перенос в другой спринт: сразу с выбором места на его доске, без бэклога. */
  sprint?: { currentSprintId: number | null; sprints: SprintListItem[]; onMove: (sprintId: number) => void };
  /** Карточка аннотации: автор, текущие исполнитель и родитель. */
  task: Task;
  /** `pending` — черновик агента: в меню только «Принять» и «Отклонить». */
  variant?: SwimlaneAnnotationContextMenuVariant;
  /** Принять черновик агента. */
  onApprove?: () => void;
  /** «Попросить агента» по заметке: её текст уходит агенту как контекст. */
  onAskAgent?: () => void;
  onClose: () => void;
  onConvertToTask?: () => void;
  onCopy?: () => void;
  /** Удалить аннотацию; у черновика агента — отклонить. */
  onDelete?: () => void;
  /** Пункт «Редактировать» показывается, только если передан обработчик. */
  onEdit?: () => void;
  onStartLinking?: () => void;
}

export function SwimlaneCommentContextMenu({
  assignee,
  color,
  menu,
  onApprove,
  onAskAgent,
  onClose,
  onConvertToTask,
  onCopy,
  onDelete,
  onEdit,
  onStartLinking,
  parent,
  sprint,
  task,
  variant = 'note',
}: SwimlaneCommentContextMenuProps) {
  const { t } = useI18n();
  const { anchorElementId = null, anchorRect = null, position } = menu;
  const isDiagram = variant === 'diagram';
  const author = task.stickyNoteAuthorName?.trim();
  const menuRef = useRef<HTMLDivElement>(null);
  // Открыто не больше одного подменю: новое закрывает прежнее.
  const [openSubmenu, setOpenSubmenu] = useState<'assignee' | 'parent' | 'sprint' | null>(null);
  const toggleSubmenu = (submenu: 'assignee' | 'parent' | 'sprint') => {
    setOpenSubmenu((current) => (current === submenu ? null : submenu));
  };
  const sprintButtonRef = useRef<HTMLButtonElement>(null);
  const liveAnchorRect = useFollowAnchorRectByElementId(anchorElementId);
  const effectiveAnchorRect = liveAnchorRect ?? anchorRect;
  const overlay = useDeferredOverlayClose(onClose);
  const requestClose = overlay.requestClose;

  useLayoutEffect(() => {
    const el = menuRef.current;
    if (!el) {
      return;
    }
    const apply = () => {
      const { height, width } = measureContextMenuLayoutSize(el);
      const next = resolveContextMenuViewportPosition({
        anchorRect: effectiveAnchorRect,
        menuHeight: height,
        menuWidth: width,
        position,
        viewportHeight: window.innerHeight,
        viewportWidth: window.innerWidth,
      });
      el.style.left = `${next.left}px`;
      el.style.top = `${next.top}px`;
    };
    apply();
    const raf = requestAnimationFrame(apply);
    return () => cancelAnimationFrame(raf);
  }, [effectiveAnchorRect, position]);

  return (
    <>
      <div
        aria-hidden
        className="fixed inset-0 bg-transparent"
        style={{ zIndex: ZIndex.contextMenu - 1 }}
        onClick={(e) => {
          e.stopPropagation();
          requestClose();
        }}
      />
      <div
        ref={menuRef}
        className={`menu-groups fixed flex w-max min-w-[240px] max-w-[min(20rem,calc(100vw-2rem))] flex-col overflow-visible ${MENU_PANEL_PADDING} ${FLOATING_MENU_GLASS_SHELL} ${OVERLAY_PANEL_ENTER}`}
        data-state={overlay.state}
        style={{
          left: `${position.x}px`,
          top: `${position.y}px`,
          zIndex: ZIndex.contextMenu,
        }}
        onAnimationEnd={overlay.onAnimationEnd}
        onClick={(e) => e.stopPropagation()}
      >
        <ContextMenuGroup>
          {color ? (
            <StickyNoteColorSwatches
              className="!justify-start !px-1"
              framed={false}
              value={color.value}
              onChange={color.onChange}
            />
          ) : null}
        </ContextMenuGroup>
        <ContextMenuGroup>
          {author ? (
            <div
              aria-label={t('comments.authorAria', { name: author })}
              className={`${MENU_SECTION_LABEL} truncate`}
            >
              {t('sprintPlanner.contextMenu.imageAuthor', { name: author })}
            </div>
          ) : null}
          {onApprove ? (
            <ContextMenuRow
              icon={<Icon className={MENU_ROW_ICON} name="check" />}
              label={t('comments.agentApproveAria')}
              onClick={onApprove}
            />
          ) : null}
          {onEdit ? (
            <ContextMenuRow
              icon={<Icon className={MENU_ROW_ICON} name="edit" />}
              label={
                isDiagram
                  ? t('sprintPlanner.contextMenu.editDiagram')
                  : t('sprintPlanner.contextMenu.editNote')
              }
              onClick={onEdit}
            />
          ) : null}
          {onConvertToTask ? (
            <ContextMenuRow
              icon={<Icon className={MENU_ROW_ICON} name="file-text" />}
              label={t('sprintPlanner.contextMenu.convertNoteToTask')}
              onClick={onConvertToTask}
            />
          ) : null}
          {onAskAgent ? (
            <ContextMenuRow
              data-note-ask-agent=""
              icon={<Icon className={MENU_ROW_ICON} name="sparkles" />}
              label={t('agentSession.menuAria')}
              onClick={onAskAgent}
            />
          ) : null}
          {onCopy ? (
            <ContextMenuRow
              icon={<Icon className={MENU_ROW_ICON} name="copy" />}
              label={t('sprintPlanner.contextMenu.copyNote')}
              onClick={onCopy}
            />
          ) : null}
        </ContextMenuGroup>
        <ContextMenuGroup>
          {assignee ? (
            <AssigneeSubmenu
              isLoading={false}
              isOpen={openSubmenu === 'assignee'}
              options={assignee.options}
              selectedAssigneeId={task.assignee ?? ''}
              task={task}
              onSelect={(assigneeId) => {
                assignee.onSelect(assigneeId);
                requestClose();
              }}
              onToggle={() => toggleSubmenu('assignee')}
            />
          ) : null}
          {parent ? (
            <ParentSubmenu
              boardId={parent.boardId}
              isLoading={false}
              isOpen={openSubmenu === 'parent'}
              parentOptions={parent.options}
              task={task}
              onSelect={parent.onSelect}
              onToggle={() => toggleSubmenu('parent')}
            />
          ) : null}
          {sprint ? (
            <SprintSubmenu
              buttonRef={sprintButtonRef}
              currentSprintId={sprint.currentSprintId}
              isBacklogTask={false}
              isLoading={false}
              isOpen={openSubmenu === 'sprint'}
              menuRef={menuRef}
              sprints={sprint.sprints}
              onSelect={(sprintId) => {
                sprint.onMove(sprintId);
                requestClose();
              }}
              onToggle={() => toggleSubmenu('sprint')}
            />
          ) : null}
          {onStartLinking ? (

            <ContextMenuRow
              icon={<CardLinkIcon className={MENU_ROW_ICON} />}
              label={t('sprintPlanner.contextMenu.linkCards')}
              onClick={() => {
                onStartLinking?.();
                requestClose();
              }}
            />
          ) : null}
        </ContextMenuGroup>
        {onDelete ? (
          <ContextMenuGroup>
            <ContextMenuRow
              destructive
              icon={<Icon className="h-4 w-4 shrink-0" name={contextMenuDeleteIcon(variant)} />}
              label={contextMenuDeleteLabel(t, variant)}
              onClick={onDelete}
            />
          </ContextMenuGroup>
        ) : null}
      </div>
    </>
  );
}
