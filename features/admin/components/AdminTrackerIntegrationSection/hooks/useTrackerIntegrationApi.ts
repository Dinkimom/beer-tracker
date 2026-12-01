import type { TrackerConfigShape, TrackerStatusRowMeta } from "../types";
import type { Dispatch, SetStateAction } from "react";

import { useQueryClient } from "@tanstack/react-query";
import { useCallback, useEffect, useRef, useState } from "react";
import toast from "react-hot-toast";

import { useI18n } from "@/contexts/LanguageContext";
import { resetPlannerPaletteQueryCaches } from "@/features/task/hooks/useTasks";
import {
  fetchAdminTrackerIntegration,
  fetchAdminTrackerMetadataAll,
  fetchAdminTrackerPlatformFieldValues,
  saveAdminTrackerIntegration,
} from "@/lib/api/admin/tracker";
import { readApiErrorMessage } from "@/lib/api/readApiError";
import { intlLocaleFor } from '@/lib/i18n/model';

import { parseTrackerStatusRowsMeta } from "./useTrackerIntegrationApiHelpers";

interface TrackerMetadataFieldRow {
  display?: string;
  id: string;
  key?: string;
  name?: string;
  options?: string[];
  schemaType?: string;
}

export function useTrackerIntegrationLoadSave(options: {
  applyLoadedConfig: (cfg: TrackerConfigShape | undefined) => void;
  onAfterIntegrationLoad?: () => void;
  onSaveSuccess?: (data: {
    config?: { configRevision?: number };
  }) => void;
  organizationId: string;
}) {
  const {
    applyLoadedConfig,
    onAfterIntegrationLoad,
    onSaveSuccess,
    organizationId,
  } = options;
  const { t } = useI18n();
  const queryClient = useQueryClient();
  // Загрузка стартует при монтировании: до её конца форма стоит на значениях по умолчанию, и правку,
  // сделанную в это время, затёр бы пришедший конфиг.
  const [loading, setLoading] = useState(Boolean(organizationId));
  const [configLoaded, setConfigLoaded] = useState(false);
  const [saving, setSaving] = useState(false);

  const onAfterIntegrationLoadRef = useRef(onAfterIntegrationLoad);
  onAfterIntegrationLoadRef.current = onAfterIntegrationLoad;
  const onSaveSuccessRef = useRef(onSaveSuccess);
  onSaveSuccessRef.current = onSaveSuccess;

  const load = useCallback(async () => {
    if (!organizationId) return;
    setLoading(true);
    try {
      const data = await fetchAdminTrackerIntegration(organizationId);
      applyLoadedConfig(data.config);
      onAfterIntegrationLoadRef.current?.();
    } catch (error) {
      toast.error(readApiErrorMessage(error, t("admin.plannerIntegration.loadFailed")));
    } finally {
      setLoading(false);
      setConfigLoaded(true);
    }
  }, [applyLoadedConfig, organizationId, t]);

  const saveTrackerIntegration = useCallback(
    async (draftConfig: TrackerConfigShape) => {
      if (!organizationId) return;
      setSaving(true);
      try {
        const data = await saveAdminTrackerIntegration(organizationId, draftConfig);
        onSaveSuccessRef.current?.(data);
        toast.success(t("admin.plannerIntegration.saved"));
        resetPlannerPaletteQueryCaches(queryClient, organizationId);
        await load();
      } catch (error) {
        toast.error(readApiErrorMessage(error, t("admin.plannerIntegration.saveFailed")));
      } finally {
        setSaving(false);
      }
    },
    [load, organizationId, queryClient, t],
  );

  return {
    /** Первая загрузка конфига завершилась (успешно или с ошибкой) — форму можно править. */
    configLoaded,
    load,
    loading,
    saveTrackerIntegration,
    saving,
  };
}

export function useTrackerMetadataLoad(options: {
  organizationId: string;
  setFieldRows: Dispatch<SetStateAction<TrackerMetadataFieldRow[]>>;
  setTrackerStatusesList: Dispatch<SetStateAction<TrackerStatusRowMeta[]>>;
}) {
  const { organizationId, setFieldRows, setTrackerStatusesList } = options;
  const { language, t } = useI18n();
  const sortLocale = intlLocaleFor(language);
  const [metaLoading, setMetaLoading] = useState(false);

  const loadMetadata = useCallback(
    async (opts?: { refresh?: boolean; silent?: boolean }) => {
      if (!organizationId) return;
      setMetaLoading(true);
      try {
        const data = await fetchAdminTrackerMetadataAll(organizationId, {
          refresh: opts?.refresh === true,
        });
        const fields = data.fields ?? [];
        const statuses = (data.statuses ?? []) as Array<{
          display?: string;
          id?: string;
          key?: string;
          statusType?: { key?: string };
        }>;
        setFieldRows(fields);
        const statusRowsMeta = parseTrackerStatusRowsMeta(statuses);
        statusRowsMeta.sort((a, b) =>
          a.key.localeCompare(b.key, sortLocale),
        );
        setTrackerStatusesList(statusRowsMeta);
        if (!opts?.silent) {
          toast.success(
            t("admin.plannerIntegration.loadMetaSuccess", {
              fields: fields.length,
              statuses: statuses.length,
            }),
          );
        }
      } catch (error) {
        toast.error(readApiErrorMessage(error, t("admin.plannerIntegration.loadMetaFailed")));
      } finally {
        setMetaLoading(false);
      }
    },
    [organizationId, setFieldRows, setTrackerStatusesList, sortLocale, t],
  );

  return { loadMetadata, metaLoading };
}

export function useTrackerPlatformFieldValues(
  organizationId: string,
  platformFieldId: string,
) {
  const trimmedFieldId = platformFieldId.trim();
  const fetchEnabled = Boolean(organizationId && trimmedFieldId);
  const [loadedFieldValues, setLoadedFieldValues] = useState<{
    fieldId: string;
    values: string[];
  } | null>(null);

  useEffect(() => {
    if (!fetchEnabled) {
      return;
    }
    let cancelled = false;

    async function loadPlatformFieldValues() {
      const values = await fetchAdminTrackerPlatformFieldValues(organizationId, trimmedFieldId);
      if (!cancelled) {
        setLoadedFieldValues({ fieldId: trimmedFieldId, values });
      }
    }

    void loadPlatformFieldValues();
    return () => {
      cancelled = true;
    };
  }, [fetchEnabled, organizationId, trimmedFieldId]);

  const valuesReady = loadedFieldValues?.fieldId === trimmedFieldId;
  return {
    platformFieldValues: fetchEnabled && valuesReady ? loadedFieldValues.values : [],
    platformFieldValuesLoading: fetchEnabled && !valuesReady,
  };
}
