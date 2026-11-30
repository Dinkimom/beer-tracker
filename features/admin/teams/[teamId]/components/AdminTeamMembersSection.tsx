'use client';

import type { AdminTeamMemberAddFormState } from "./AdminTeamMembersAddForm";
import type { CustomSelectOption } from "@/components/CustomSelect";
import type { AdminTeamMember } from "@/features/admin/adminTeamCatalog";

import { useCallback, useState } from "react";

import { Button } from "@/components/Button";
import { Icon } from "@/components/Icon";
import { Modal } from "@/components/Modal";
import { ModalFormActions } from "@/components/ModalFormActions";
import { useI18n } from "@/contexts/LanguageContext";
import { adminListBox, adminListShell, adminTeamRosterTableHeader, muted } from "@/features/admin/adminUiTokens";
import { AdminSection } from "@/features/admin/components/AdminSection";

import { AdminTeamMemberRow } from "./AdminTeamMemberRow";
import { AdminTeamMembersAddForm } from "./AdminTeamMembersAddForm";

interface AdminTeamMembersSectionProps {
  addCanAddMember: boolean;
  /** Поля формы «Добавить участника»: секция только передаёт их в форму. */
  addForm: AdminTeamMemberAddFormState;
  addLoading: boolean;
  memberBusyId: string | null;
  members: AdminTeamMember[];
  orgId: string;
  roleOptions: CustomSelectOption<string>[];
  teamId: string;
  onAddMember: () => Promise<boolean>;
  onRemoveMember: (staffId: string) => void;
  onUpdateMemberRole: (staffId: string, roleSlug: string | null) => void;
}

export function AdminTeamMembersSection({
  addCanAddMember,
  addForm,
  addLoading,
  memberBusyId,
  members,
  onAddMember,
  onRemoveMember,
  onUpdateMemberRole,
  orgId,
  roleOptions,
  teamId,
}: AdminTeamMembersSectionProps) {
  const { t } = useI18n();
  const [addOpen, setAddOpen] = useState(false);
  const closeAdd = useCallback(() => setAddOpen(false), []);
  const modalTitle =
    addForm.addSource === "tracker"
      ? t("admin.teamMembers.addCreateTitle")
      : t("admin.teamMembers.addFromRegistryTitle");
  const modalDescription =
    addForm.addSource === "tracker"
      ? t("admin.teamMembers.addCreateHint")
      : t("admin.teamMembers.addFromRegistryHint");

  return (
    <AdminSection
      actions={
        <Button className="h-8" size="sm" type="button" variant="primary" onClick={() => setAddOpen(true)}>
          <Icon className="h-4 w-4 shrink-0" name="plus" />
          {t("admin.teamMembers.addOpenButton")}
        </Button>
      }
      count={members.length}
      title={t("admin.teamMembers.title")}
    >
      {members.length === 0 ? (
        <p className={muted}>{t("admin.teamMembers.noMembers")}</p>
      ) : (
        <div className={`${adminListBox} !mt-0`}>
          <div className={adminTeamRosterTableHeader} role="presentation">
            <span>{t("admin.teamMembers.tableStaff")}</span>
            <span className="min-w-0 leading-snug">{t("admin.teamMembers.tableTeamRole")}</span>
            <span className="sr-only">{t("admin.teamMembers.deleteSr")}</span>
          </div>
          <ul className={adminListShell}>
            {members.map((m) => (
              <AdminTeamMemberRow
                key={m.staff_id}
                busy={memberBusyId === m.staff_id}
                member={m}
                roleOptions={roleOptions}
                onRemove={onRemoveMember}
                onRoleChange={onUpdateMemberRole}
              />
            ))}
          </ul>
        </div>
      )}
      <Modal
        busy={addLoading}
        className="max-w-lg"
        description={modalDescription}
        footer={
          <ModalFormActions
            busy={addLoading}
            busyLabel={t("admin.teamMembers.addLoading")}
            disabled={!addCanAddMember}
            submitLabel={t("admin.teamMembers.addSubmit")}
            onCancel={closeAdd}
            onSubmit={async () => {
              const ok = await onAddMember();
              if (ok) closeAdd();
            }}
          />
        }
        open={addOpen}
        title={modalTitle}
        onClose={closeAdd}
      >
        <AdminTeamMembersAddForm form={addForm} orgId={orgId} teamId={teamId} />
      </Modal>
    </AdminSection>
  );
}
