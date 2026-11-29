"use client";

import type { AdminTeamMember, AdminTeamRow } from "@/features/admin/adminTeamCatalog";

import { useConfirmDialog } from "@/components/ConfirmDialog";

import { AdminTeamDetailBreadcrumb } from "./components/AdminTeamDetailBreadcrumb";
import { AdminTeamMembersSection } from "./components/AdminTeamMembersSection";
import { AdminTeamSettingsSection } from "./components/AdminTeamSettingsSection";
import { useAdminTeamDetailPage } from "./hooks/useAdminTeamDetailPage";

interface AdminTeamDetailClientProps {
  initialMembers: AdminTeamMember[];
  initialTeam: AdminTeamRow;
  isOrgAdmin: boolean;
  orgId: string;
}

export function AdminTeamDetailClient({
  initialMembers,
  initialTeam,
  isOrgAdmin,
  orgId,
}: AdminTeamDetailClientProps) {
  const { confirm, DialogComponent } = useConfirmDialog();
  const page = useAdminTeamDetailPage({
    confirmDestructive: confirm,
    initialMembers,
    initialTeam,
    isOrgAdmin,
    orgId,
  });

  return (
    <div className="space-y-6">
      {DialogComponent}
      <AdminTeamDetailBreadcrumb backHref="/admin/teams" editTitle={page.settings.editTitle} initialTeam={initialTeam} />
      <AdminTeamSettingsSection {...page.settings} initialTeam={initialTeam} isOrgAdmin={isOrgAdmin} />
      <AdminTeamMembersSection {...page.members} orgId={orgId} teamId={initialTeam.id} />
    </div>
  );
}
