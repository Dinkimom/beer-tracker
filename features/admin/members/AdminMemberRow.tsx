import type { RegistryEmployeeDirectoryRow } from '@/lib/organizations/organizationMembersRepository';

import { Avatar } from '@/components/Avatar';
import { HeaderIconButton } from '@/components/HeaderIconButton';
import { Icon } from '@/components/Icon';
import { useI18n } from '@/contexts/LanguageContext';
import { adminListRow, adminMembersGrid } from '@/features/admin/adminUiTokens';
import { memberDisplayName, memberInitials } from '@/features/admin/members/adminMemberDisplay';
import { AdminMemberOrgRoleSelect } from '@/features/admin/members/AdminMemberOrgRoleSelect';
import { REGISTRY_UUID_STRING_RE } from '@/lib/registryUuidString';

interface AdminMemberRowProps {
  busy: boolean;
  canChangeOrgRole: boolean;
  canDelete: boolean;
  row: RegistryEmployeeDirectoryRow;
  onDelete: () => void;
  onEdit: () => void;
  onOrgRoleChange: (orgRole: 'member' | 'org_admin') => void;
}

export function AdminMemberRow({
  busy,
  canChangeOrgRole,
  canDelete,
  onDelete,
  onEdit,
  onOrgRoleChange,
  row,
}: AdminMemberRowProps) {
  const { t } = useI18n();
  const name = memberDisplayName(row);
  // Под именем — почта; id профиля трекера показываем, только когда это логин, а не UUID.
  const trackerId = row.tracker_id?.trim() ?? '';
  const secondary = row.email?.trim() || (REGISTRY_UUID_STRING_RE.test(trackerId) ? '' : trackerId);
  const teamsLine =
    row.teams.length > 0 ? row.teams.map((team) => team.team_title).join(', ') : '—';

  return (
    <li className={`${adminListRow} ${adminMembersGrid}`}>
      <div className="flex min-w-0 items-center gap-3">
        <Avatar avatarUrl={row.avatar_link} initials={memberInitials(row)} size="md" title={name} />
        <div className="min-w-0">
          <p className="truncate text-sm font-medium text-gray-900 dark:text-gray-100">{name}</p>
          {secondary ? <p className="truncate text-xs text-ds-text-muted">{secondary}</p> : null}
        </div>
      </div>
      <p className="truncate text-sm text-gray-700 dark:text-gray-300">
        <span className="md:hidden">{t('admin.membersPage.teamsLine', { teams: teamsLine })}</span>
        <span className="hidden md:inline">{teamsLine}</span>
      </p>
      <AdminMemberOrgRoleSelect
        busy={busy}
        canChange={canChangeOrgRole}
        isOrgAdmin={row.is_org_admin}
        subjectName={name}
        onChange={onOrgRoleChange}
      />
      <div className="flex items-center justify-end gap-1">
        <HeaderIconButton
          aria-label={t('admin.membersPage.editAria', { name })}
          disabled={busy}
          title={t('admin.membersPage.edit')}
          onClick={onEdit}
        >
          <Icon className="h-4 w-4" name="edit" />
        </HeaderIconButton>
        <HeaderIconButton
          aria-label={t('admin.membersPage.deleteAria', { name })}
          disabled={busy || !canDelete}
          title={canDelete ? t('common.delete') : t('admin.membersPage.cannotDeleteSelfTitle')}
          tone="danger"
          onClick={onDelete}
        >
          <Icon className="h-4 w-4" name="trash" />
        </HeaderIconButton>
      </div>
    </li>
  );
}
