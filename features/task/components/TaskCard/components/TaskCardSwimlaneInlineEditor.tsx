'use client';

import type { TaskCardSlotItemContext } from '@/features/task/components/TaskCard/slots/taskCardSlotItemContext';
import type { ResolvedTaskCardSlotItem } from '@/lib/taskCard/taskCardSlots';
import type { Task } from '@/types';
import type { KeyboardEvent } from 'react';

import { TaskCardSlotItems } from '../slots/TaskCardSlotItems';

interface TaskCardSwimlaneInlineEditorProps {
  inlineTitleEditor: {
    placeholder?: string;
    value: string;
    onCancel?: () => void;
    onChange: (value: string) => void;
    onSubmit?: () => void;
  };
  slotContext?: TaskCardSlotItemContext;
  task: Task;
  /** Размер, интерлиньяж и цвет текста карточки. */
  textClassName: string;
  titleInputRef: React.RefObject<HTMLTextAreaElement | null>;
  titleLeadItems?: readonly ResolvedTaskCardSlotItem[];
  onTitleChange: (value: string, selection: { end: number; start: number }) => void;
}

export function handleInlineNoteEditorKeyDown(input: {
  event: KeyboardEvent<HTMLTextAreaElement>;
  mentionKeyHandled: boolean;
  onCancel?: () => void;
  onSubmit?: () => void;
}): void {
  input.event.stopPropagation();
  if (input.mentionKeyHandled) {
    return;
  }
  if (input.event.key === 'Escape') {
    input.event.preventDefault();
    input.onCancel?.();
    return;
  }
  if (input.event.key === 'Enter' && (input.event.metaKey || input.event.ctrlKey)) {
    input.event.preventDefault();
    input.onSubmit?.();
  }
}

/** Название задачи-черновика на дорожке: поле ввода под ведущими слотами карточки. Заметку правит `StickyNoteRichEditor`. */
export function TaskCardSwimlaneInlineEditor({
  inlineTitleEditor,
  onTitleChange,
  slotContext,
  task,
  textClassName,
  titleInputRef,
  titleLeadItems = [],
}: TaskCardSwimlaneInlineEditorProps) {
  return (
    <div className={`${textClassName} flex min-h-0 w-full flex-col`}>
      {titleLeadItems.length > 0 && slotContext ? (
        <div className="mb-0.5 shrink-0">
          <TaskCardSlotItems context={slotContext} items={titleLeadItems} task={task} />
        </div>
      ) : null}
      <textarea
        ref={titleInputRef}
        aria-label={inlineTitleEditor.placeholder}
        className={`pointer-events-auto block w-full min-w-0 resize-none overflow-y-auto bg-transparent font-bold outline-none ${textClassName}`}
        placeholder={inlineTitleEditor.placeholder}
        rows={1}
        value={inlineTitleEditor.value}
        onChange={(event) => {
          const caret = event.target.selectionStart ?? event.target.value.length;
          onTitleChange(event.target.value, {
            start: caret,
            end: event.target.selectionEnd ?? caret,
          });
        }}
        onKeyDown={(event) => {
          handleInlineNoteEditorKeyDown({
            event,
            mentionKeyHandled: false,
            onCancel: inlineTitleEditor.onCancel,
            onSubmit: inlineTitleEditor.onSubmit,
          });
        }}
        onKeyUp={(event) => event.stopPropagation()}
        onMouseDown={(event) => event.stopPropagation()}
        onPointerDown={(event) => event.stopPropagation()}
      />
    </div>
  );
}
