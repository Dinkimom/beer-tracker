import type { AdminTeamRow } from "@/features/admin/adminTeamCatalog";

import Link from "next/link";

import { wrapWithTextTooltip } from "@/components/TextTooltip";
import { useI18n } from "@/contexts/LanguageContext";
import { adminListRow, adminTeamsGrid, badgeMuted } from "@/features/admin/adminUiTokens";

import { AdminTeamListRowActions } from "./AdminTeamListRowActions";

interface AdminTeamListRowProps {
  boardNameFromCatalog: string | undefined;
  boardTitleText: string;
  busy: boolean;
  detailHref: string;
  showRemoveTeam?: boolean;
  team: AdminTeamRow;
  onRemove: () => void;
  onToggleActive: (next: boolean) => void;
}

export function AdminTeamListRow({
  boardNameFromCatalog,
  boardTitleText,
  busy,
  detailHref,
  onRemove,
  onToggleActive,
  showRemoveTeam = true,
  team,
}: AdminTeamListRowProps) {
  const { t } = useI18n();
  const activeTooltip = t("admin.teamsPage.activeTeamTooltip");
  const editLabel = t("admin.teamRow.editTeam", { title: team.title });

  return (
    <li className={`${adminListRow} ${adminTeamsGrid}`}>
      <div className="flex min-w-0 items-center gap-2">
        <Link
          className="cursor-pointer truncate text-sm font-medium text-gray-900 hover:text-blue-600 hover:underline dark:text-gray-100 dark:hover:text-blue-400"
          href={detailHref}
        >
          {team.title}
        </Link>
        {!team.active ? <span className={badgeMuted}>{t("admin.teamRow.badgeOff")}</span> : null}
      </div>
      <p className="truncate font-mono text-xs text-ds-text-muted">{team.tracker_queue_key}</p>
      {wrapWithTextTooltip(
        <p className="truncate text-sm text-gray-700 dark:text-gray-300">
          {boardTitleText}
          <span className="ml-2 font-mono text-xs text-ds-text-muted">#{team.tracker_board_id}</span>
        </p>,
        boardNameFromCatalog ? undefined : t("admin.teamRow.queueUnknownHint")
      )}
      <AdminTeamListRowActions
        activeTooltip={activeTooltip}
        busy={busy}
        detailHref={detailHref}
        editLabel={editLabel}
        showRemoveTeam={showRemoveTeam}
        team={team}
        onRemove={onRemove}
        onToggleActive={onToggleActive}
      />
    </li>
  );
}
