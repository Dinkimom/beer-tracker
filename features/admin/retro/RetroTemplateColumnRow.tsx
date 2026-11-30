'use client';

import type { RetroColumn } from '@/lib/retro/retroBoardShared';

import { Icon } from '@/components/Icon';
import { Input } from '@/components/Input';
import { useI18n } from '@/contexts/LanguageContext';
import { retroColumnTitle } from '@/features/retro/components/retroUi';

interface RetroTemplateColumnRowProps {
  canDelete: boolean;
  canMoveDown: boolean;
  canMoveUp: boolean;
  column: RetroColumn;
  onDelete: () => void;
  onMove: (direction: -1 | 1) => void;
  onRename: (title: string) => void;
}

export function RetroTemplateColumnRow({
  canDelete,
  canMoveDown,
  canMoveUp,
  column,
  onDelete,
  onMove,
  onRename,
}: RetroTemplateColumnRowProps) {
  const { t } = useI18n();
  const presetName = retroColumnTitle({ ...column, title: '' }, t);
  const shownTitle = column.title.trim() ? column.title : presetName;

  function commitTitle(next: string) {
    onRename(next.trim() === presetName ? '' : next);
  }

  return (
    <li className="flex items-center gap-1 px-3 py-2">
      <Input
        aria-label={t('admin.retroTemplate.columnName')}
        className="min-w-0 flex-1"
        size="sm"
        value={shownTitle}
        onChange={(event) => commitTitle(event.target.value)}
      />
      <button
        aria-label={t('admin.retroTemplate.moveUp')}
        className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-md text-ds-text-muted transition-all duration-200 hover:bg-gray-100 active:scale-[0.98] active:bg-gray-200 disabled:pointer-events-none disabled:opacity-30 dark:hover:bg-white/[0.06] dark:active:bg-white/10"
        disabled={!canMoveUp}
        type="button"
        onClick={() => onMove(-1)}
      >
        <Icon className="h-4 w-4" name="chevron-up" />
      </button>
      <button
        aria-label={t('admin.retroTemplate.moveDown')}
        className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-md text-ds-text-muted transition-all duration-200 hover:bg-gray-100 active:scale-[0.98] active:bg-gray-200 disabled:pointer-events-none disabled:opacity-30 dark:hover:bg-white/[0.06] dark:active:bg-white/10"
        disabled={!canMoveDown}
        type="button"
        onClick={() => onMove(1)}
      >
        <Icon className="h-4 w-4" name="chevron-down" />
      </button>
      <button
        aria-label={t('admin.retroTemplate.deleteColumn')}
        className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-md text-ds-text-muted transition-all duration-200 hover:bg-gray-100 active:scale-[0.98] active:bg-gray-200 disabled:pointer-events-none disabled:opacity-30 dark:hover:bg-white/[0.06] dark:active:bg-white/10"
        disabled={!canDelete}
        type="button"
        onClick={onDelete}
      >
        <Icon className="h-4 w-4" name="trash" />
      </button>
    </li>
  );
}
