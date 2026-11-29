'use client';

import type { TrackerIntegrationFieldRow, TrackerIntegrationFormState } from '../hooks/useTrackerIntegrationFormState';
import type {
  PlatformValueMapFormRow,
} from '../types';

import { CustomSelect } from '@/components/CustomSelect';
import { useI18n } from '@/contexts/LanguageContext';
import { label, muted, tabBtnBase, tabBtnIdle } from '@/features/admin/adminUiTokens';

import {
  embeddedProcessSetupFieldRows,
  processSetupFieldMappingSelectOptions,
  standaloneProcessSetupFieldRows,
} from '../trackerIntegrationFieldMappingHelpers';

import { TrackerEmbeddedTestingRulesPanel } from './TrackerEmbeddedTestingRulesPanel';
import { TrackerPlatformMappingPanel } from './TrackerPlatformMappingPanel';

function updatePlatformValueMapRow(
  prev: PlatformValueMapFormRow[],
  trackerValue: string,
  next: string
): PlatformValueMapFormRow[] {
  const rest = prev.filter((x) => x.trackerValue !== trackerValue);
  if (!next) {
    return rest;
  }
  return [
    ...rest,
    {
      platform: next as PlatformValueMapFormRow['platform'],
      trackerValue,
    },
  ];
}

type AdminTrackerIntegrationProcessSetupPanelProps = Pick<
  TrackerIntegrationFormState,
  'fields' | 'platform' | 'selectOptions' | 'testing'
> & {
  fieldRows: TrackerIntegrationFieldRow[];
};

/** Вкладка «Процесс»: поле платформы, режим тестирования, сопоставление полей и правила «только тестирование». */
export function AdminTrackerIntegrationProcessSetupPanel({
  fieldRows,
  fields,
  platform,
  selectOptions,
  testing,
}: AdminTrackerIntegrationProcessSetupPanelProps) {
  const { t } = useI18n();
  const testingFlowMode = testing.flowMode;
  const fieldMappingRows =
    testingFlowMode === 'embedded'
      ? embeddedProcessSetupFieldRows(t, fields.setters, fields.values)
      : standaloneProcessSetupFieldRows(t, fields.setters, fields.values);

  return (
    <>
      <TrackerPlatformMappingPanel
        fieldSelectOptions={selectOptions.any}
        labelClass={label}
        mutedClass={muted}
        platformFieldId={platform.fieldId}
        platformFieldValues={platform.fieldValues}
        platformFieldValuesLoading={platform.fieldValuesLoading}
        platformMappingFilter={platform.mappingFilter}
        platformValueMap={platform.valueMap}
        stats={platform.mappingStats}
        tabBtnBase={tabBtnBase}
        tabBtnIdle={tabBtnIdle}
        visibleRows={platform.visibleRows}
        onPlatformFieldChange={(v) => {
          platform.setFieldId(v);
          platform.setValueMap([]);
        }}
        onPlatformMappingFilterChange={platform.setMappingFilter}
        onRowPlatformChange={(trackerValue, next) => {
          platform.setValueMap((prev) => updatePlatformValueMapRow(prev, trackerValue, next));
        }}
      />

      <div className="mt-5 border-t border-gray-200/80 pt-4 dark:border-gray-700">
        <h3 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
          {t('admin.plannerIntegration.testingSetupTitle')}
        </h3>
        <p className={`mt-0.5 text-xs ${muted}`}>
          {t('admin.plannerIntegration.testingSetupSubtitle')}
        </p>
        <div
          aria-label={t('admin.plannerIntegration.testingFlowAria')}
          className="mt-3 inline-flex w-full max-w-md flex-col gap-2 sm:flex-row sm:rounded-lg sm:bg-gray-100 sm:p-1 sm:dark:bg-gray-900/60"
          role="radiogroup"
        >
          {(['embedded', 'standalone'] as const).map((mode) => (
            <button
              key={mode}
              aria-checked={testingFlowMode === mode}
              className={`${tabBtnBase} w-full px-3 py-2.5 text-left text-sm sm:text-center ${
                testingFlowMode === mode
                  ? 'border-gray-200 bg-white text-gray-900 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-100'
                  : `${tabBtnIdle} rounded-lg border border-transparent sm:border-0`
              }`}
              role="radio"
              type="button"
              onClick={() => testing.setFlowMode(mode)}
            >
              <span className="font-medium">
                {mode === 'embedded'
                  ? t('admin.plannerIntegration.embeddedMode')
                  : t('admin.plannerIntegration.standaloneMode')}
              </span>
            </button>
          ))}
        </div>
      </div>

      <div className="mt-5 border-t border-gray-200/80 pt-4 dark:border-gray-700">
        <h4 className="text-sm font-semibold text-gray-900 dark:text-gray-100">
          {t('admin.plannerIntegration.fieldMappingTitle')}
        </h4>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          {fieldMappingRows.map((row) => (
            <div key={row.id}>
              <div className={label}>{row.label}</div>
              <CustomSelect
                className="w-full"
                options={processSetupFieldMappingSelectOptions(row.optionsKind, selectOptions)}
                searchPlaceholder={t('admin.plannerIntegration.searchField')}
                searchable
                title={row.label}
                value={row.value || ''}
                onChange={(v) => row.setter(v)}
              />
            </div>
          ))}
        </div>
      </div>

      {testingFlowMode === 'embedded' ? (
        <TrackerEmbeddedTestingRulesPanel
          allFieldSelectOptions={selectOptions.all}
          embeddedTestingOnlyJoins={testing.onlyJoins}
          embeddedTestingOnlyRules={testing.onlyRules}
          fieldRows={fieldRows}
          mutedClass={muted}
          setEmbeddedTestingOnlyJoins={testing.setOnlyJoins}
          setEmbeddedTestingOnlyRules={testing.setOnlyRules}
        />
      ) : null}
    </>
  );
}
