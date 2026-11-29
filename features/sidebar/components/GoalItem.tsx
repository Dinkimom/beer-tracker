'use client';

import type { ChecklistItem } from '@/types/tracker';

import { GoalItemDisplayPanel } from './GoalItemDisplayPanel';
import { goalItemDisplayText, goalItemDisplayTextClassName } from './goalItemDisplayPanelHelpers';
import { GoalItemEditingPanel } from './GoalItemEditingPanel';

/** Правка и удаление цели; `canEdit: false` — текст и кнопки неактивны (чужая правка, черновик агента). */
export interface GoalItemActions {
  canEdit: boolean;
  onDelete: () => void;
  onStartEdit: () => void;
}

/** Идёт правка текста этой цели. */
export interface GoalItemEditing {
  text: string;
  onCancel: () => void;
  onChange: (text: string) => void;
  onSave: () => void;
}

interface GoalItemProps {
  /** Нет — цель только отмечается (ретро, завершение спринта). */
  actions?: GoalItemActions;
  dimmed?: boolean;
  /** Есть — вместо текста поле ввода. */
  editing?: GoalItemEditing;
  index?: number;
  isUpdating: boolean;
  item: ChecklistItem;
  onCheckboxChange?: (checked: boolean) => void;
}

/** Цель спринта в списке: флажок и текст; в режиме правки — поле ввода. */
export function GoalItem({ actions, dimmed = false, editing, index, isUpdating, item, onCheckboxChange }: GoalItemProps) {
  const editingContainerClass = editing ? 'rounded-lg bg-black/[0.05] p-3 -mx-0 dark:bg-white/[0.06]' : '';
  const updatingClass = isUpdating ? 'opacity-50' : '';
  const dimmedClass = dimmed ? 'opacity-65' : '';

  // Слева — флажок. У новой цели отмечать нечего: место остаётся пустым, чтобы текст не прыгал.
  let lead: React.ReactNode = null;
  if (item.id.startsWith('new-')) {
    lead = <div className="w-4 h-4 flex-shrink-0" style={{ marginTop: 2 }} />;
  } else if (onCheckboxChange) {
    lead = (
      <input
        aria-label={item.text}
        checked={item.checked}
        className="w-4 h-4 accent-blue-600 dark:accent-blue-500 bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-500 rounded flex-shrink-0 cursor-pointer disabled:cursor-not-allowed"
        disabled={isUpdating || dimmed}
        style={{ marginTop: 2 }}
        type="checkbox"
        onChange={(e) => onCheckboxChange(e.target.checked)}
      />
    );
  }

  let body: React.ReactNode;
  if (editing) {
    body = <GoalItemEditingPanel editing={editing} />;
  } else if (actions) {
    body = <GoalItemDisplayPanel actions={actions} index={index} isUpdating={isUpdating} item={item} />;
  } else {
    body = <span className={goalItemDisplayTextClassName(item, false)}>{goalItemDisplayText(index, item.text)}</span>;
  }

  return (
    <div
      className={`group flex items-start gap-2 py-2 px-0 rounded ${editingContainerClass} ${updatingClass} ${dimmedClass}`}
    >
      {editing ? null : lead}
      {body}
    </div>
  );
}
