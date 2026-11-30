'use client';

import type { AdminTeamRow } from '@/features/admin/adminTeamCatalog';

import Link from 'next/link';

import { HeaderIconButton } from '@/components/HeaderIconButton';
import { Icon } from '@/components/Icon';
import { TextTooltip } from '@/components/TextTooltip';
import { useI18n } from '@/contexts/LanguageContext';

interface AdminTeamListRowActionsProps {
  activeTooltip: string;
  busy: boolean;
  detailHref: string;
  editLabel: string;
  showRemoveTeam: boolean;
  team: AdminTeamRow;
  onRemove: () => void;
  onToggleActive: (next: boolean) => void;
}

export function AdminTeamListRowActions({
  activeTooltip,
  busy,
  detailHref,
  editLabel,
  onRemove,
  onToggleActive,
  showRemoveTeam,
  team,
}: AdminTeamListRowActionsProps) {
  const { t } = useI18n();

  return (
    <div className="flex shrink-0 items-center justify-end gap-1">
      <TextTooltip content={activeTooltip}>
      <div className="mr-2 flex items-center">
        <button
          aria-checked={team.active}
          aria-label={
            (team.active ? t('admin.teamRow.enabledAriaPrefix') : t('admin.teamRow.disabledAriaPrefix')) +
            activeTooltip
          }
          className={`relative inline-flex h-5 w-9 flex-shrink-0 cursor-pointer items-center rounded-full border-2 border-transparent transition-all duration-200 hover:brightness-95 active:scale-[0.98] focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 focus-visible:ring-offset-white disabled:pointer-events-none dark:focus-visible:ring-offset-gray-900 ${
            team.active ? 'bg-blue-600' : 'bg-gray-200 dark:bg-gray-600'
          } disabled:cursor-not-allowed disabled:opacity-50`}
          disabled={busy}
          role="switch"
          type="button"
          onClick={() => onToggleActive(!team.active)}
        >
          <span
            className={`pointer-events-none inline-block h-4 w-4 rounded-full border border-gray-200 bg-white transition-transform duration-200 dark:border-gray-500 ${
              team.active ? 'translate-x-4' : 'translate-x-0'
            }`}
          />
        </button>
      </div>
      </TextTooltip>
      <TextTooltip content={editLabel}>
        <Link
          aria-label={editLabel}
          className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-md text-ds-text-muted transition-all duration-200 hover:bg-gray-100 hover:text-gray-900 active:scale-[0.98] active:bg-gray-200 dark:hover:bg-white/[0.06] dark:hover:text-gray-100 dark:active:bg-white/10"
          href={detailHref}
        >
          <Icon className="h-4 w-4" name="edit" />
        </Link>
      </TextTooltip>
      {showRemoveTeam ? (
        <HeaderIconButton disabled={busy} title={t('admin.teamRow.delete')} tone="danger" onClick={onRemove}>
          <Icon className="h-4 w-4" name="trash" />
        </HeaderIconButton>
      ) : null}
    </div>
  );
}
