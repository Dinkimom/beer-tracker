import type { DomainRole, Platform, RoleCatalogEntry } from "@/lib/roles/catalog";

import { useMemo } from "react";

import { HeaderIconButton } from "@/components/HeaderIconButton";
import { Icon } from "@/components/Icon";
import { useI18n } from "@/contexts/LanguageContext";

import { domainRoleOptions, formatPlatforms } from "../rolesPageConstants";

import { OrganizationRoleTableRowDeleteConfirm } from "./OrganizationRoleTableRowDeleteConfirm";
import { OrganizationRoleTableRowEdit } from "./OrganizationRoleTableRowEdit";

export interface OrganizationRoleTableRowProps {
  deleteBusy: boolean;
  deletingSlug: string | null;
  editBusy: boolean;
  editDomainRole: DomainRole;
  editingSlug: string | null;
  editPlatforms: Platform[];
  editTitle: string;
  r: RoleCatalogEntry;
  beginEdit: (r: RoleCatalogEntry) => void;
  cancelDelete: () => void;
  cancelEdit: () => void;
  confirmDelete: (slug: string) => Promise<void>;
  setEditDomainRoleSafe: (v: DomainRole) => void;
  setEditTitle: (v: string) => void;
  startDelete: (slug: string) => void;
  submitEdit: (slug: string) => Promise<void>;
  toggleEditPlatform: (p: Platform) => void;
}

export function OrganizationRoleTableRow({
  beginEdit,
  cancelDelete,
  cancelEdit,
  confirmDelete,
  deleteBusy,
  deletingSlug,
  editBusy,
  editDomainRole,
  editingSlug,
  editPlatforms,
  editTitle,
  r,
  setEditDomainRoleSafe,
  setEditTitle,
  startDelete,
  submitEdit,
  toggleEditPlatform,
}: OrganizationRoleTableRowProps) {
  const { has, t } = useI18n();
  const domainOptions = useMemo(() => domainRoleOptions(t), [t]);

  if (editingSlug === r.slug) {
    return (
      <OrganizationRoleTableRowEdit
        cancelEdit={cancelEdit}
        domainOptions={domainOptions}
        editBusy={editBusy}
        editDomainRole={editDomainRole}
        editPlatforms={editPlatforms}
        editTitle={editTitle}
        setEditDomainRoleSafe={setEditDomainRoleSafe}
        setEditTitle={setEditTitle}
        slug={r.slug}
        submitEdit={submitEdit}
        toggleEditPlatform={toggleEditPlatform}
      />
    );
  }

  if (deletingSlug === r.slug) {
    return (
      <OrganizationRoleTableRowDeleteConfirm
        cancelDelete={cancelDelete}
        confirmDelete={confirmDelete}
        deleteBusy={deleteBusy}
        slug={r.slug}
        title={r.title}
      />
    );
  }

  return (
    <tr>
      <td className="px-4 py-2 font-medium text-gray-900 dark:text-gray-100">{r.title}</td>
      <td className="px-4 py-2">
        <code className="rounded bg-gray-100 px-1.5 py-0.5 font-mono text-xs text-gray-700 dark:bg-gray-700 dark:text-gray-300">
          {r.slug}
        </code>
      </td>
      <td className="px-4 py-2 text-gray-600 dark:text-gray-400">
        {has(`admin.rolesPage.domain.${r.domainRole}`)
          ? t(`admin.rolesPage.domain.${r.domainRole}`)
          : r.domainRole}
      </td>
      <td className="px-4 py-2 text-gray-600 dark:text-gray-400">
        {formatPlatforms(r.platforms, t)}
      </td>
      <td className="w-px whitespace-nowrap px-4 py-2 text-right align-middle">
        <div className="flex justify-end gap-1">
          <HeaderIconButton
            aria-label={t("admin.rolesPage.editAria", { title: r.title })}
            title={t("admin.rolesPage.edit")}
            onClick={() => beginEdit(r)}
          >
            <Icon className="h-4 w-4" name="edit" />
          </HeaderIconButton>
          <HeaderIconButton
            aria-label={t("admin.rolesPage.deleteAria", { title: r.title })}
            title={t("admin.rolesPage.delete")}
            tone="danger"
            onClick={() => startDelete(r.slug)}
          >
            <Icon className="h-4 w-4" name="trash" />
          </HeaderIconButton>
        </div>
      </td>
    </tr>
  );
}
