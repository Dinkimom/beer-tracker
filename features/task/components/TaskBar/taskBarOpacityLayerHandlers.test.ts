/** @vitest-environment jsdom */

import { describe, expect, it, vi } from 'vitest';

import {
  buildTaskBarMouseEnterHandler,
  buildTaskBarMouseLeaveHandler,
  runTaskBarMouseEnter,
  runTaskBarMouseOut,
  runTaskBarMouseOver,
} from './taskBarOpacityLayerHandlers';

/** Заметка с текстом, который не поместился (или поместился): только такая карточка расширяется наведением. */
function createNoteCardWithOverflow(overflows: boolean): HTMLDivElement {
  const content = document.createElement('div');
  content.setAttribute('data-sticky-note-content', '');
  content.setAttribute('data-sticky-note-content-overflows', overflows ? 'true' : 'false');
  const card = document.createElement('div');
  card.appendChild(content);
  return card;
}

describe('buildTaskBarMouseLeaveHandler', () => {
  it('does not collapse hover expand while this card context menu is open', () => {
    const setIsExpandedByLongHover = vi.fn();
    const handler = buildTaskBarMouseLeaveHandler({
      effectiveIsDragging: false,
      isContextMenuOpenForThis: true,
      isResizing: false,
      longHoverTimeoutRef: { current: null },
      setIsExpandedByLongHover,
      taskId: 'task-1',
    });

    handler();

    expect(setIsExpandedByLongHover).not.toHaveBeenCalled();
  });

  it('collapses hover expand when the pointer leaves and no context menu is open', () => {
    const setIsExpandedByLongHover = vi.fn();
    const handler = buildTaskBarMouseLeaveHandler({
      effectiveIsDragging: false,
      isContextMenuOpenForThis: false,
      isResizing: false,
      longHoverTimeoutRef: { current: null },
      setIsExpandedByLongHover,
      taskId: 'task-1',
    });

    handler();

    expect(setIsExpandedByLongHover).toHaveBeenCalledWith(false);
  });

  it('does not collapse or clear hover when the pointer moves onto a link delete handle', () => {
    const setIsExpandedByLongHover = vi.fn();
    const onTaskHover = vi.fn();
    const handle = document.createElement('button');
    handle.setAttribute('data-link-delete-handle', '');
    const icon = document.createElement('span');
    handle.appendChild(icon);
    document.body.appendChild(handle);

    const handler = buildTaskBarMouseLeaveHandler({
      effectiveIsDragging: false,
      isContextMenuOpenForThis: false,
      isResizing: false,
      longHoverTimeoutRef: { current: null },
      onTaskHover,
      setIsExpandedByLongHover,
      taskId: 'task-1',
    });

    handler({ relatedTarget: icon });

    expect(setIsExpandedByLongHover).not.toHaveBeenCalled();
    expect(onTaskHover).not.toHaveBeenCalled();
    handle.remove();
  });

  it('does not collapse or clear hover when the pointer moves onto a resize handle sibling', () => {
    const setIsExpandedByLongHover = vi.fn();
    const onTaskHover = vi.fn();
    const taskRoot = document.createElement('div');
    taskRoot.setAttribute('data-task-id', 'task-1');
    const resizeHit = document.createElement('div');
    resizeHit.className = 'task-bar-resize-handle-hit';
    taskRoot.appendChild(resizeHit);
    document.body.appendChild(taskRoot);

    const handler = buildTaskBarMouseLeaveHandler({
      effectiveIsDragging: false,
      isContextMenuOpenForThis: false,
      isResizing: false,
      longHoverTimeoutRef: { current: null },
      onTaskHover,
      setIsExpandedByLongHover,
      taskId: 'task-1',
    });

    handler({ relatedTarget: resizeHit });

    expect(setIsExpandedByLongHover).not.toHaveBeenCalled();
    expect(onTaskHover).not.toHaveBeenCalled();
    taskRoot.remove();
  });

  it('clears hover when the pointer leaves the task bar entirely', () => {
    const setIsExpandedByLongHover = vi.fn();
    const onTaskHover = vi.fn();
    const outside = document.createElement('div');
    document.body.appendChild(outside);

    const handler = buildTaskBarMouseLeaveHandler({
      effectiveIsDragging: false,
      isContextMenuOpenForThis: false,
      isResizing: false,
      longHoverTimeoutRef: { current: null },
      onTaskHover,
      setIsExpandedByLongHover,
      taskId: 'task-1',
    });

    handler({ relatedTarget: outside });

    expect(setIsExpandedByLongHover).toHaveBeenCalledWith(false);
    expect(onTaskHover).toHaveBeenCalledWith(null);
    outside.remove();
  });
});

describe('buildTaskBarMouseEnterHandler', () => {
  it('does not start long-hover expand while adding a link', () => {
    vi.useFakeTimers();
    const setIsExpandedByLongHover = vi.fn();
    const longHoverTimeoutRef: { current: ReturnType<typeof setTimeout> | null } = { current: null };
    const handler = buildTaskBarMouseEnterHandler({
      cardElementRef: { current: createNoteCardWithOverflow(true) },
      effectiveIsDragging: false,
      isDraftTask: false,
      isLinking: true,
      isNarrowForLongHoverExpand: true,
      isResizing: false,
      longHoverTimeoutRef,
      setIsExpandedByLongHover,
      taskId: 'task-1',
    });

    handler();
    vi.runAllTimers();

    expect(longHoverTimeoutRef.current).toBeNull();
    expect(setIsExpandedByLongHover).not.toHaveBeenCalled();
    vi.useRealTimers();
  });

  it('does not start long-hover expand for comment cards without clipped text', () => {
    vi.useFakeTimers();
    const setIsExpandedByLongHover = vi.fn();
    const longHoverTimeoutRef: { current: ReturnType<typeof setTimeout> | null } = { current: null };
    const handler = buildTaskBarMouseEnterHandler({
      effectiveIsDragging: false,
      isCommentCard: true,
      cardElementRef: { current: null },
      isDraftTask: false,
      isNarrowForLongHoverExpand: true,
      isResizing: false,
      longHoverTimeoutRef,
      setIsExpandedByLongHover,
      taskId: 'comment:c1',
    });

    handler();
    vi.runAllTimers();

    expect(longHoverTimeoutRef.current).toBeNull();
    expect(setIsExpandedByLongHover).not.toHaveBeenCalled();
    vi.useRealTimers();
  });

  it('starts long-hover expand for comment cards with clipped text', () => {
    vi.useFakeTimers();
    const setIsExpandedByLongHover = vi.fn();
    const longHoverTimeoutRef: { current: ReturnType<typeof setTimeout> | null } = { current: null };
    const content = document.createElement('div');
    content.setAttribute('data-sticky-note-content', '');
    content.setAttribute('data-sticky-note-content-overflows', 'true');
    const card = document.createElement('div');
    card.appendChild(content);

    runTaskBarMouseEnter({
      cardElementRef: { current: card },
      effectiveIsDragging: false,
      isCommentCard: true,
      isDraftTask: false,
      isNarrowForLongHoverExpand: true,
      isResizing: false,
      longHoverTimeoutRef,
      setIsExpandedByLongHover,
      taskId: 'comment:c1',
    });
    vi.runAllTimers();

    expect(setIsExpandedByLongHover).toHaveBeenCalledWith(true);
    vi.useRealTimers();
  });

  it('does not start long-hover expand when the note text fits without clipping', () => {
    vi.useFakeTimers();
    const setIsExpandedByLongHover = vi.fn();
    const longHoverTimeoutRef: { current: ReturnType<typeof setTimeout> | null } = { current: null };
    runTaskBarMouseEnter({
      cardElementRef: { current: createNoteCardWithOverflow(false) },
      isCommentCard: true,
      effectiveIsDragging: false,
      isDraftTask: false,
      isNarrowForLongHoverExpand: true,
      isResizing: false,
      longHoverTimeoutRef,
      setIsExpandedByLongHover,
      taskId: 'task-1',
    });
    vi.runAllTimers();

    expect(longHoverTimeoutRef.current).toBeNull();
    expect(setIsExpandedByLongHover).not.toHaveBeenCalled();
    vi.useRealTimers();
  });

  it('starts long-hover expand when the note text is clipped', () => {
    vi.useFakeTimers();
    const setIsExpandedByLongHover = vi.fn();
    const longHoverTimeoutRef: { current: ReturnType<typeof setTimeout> | null } = { current: null };
    runTaskBarMouseEnter({
      cardElementRef: { current: createNoteCardWithOverflow(true) },
      isCommentCard: true,
      effectiveIsDragging: false,
      isDraftTask: false,
      isNarrowForLongHoverExpand: true,
      isResizing: false,
      longHoverTimeoutRef,
      setIsExpandedByLongHover,
      taskId: 'task-1',
    });
    vi.runAllTimers();

    expect(setIsExpandedByLongHover).toHaveBeenCalledWith(true);
    vi.useRealTimers();
  });

  it('does not start long-hover expand when the pointer is on a resize handle', () => {
    vi.useFakeTimers();
    const setIsExpandedByLongHover = vi.fn();
    const longHoverTimeoutRef: { current: ReturnType<typeof setTimeout> | null } = { current: null };
    const handle = document.createElement('div');
    handle.className = 'task-bar-resize-handle-hit';
    const grip = document.createElement('span');
    handle.appendChild(grip);

    runTaskBarMouseEnter({
      cardElementRef: { current: createNoteCardWithOverflow(true) },
      isCommentCard: true,
      effectiveIsDragging: false,
      isDraftTask: false,
      isNarrowForLongHoverExpand: true,
      isResizing: false,
      longHoverTimeoutRef,
      pointerTarget: grip,
      setIsExpandedByLongHover,
      taskId: 'task-1',
    });
    vi.runAllTimers();

    expect(longHoverTimeoutRef.current).toBeNull();
    expect(setIsExpandedByLongHover).not.toHaveBeenCalled();
    vi.useRealTimers();
  });

  it('does not start long-hover expand when the pointer coordinates hit a resize handle', () => {
    vi.useFakeTimers();
    const setIsExpandedByLongHover = vi.fn();
    const longHoverTimeoutRef: { current: ReturnType<typeof setTimeout> | null } = { current: null };
    const handle = document.createElement('div');
    handle.className = 'task-bar-resize-handle-hit';
    document.body.appendChild(handle);
    const elementFromPoint = vi.fn(() => handle);
    Object.defineProperty(document, 'elementFromPoint', {
      configurable: true,
      value: elementFromPoint,
    });

    runTaskBarMouseEnter({
      cardElementRef: { current: createNoteCardWithOverflow(true) },
      isCommentCard: true,
      effectiveIsDragging: false,
      isDraftTask: false,
      isNarrowForLongHoverExpand: true,
      isResizing: false,
      longHoverTimeoutRef,
      pointerClient: { x: 4, y: 8 },
      pointerTarget: document.body,
      setIsExpandedByLongHover,
      taskId: 'task-1',
    });
    vi.runAllTimers();

    expect(elementFromPoint).toHaveBeenCalledWith(4, 8);
    expect(setIsExpandedByLongHover).not.toHaveBeenCalled();
    Reflect.deleteProperty(document, 'elementFromPoint');
    handle.remove();
    vi.useRealTimers();
  });

  it('cancels a pending long-hover expand when the pointer moves onto a resize handle', () => {
    vi.useFakeTimers();
    const setIsExpandedByLongHover = vi.fn();
    const longHoverTimeoutRef: { current: ReturnType<typeof setTimeout> | null } = { current: null };
    const card = createNoteCardWithOverflow(true);
    const handle = document.createElement('div');
    handle.className = 'task-bar-resize-handle-hit';

    runTaskBarMouseEnter({
      cardElementRef: { current: card },
      isCommentCard: true,
      effectiveIsDragging: false,
      isDraftTask: false,
      isNarrowForLongHoverExpand: true,
      isResizing: false,
      longHoverTimeoutRef,
      setIsExpandedByLongHover,
      taskId: 'task-1',
    });
    runTaskBarMouseOver({
      eventTarget: handle,
      longHoverTimeoutRef,
      relatedTarget: card,
    });
    vi.runAllTimers();

    expect(longHoverTimeoutRef.current).toBeNull();
    expect(setIsExpandedByLongHover).not.toHaveBeenCalled();
    vi.useRealTimers();
  });

  it('starts long-hover expand after the pointer leaves the resize handle onto the card', () => {
    vi.useFakeTimers();
    const setIsExpandedByLongHover = vi.fn();
    const longHoverTimeoutRef: { current: ReturnType<typeof setTimeout> | null } = { current: null };
    const taskRoot = document.createElement('div');
    taskRoot.setAttribute('data-task-id', 'task-1');
    const card = createNoteCardWithOverflow(true);
    const handle = document.createElement('div');
    handle.className = 'task-bar-resize-handle-hit';
    taskRoot.append(card, handle);

    runTaskBarMouseOut({
      cardElementRef: { current: card },
      isCommentCard: true,
      effectiveIsDragging: false,
      eventTarget: handle,
      isDraftTask: false,
      isNarrowForLongHoverExpand: true,
      isResizing: false,
      longHoverTimeoutRef,
      relatedTarget: card,
      setIsExpandedByLongHover,
      taskId: 'task-1',
    });
    vi.runAllTimers();

    expect(setIsExpandedByLongHover).toHaveBeenCalledWith(true);
    vi.useRealTimers();
  });

  it('never starts long-hover expand for a task card: its full title is in the hover passport', () => {
    vi.useFakeTimers();
    const setIsExpandedByLongHover = vi.fn();
    const longHoverTimeoutRef: { current: ReturnType<typeof setTimeout> | null } = { current: null };
    const title = document.createElement('span');
    title.setAttribute('data-task-card-title', '');
    title.setAttribute('data-task-card-title-overflows', 'true');
    const card = document.createElement('div');
    card.appendChild(title);

    runTaskBarMouseEnter({
      cardElementRef: { current: card },
      effectiveIsDragging: false,
      isDraftTask: false,
      isNarrowForLongHoverExpand: true,
      isResizing: false,
      longHoverTimeoutRef,
      setIsExpandedByLongHover,
      taskId: 'task-1',
    });
    vi.runAllTimers();

    expect(longHoverTimeoutRef.current).toBeNull();
    expect(setIsExpandedByLongHover).not.toHaveBeenCalled();
    vi.useRealTimers();
  });
});
