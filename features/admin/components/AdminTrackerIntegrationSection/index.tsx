"use client";

import { useEffect, useMemo, useState } from "react";
import toast from "react-hot-toast";

import { useI18n } from "@/contexts/LanguageContext";
import {
  cardBody,
  cardHeader,
  cardShell,
  muted,
  subTabBtnActive,
  subTabBtnBase,
  subTabBtnIdle,
  subTabList,
} from "@/features/admin/adminUiTokens";

import { AdminTrackerIntegrationFooter } from "./components/AdminTrackerIntegrationFooter";
import { AdminTrackerIntegrationProcessSetupPanel } from "./components/AdminTrackerIntegrationProcessSetupPanel";
import { TrackerStatusMappingPanel } from "./components/TrackerStatusMappingPanel";
import { integrationSubtabs } from "./constants";
import {
  useTrackerIntegrationLoadSave,
  useTrackerMetadataLoad,
} from "./hooks/useTrackerIntegrationApi";
import {
  type TrackerIntegrationFieldRow,
  useTrackerIntegrationFormState,
} from "./hooks/useTrackerIntegrationFormState";
import { useTrackerMetadataPolling } from "./hooks/useTrackerMetadataPolling";
import { useUnsavedIntegrationLeaveGuard } from "./hooks/useUnsavedIntegrationLeaveGuard";
import { nextPaletteMap } from "./trackerIntegrationFormModel";
import { type TrackerStatusRowMeta } from "./types";

interface AdminTrackerIntegrationSectionProps {
  organizationId: string;
}

export function AdminTrackerIntegrationSection({
  organizationId,
}: AdminTrackerIntegrationSectionProps) {
  const { t } = useI18n();
  const integrationTabs = useMemo(() => integrationSubtabs(t), [t]);

  const [fieldRows, setFieldRows] = useState<TrackerIntegrationFieldRow[]>([]);
  const [trackerStatusesList, setTrackerStatusesList] = useState<
    TrackerStatusRowMeta[]
  >([]);

  const { loadMetadata, metaLoading } = useTrackerMetadataLoad({
    organizationId,
    setFieldRows,
    setTrackerStatusesList,
  });

  const form = useTrackerIntegrationFormState({
    fieldRows,
    organizationId,
    trackerStatusesList,
  });

  const { configLoaded, load, loading, saveTrackerIntegration, saving } =
    useTrackerIntegrationLoadSave({
      applyLoadedConfig: form.persistence.applyLoadedConfig,
      onAfterIntegrationLoad: form.persistence.bumpIntegrationLoadNonce,
      onSaveSuccess: form.persistence.applySaveSuccessRevision,
      organizationId,
    });

  useEffect(() => {
    void load();
  }, [load]);

  useTrackerMetadataPolling(organizationId, loadMetadata);
  const leaveConfirmDialog = useUnsavedIntegrationLeaveGuard(form.persistence.hasUserUnsavedChanges, {
    confirmText: t("admin.plannerIntegration.footer.leaveConfirmAction"),
    message: t("admin.plannerIntegration.footer.leaveConfirm"),
  });

  async function save() {
    if (!organizationId) {
      toast.error(t("admin.plannerIntegration.pickOrganization"));
      return;
    }
    await saveTrackerIntegration(form.persistence.draftConfig);
  }

  async function reloadConfigAndCatalog() {
    await load();
    await loadMetadata({ refresh: true });
  }

  const { persistence, statuses } = form;
  const activeSubtab = form.subtab.active;

  return (
    <section className={`${cardShell} flex flex-col overflow-hidden`}>
      <div className="min-h-0 flex-1">
        <p className={`${cardHeader} max-w-3xl ${muted}`}>{t("admin.plannerIntegration.intro")}</p>
        <div className={`${cardBody} flex-1 space-y-5`}>
        <div
          aria-label={t("admin.plannerIntegration.subtabAria")}
          className={subTabList}
          role="tablist"
        >
          {integrationTabs.map((tab) => (
            <button
              key={tab.id}
              aria-controls={`ti-subtab-panel-${tab.id}`}
              aria-selected={activeSubtab === tab.id}
              className={`${subTabBtnBase} ${activeSubtab === tab.id ? subTabBtnActive : subTabBtnIdle}`}
              id={`ti-subtab-${tab.id}`}
              role="tab"
              type="button"
              onClick={() => form.subtab.setActive(tab.id)}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div
          aria-labelledby={`ti-subtab-${activeSubtab}`}
          className="max-w-3xl"
          id={`ti-subtab-panel-${activeSubtab}`}
          role="tabpanel"
        >
          {configLoaded ? null : (
            <p className={`text-sm ${muted}`} role="status">
              {t("admin.plannerIntegration.configLoading")}
            </p>
          )}

          {configLoaded && activeSubtab === "process-setup" ? (
            <AdminTrackerIntegrationProcessSetupPanel
              fieldRows={fieldRows}
              fields={form.fields}
              platform={form.platform}
              selectOptions={form.selectOptions}
              testing={form.testing}
            />
          ) : null}

          {configLoaded && activeSubtab === "statuses-mapping" ? (
            <TrackerStatusMappingPanel
              getStoredPaletteKey={(k) => statuses.paletteByKey[k] ?? ""}
              isEmpty={statuses.tableRows.length === 0}
              metaLoading={metaLoading}
              mutedClass={muted}
              sections={statuses.rowsByCategory}
              onPaletteChange={(statusKey, next) =>
                statuses.setPaletteByKey((p) => nextPaletteMap(p, statusKey, next))
              }
            />
          ) : null}
        </div>
        </div>
      </div>

      <AdminTrackerIntegrationFooter
        hasUnsavedChanges={persistence.hasUnsavedChanges}
        loading={loading || metaLoading}
        reloadConfirmArmed={form.reload.confirmArmed}
        saving={saving}
        setReloadConfirmArmed={form.reload.setConfirmArmed}
        onReload={() => void reloadConfigAndCatalog()}
        onSave={() => void save()}
      />
      {leaveConfirmDialog}
    </section>
  );
}
