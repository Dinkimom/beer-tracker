import {
  type Dispatch,
  type SetStateAction,
  useCallback,
  useMemo,
  useRef,
  useState,
} from "react";

import { useI18n } from "@/contexts/LanguageContext";
import { intlLocaleFor } from '@/lib/i18n/model';

import {
  cloneConfigWithoutRevision,
  mergeFormIntoConfig,
} from "../trackerIntegrationFormModel";
import {
  type EmbeddedTestingOnlyJoin,
  type EmbeddedTestingOnlyRuleForm,
  type IntegrationSubtabId,
  type PlatformMappingFilter,
  type PlatformValueMapFormRow,
  type TrackerConfigShape,
  type TrackerStatusRowMeta,
} from "../types";

import { useTrackerPlatformFieldValues } from "./useTrackerIntegrationApi";
import {
  remapStatusPaletteKeysToStatusId,
} from "./useTrackerIntegrationApiHelpers";
import { useTrackerIntegrationFormAutoDefaults } from "./useTrackerIntegrationFormAutoDefaults";
import { useTrackerIntegrationFormSelectOptions } from "./useTrackerIntegrationFormSelectOptions";
import {
  hydrateIntegrationFormFromConfig,
  resetIntegrationFormToEmpty,
} from "./useTrackerIntegrationFormStateHelpers";

export interface TrackerIntegrationFieldRow {
  display?: string;
  id: string;
  key?: string;
  name?: string;
  options?: string[];
  schemaType?: string;
}

function withUserEditMark<T>(
  setter: Dispatch<SetStateAction<T>>,
  markUserEdited: () => void,
): Dispatch<SetStateAction<T>> {
  return (value) => {
    markUserEdited();
    setter(value);
  };
}

interface UseTrackerIntegrationFormStateParams {
  fieldRows: TrackerIntegrationFieldRow[];
  organizationId: string;
  trackerStatusesList: TrackerStatusRowMeta[];
}

export function useTrackerIntegrationFormState({
  fieldRows,
  organizationId,
  trackerStatusesList,
}: UseTrackerIntegrationFormStateParams) {
  const { language } = useI18n();
  const sortLocale = intlLocaleFor(language);

  const [configBase, setConfigBase] = useState<TrackerConfigShape>({});
  const [revision, setRevision] = useState<number | null>(null);
  const [platformFieldId, setPlatformFieldId] = useState("");
  const [platformValueMap, setPlatformValueMap] = useState<
    PlatformValueMapFormRow[]
  >([]);

  const [minSp, setMinSp] = useState("");
  const [minTp, setMinTp] = useState("");
  const [integrationLoadNonce, setIntegrationLoadNonce] = useState(0);
  const lastReleaseDefaultsForLoadNonceRef = useRef(-1);
  const [releaseMrFieldId, setReleaseMrFieldId] = useState("");
  const [devAssigneeFieldId, setDevAssigneeFieldId] = useState("");
  const [devEstimateFieldId, setDevEstimateFieldId] = useState("");
  const [qaEngineerFieldId, setQaEngineerFieldId] = useState("");
  const [qaEstimateFieldId, setQaEstimateFieldId] = useState("");
  const [testingFlowMode, setTestingFlowMode] = useState<
    "embedded" | "standalone"
  >("embedded");
  const [zeroDevPositiveQa, setZeroDevPositiveQa] = useState(false);
  const [embeddedTestingOnlyJoins, setEmbeddedTestingOnlyJoins] = useState<
    EmbeddedTestingOnlyJoin[]
  >([]);
  const [embeddedTestingOnlyRules, setEmbeddedTestingOnlyRules] = useState<
    EmbeddedTestingOnlyRuleForm[]
  >([]);
  const [statusPaletteByKey, setStatusPaletteByKey] = useState<
    Record<string, string>
  >({});

  const { platformFieldValues, platformFieldValuesLoading } = useTrackerPlatformFieldValues(
    organizationId,
    platformFieldId,
  );

  const [activeSubtab, setActiveSubtab] =
    useState<IntegrationSubtabId>("process-setup");
  const [platformMappingFilter, setPlatformMappingFilter] =
    useState<PlatformMappingFilter>("all");
  const [reloadConfirmArmed, setReloadConfirmArmed] = useState(false);

  const initialIntegrationSnapshotRef = useRef<{
    hadEmbeddedTestingOnlyExtraRules: boolean;
    hadPlatformField: boolean;
    hadPlatformMap: boolean;
  } | null>(null);

  const {
    allFieldSelectOptions,
    fieldSelectOptions,
    numericFieldSelectOptions,
    platformMappingStats,
    statusRowsByCategory,
    statusTableRows,
    visiblePlatformMappingRows,
  } = useTrackerIntegrationFormSelectOptions({
    configBase,
    fieldRows,
    platformFieldValues,
    platformMappingFilter,
    platformValueMap,
    sortLocale,
    statusPaletteByKey,
    trackerStatusesList,
  });

  const draftConfig = useMemo(
    () =>
      mergeFormIntoConfig(
        { ...configBase },
        {
          devAssigneeFieldId,
          devEstimateFieldId,
          embeddedTestingOnlyJoins,
          embeddedTestingOnlyRules,
          minSp,
          minTp,
          platformFieldId,
          platformValueMap,
          qaEngineerFieldId,
          qaEstimateFieldId,
          releaseMrFieldId,
          statusPaletteByKey: remapStatusPaletteKeysToStatusId(
            statusPaletteByKey,
            trackerStatusesList,
          ),
          testingFlowMode,
          zeroDevPositiveQa,
        },
        fieldRows,
      ),
    [
      configBase,
      devAssigneeFieldId,
      devEstimateFieldId,
      embeddedTestingOnlyJoins,
      embeddedTestingOnlyRules,
      fieldRows,
      minSp,
      minTp,
      platformFieldId,
      platformValueMap,
      qaEngineerFieldId,
      qaEstimateFieldId,
      releaseMrFieldId,
      statusPaletteByKey,
      testingFlowMode,
      trackerStatusesList,
      zeroDevPositiveQa,
    ],
  );

  const hasUnsavedChanges = useMemo(
    () => JSON.stringify(draftConfig) !== JSON.stringify(configBase),
    [configBase, draftConfig],
  );

  /** Автодефолты тоже меняют черновик; уход со страницы блокируют только правки пользователя. */
  const [userEdited, setUserEdited] = useState(false);
  const hasUserUnsavedChanges = userEdited && hasUnsavedChanges;

  const userSetters = useMemo(() => {
    const mark = () => setUserEdited(true);
    return {
      setDevAssigneeFieldId: withUserEditMark(setDevAssigneeFieldId, mark),
      setDevEstimateFieldId: withUserEditMark(setDevEstimateFieldId, mark),
      setEmbeddedTestingOnlyJoins: withUserEditMark(setEmbeddedTestingOnlyJoins, mark),
      setEmbeddedTestingOnlyRules: withUserEditMark(setEmbeddedTestingOnlyRules, mark),
      setPlatformFieldId: withUserEditMark(setPlatformFieldId, mark),
      setPlatformValueMap: withUserEditMark(setPlatformValueMap, mark),
      setQaEngineerFieldId: withUserEditMark(setQaEngineerFieldId, mark),
      setQaEstimateFieldId: withUserEditMark(setQaEstimateFieldId, mark),
      setReleaseMrFieldId: withUserEditMark(setReleaseMrFieldId, mark),
      setStatusPaletteByKey: withUserEditMark(setStatusPaletteByKey, mark),
      setTestingFlowMode: withUserEditMark(setTestingFlowMode, mark),
    };
  }, []);

  const applyLoadedConfig = useCallback(
    (cfg: TrackerConfigShape | undefined) => {
      setUserEdited(false);
      setConfigBase(cloneConfigWithoutRevision(cfg));
      const setters = {
        initialIntegrationSnapshotRef,
        setConfigBase,
        setDevAssigneeFieldId,
        setDevEstimateFieldId,
        setEmbeddedTestingOnlyJoins,
        setEmbeddedTestingOnlyRules,
        setMinSp,
        setMinTp,
        setPlatformFieldId,
        setPlatformValueMap,
        setQaEngineerFieldId,
        setQaEstimateFieldId,
        setReleaseMrFieldId,
        setRevision,
        setStatusPaletteByKey,
        setTestingFlowMode,
        setZeroDevPositiveQa,
      };
      if (!cfg) {
        resetIntegrationFormToEmpty(setters);
        return;
      }
      hydrateIntegrationFormFromConfig(cfg, setters);
    },
    [],
  );

  const bumpIntegrationLoadNonce = useCallback(() => {
    setIntegrationLoadNonce((n) => n + 1);
  }, []);

  const applySaveSuccessRevision = useCallback(
    (data: { config?: { configRevision?: number } }) => {
      const rev = data.config?.configRevision;
      setRevision(typeof rev === "number" ? rev : null);
    },
    [],
  );

  // Автозаполнение пишет сырыми сеттерами: его правки не считаются правками пользователя.
  useTrackerIntegrationFormAutoDefaults({
    catalog: { fieldRows, platformFieldValues, trackerStatusesList },
    load: { initialIntegrationSnapshotRef, integrationLoadNonce, lastReleaseDefaultsForLoadNonceRef, revision },
    setters: {
      setDevAssigneeFieldId,
      setDevEstimateFieldId,
      setEmbeddedTestingOnlyJoins,
      setEmbeddedTestingOnlyRules,
      setPlatformFieldId,
      setPlatformValueMap,
      setQaEngineerFieldId,
      setQaEstimateFieldId,
      setReleaseMrFieldId,
    },
    values: {
      devEstimateFieldId,
      embeddedTestingOnlyJoins,
      embeddedTestingOnlyRules,
      platformFieldId,
      platformValueMap,
      qaEstimateFieldId,
      testingFlowMode,
    },
  });

  // Срезы по потребителю: части формы на вкладках и то, что нужно загрузке и сохранению.
  return {
    /** Сопоставление полей трекера: исполнитель, оценки, QA, merge request. */
    fields: {
      setters: {
        setDevAssigneeFieldId: userSetters.setDevAssigneeFieldId,
        setDevEstimateFieldId: userSetters.setDevEstimateFieldId,
        setQaEngineerFieldId: userSetters.setQaEngineerFieldId,
        setQaEstimateFieldId: userSetters.setQaEstimateFieldId,
        setReleaseMrFieldId: userSetters.setReleaseMrFieldId,
      },
      values: { devAssigneeFieldId, devEstimateFieldId, qaEngineerFieldId, qaEstimateFieldId, releaseMrFieldId },
    },
    /** Загрузка и сохранение конфига, несохранённые правки. */
    persistence: {
      applyLoadedConfig,
      applySaveSuccessRevision,
      bumpIntegrationLoadNonce,
      draftConfig,
      hasUnsavedChanges,
      hasUserUnsavedChanges,
    },
    /** Поле платформы и сопоставление его значений платформам. */
    platform: {
      fieldId: platformFieldId,
      fieldValues: platformFieldValues,
      fieldValuesLoading: platformFieldValuesLoading,
      mappingFilter: platformMappingFilter,
      mappingStats: platformMappingStats,
      setFieldId: userSetters.setPlatformFieldId,
      setMappingFilter: setPlatformMappingFilter,
      setValueMap: userSetters.setPlatformValueMap,
      valueMap: platformValueMap,
      visibleRows: visiblePlatformMappingRows,
    },
    reload: { confirmArmed: reloadConfirmArmed, setConfirmArmed: setReloadConfirmArmed },
    /** Списки полей трекера для выпадающих списков: все, подходящие по типу, числовые. */
    selectOptions: { all: allFieldSelectOptions, any: fieldSelectOptions, numeric: numericFieldSelectOptions },
    /** Палитра статусов. */
    statuses: {
      paletteByKey: statusPaletteByKey,
      rowsByCategory: statusRowsByCategory,
      setPaletteByKey: userSetters.setStatusPaletteByKey,
      tableRows: statusTableRows,
    },
    subtab: { active: activeSubtab, setActive: setActiveSubtab },
    /** Процесс тестирования: встроенный или отдельными задачами, правила «только тестирование». */
    testing: {
      flowMode: testingFlowMode,
      onlyJoins: embeddedTestingOnlyJoins,
      onlyRules: embeddedTestingOnlyRules,
      setFlowMode: userSetters.setTestingFlowMode,
      setOnlyJoins: userSetters.setEmbeddedTestingOnlyJoins,
      setOnlyRules: userSetters.setEmbeddedTestingOnlyRules,
    },
  };
}

export type TrackerIntegrationFormState = ReturnType<typeof useTrackerIntegrationFormState>;
