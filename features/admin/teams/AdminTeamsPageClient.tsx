"use client";

import type { AdminTeamRow } from "@/features/admin/adminTeamCatalog";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useId, useState } from "react";

import { Button } from "@/components/Button";
import { useConfirmDialog } from "@/components/ConfirmDialog";
import { Icon } from "@/components/Icon";
import { Modal } from "@/components/Modal";
import { ModalFormActions } from "@/components/ModalFormActions";
import { useIssueTrackerProviderKind } from "@/contexts/IssueTrackerProviderKindContext";
import { useI18n } from "@/contexts/LanguageContext";
import { pageStack } from "@/features/admin/adminUiTokens";
import { AdminPageHeader } from "@/features/admin/components/AdminPageHeader";
import { translateIssueTrackerProviderMessage } from "@/lib/issueTrackerProvider/issueTrackerUi";

import { AdminNewTeamFormSection } from "./components/AdminNewTeamFormSection";
import { AdminTeamsListRefreshTeamsButton } from "./components/AdminTeamsListRefreshTeamsButton";
import { AdminTeamsListSection } from "./components/AdminTeamsListSection";
import { useAdminTeamsPage } from "./hooks/useAdminTeamsPage";

interface AdminTeamsPageClientProps {
  initialTeams: AdminTeamRow[];
  isOrgAdmin: boolean;
  orgId: string;
}

export function AdminTeamsPageClient({ initialTeams, isOrgAdmin, orgId }: AdminTeamsPageClientProps) {
  const { t } = useI18n();
  const issueTrackerProviderKind = useIssueTrackerProviderKind();
  const router = useRouter();
  const { confirm, DialogComponent } = useConfirmDialog();
  const page = useAdminTeamsPage({ confirmDestructive: confirm, initialTeams, isOrgAdmin, orgId });
  const [createOpen, setCreateOpen] = useState(false);
  const formId = useId();
  const closeCreate = useCallback(() => setCreateOpen(false), []);

  useEffect(() => {
    if (!isOrgAdmin || page.gate.loading || page.gate.ready) return;
    router.replace("/admin/tracker");
  }, [isOrgAdmin, page.gate.loading, page.gate.ready, router]);

  if (isOrgAdmin && (page.gate.loading || !page.gate.ready)) {
    return (
      <div className="flex min-h-[200px] flex-col items-center justify-center gap-2 text-sm text-ds-text-muted">
        {page.gate.loading
          ? t("admin.common.loading")
          : translateIssueTrackerProviderMessage(
              t,
              issueTrackerProviderKind,
              "admin.common.redirectingToTrackerSettings",
            )}
      </div>
    );
  }

  return (
    <div className={pageStack}>
      {DialogComponent}
      <AdminPageHeader
        actions={
          <>
            {isOrgAdmin ? (
              <Button className="h-8" size="sm" type="button" variant="primary" onClick={() => setCreateOpen(true)}>
                <Icon className="h-4 w-4 shrink-0" name="plus" />
                {t("admin.newTeamForm.openButton")}
              </Button>
            ) : null}
            <AdminTeamsListRefreshTeamsButton
              loadTeams={page.refresh}
              orgId={orgId}
              teamsLoading={page.list.teamsLoading || page.list.catalogLoading}
            />
          </>
        }
        description={
          isOrgAdmin ? t("admin.teamsList.subtitleOrgAdmin") : t("admin.teamsList.subtitleTeamLead")
        }
        title={t("admin.teamsList.title")}
        titleId="admin-teams-heading"
      />
      <AdminTeamsListSection {...page.list} isOrgAdmin={isOrgAdmin} />

      {isOrgAdmin ? (
        <Modal
          busy={page.teamFormSubmitting}
          className="max-w-2xl"
          description={t("admin.newTeamForm.subtitle")}
          footer={
            <ModalFormActions
              busy={page.teamFormSubmitting}
              busyLabel={t("admin.newTeamForm.submitSaving")}
              disabled={!orgId || page.list.catalogLoading}
              formId={formId}
              submitLabel={t("admin.newTeamForm.submit")}
              onCancel={closeCreate}
            />
          }
          open={createOpen}
          title={t("admin.newTeamForm.title")}
          onClose={closeCreate}
        >
          <AdminNewTeamFormSection
            {...page.newTeamForm}
            formId={formId}
            submitNewTeam={async (event) => {
              const ok = await page.newTeamForm.submitNewTeam(event);
              if (ok) closeCreate();
              return ok;
            }}
          />
        </Modal>
      ) : null}
    </div>
  );
}
