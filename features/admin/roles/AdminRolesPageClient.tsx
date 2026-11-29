"use client";

import type { RolesTabId } from "./rolesPageConstants";
import type { RoleCatalogEntry } from "@/lib/roles/catalog";

import { useMemo, useState } from "react";

import { pageStack } from "@/features/admin/adminUiTokens";

import { AdminOrganizationRolesPanel } from "./components/AdminOrganizationRolesPanel";
import { AdminRolesPageHeader } from "./components/AdminRolesPageHeader";
import { AdminRolesTabList } from "./components/AdminRolesTabList";
import { AdminSystemRolesPanel } from "./components/AdminSystemRolesPanel";
import { useAdminOrgRoles } from "./hooks/useAdminOrgRoles";

interface AdminRolesPageClientProps {
  organizationId: string;
  roles: RoleCatalogEntry[];
}

export function AdminRolesPageClient({ organizationId, roles }: AdminRolesPageClientProps) {
  const systemRoles = useMemo(() => roles.filter((role) => role.isSystem), [roles]);
  const orgRolesInitial = useMemo(() => roles.filter((role) => !role.isSystem), [roles]);
  const r = useAdminOrgRoles({ organizationId, roles: orgRolesInitial });
  const [activeRolesTab, setActiveRolesTab] = useState<RolesTabId>("organization");

  return (
    <div className={pageStack}>
      <AdminRolesPageHeader />
      <AdminRolesTabList
        activeRolesTab={activeRolesTab}
        orgRolesCount={r.orgRoles.length}
        systemRolesCount={systemRoles.length}
        onTabChange={setActiveRolesTab}
      />
      <AdminSystemRolesPanel hidden={activeRolesTab !== "system"} systemRoles={systemRoles} />
      <AdminOrganizationRolesPanel
        form={r.form}
        hidden={activeRolesTab !== "organization"}
        orgRoles={r.orgRoles}
        table={r.table}
      />
    </div>
  );
}
