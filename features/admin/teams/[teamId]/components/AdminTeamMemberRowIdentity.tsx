'use client';

import type { AdminTeamMember } from '@/features/admin/adminTeamCatalog';

import { Avatar } from '@/components/Avatar';
import { TextTooltip } from '@/components/TextTooltip';
import { REGISTRY_UUID_STRING_RE } from '@/lib/registryUuidString';
import { getInitials } from '@/utils/displayUtils';

export function AdminTeamMemberRowIdentity({
  member,
  showPlannerHint,
  t,
}: {
  member: AdminTeamMember;
  showPlannerHint: boolean;
  t: (key: string) => string;
}) {
  const trackerId = member.staff_tracker_user_id?.trim() || '';
  // Под именем — почта; id профиля трекера показываем, только когда это логин, а не UUID.
  const secondary = member.staff_email?.trim() || (REGISTRY_UUID_STRING_RE.test(trackerId) ? '' : trackerId);
  const displayName =
    member.staff_display_name?.trim() || trackerId || t('admin.teamMemberRow.unnamed');

  return (
    <div className="flex min-w-0 items-center gap-3">
      <Avatar
        avatarUrl={member.staff_avatar_url}
        initials={getInitials(displayName)}
        size="lg"
        title={displayName}
      />
      <div className="min-w-0 flex-1 space-y-0.5">
        <p className="truncate text-sm font-medium text-gray-900 dark:text-gray-100">
          {member.staff_display_name?.trim() || displayName}
        </p>
        {secondary ? <p className="truncate text-xs text-ds-text-muted">{secondary}</p> : null}
        {showPlannerHint ? (
          <TextTooltip content={t('admin.teamMemberRow.noPlannerAccessTitle')}>
            <p className="line-clamp-2 text-[11px] leading-snug text-amber-800 dark:text-amber-200/90">
              {t('admin.teamMemberRow.noPlannerAccess')}
            </p>
          </TextTooltip>
        ) : null}
      </div>
    </div>
  );
}
