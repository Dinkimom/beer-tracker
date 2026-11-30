'use client';

import type { FormEvent } from 'react';

import { Button } from '@/components/Button';
import { Input } from '@/components/Input';
import { ToggleTrack } from '@/components/ToggleTrack';
import { useI18n } from '@/contexts/LanguageContext';
import {
  hCard,
  label,
} from '@/features/admin/adminUiTokens';
import { AdminSyncQueuesField } from '@/features/admin/components/AdminSyncQueuesField';

interface AdminSyncSectionSettingsFormProps {
  connectOrgId: string;
  formEnabled: boolean;
  formExtraQueueKeys: string[];
  formIntervalMinutes: string;
  formMaxIssuesPerRun: string;
  formOverlapMinutes: string;
  settingsSaving: boolean;
  teamQueueKeys: string[];
  onFormEnabledChange: (value: boolean) => void;
  onFormExtraQueueKeysChange: (queueKeys: string[]) => void;
  onFormIntervalChange: (value: string) => void;
  onFormMaxIssuesChange: (value: string) => void;
  onFormOverlapChange: (value: string) => void;
  onSaveSettings: (e: FormEvent) => void;
}

export function AdminSyncSectionSettingsForm({
  connectOrgId,
  formEnabled,
  formExtraQueueKeys,
  formIntervalMinutes,
  formMaxIssuesPerRun,
  formOverlapMinutes,
  settingsSaving,
  teamQueueKeys,
  onFormEnabledChange,
  onFormExtraQueueKeysChange,
  onFormIntervalChange,
  onFormMaxIssuesChange,
  onFormOverlapChange,
  onSaveSettings,
}: AdminSyncSectionSettingsFormProps) {
  const { t } = useI18n();

  return (
    <form
      className="space-y-3 text-sm text-gray-800 dark:text-gray-200"
      onSubmit={onSaveSettings}
    >
      <h3 className={hCard}>{t('admin.syncPage.settingsTitle')}</h3>
      <div className="flex items-center gap-2.5">
        <button
          aria-checked={formEnabled}
          className="inline-flex shrink-0 cursor-pointer rounded-full transition-all duration-200 hover:brightness-95 active:scale-[0.98]"
          id="set-enabled"
          role="switch"
          type="button"
          onClick={() => onFormEnabledChange(!formEnabled)}
        >
          <ToggleTrack checked={formEnabled} />
        </button>
        <label className="cursor-pointer text-sm text-gray-700 dark:text-gray-300" htmlFor="set-enabled">
          {t('admin.syncPage.syncEnabled')}
        </label>
      </div>
      <AdminSyncQueuesField
        connectOrgId={connectOrgId}
        disabled={settingsSaving}
        extraQueueKeys={formExtraQueueKeys}
        teamQueueKeys={teamQueueKeys}
        onExtraQueueKeysChange={onFormExtraQueueKeysChange}
      />
      <div className="grid gap-3 sm:grid-cols-3">
        <div>
          <label className={label} htmlFor="set-int">
            {t('admin.syncPage.intervalMinutes')}
          </label>
          <Input
            id="set-int"
            inputMode="numeric"
            type="text"
            value={formIntervalMinutes}
            onChange={(e) => onFormIntervalChange(e.target.value)}
          />
        </div>
        <div>
          <label className={label} htmlFor="set-ov">
            {t('admin.syncPage.overlapMinutes')}
          </label>
          <Input
            id="set-ov"
            inputMode="numeric"
            type="text"
            value={formOverlapMinutes}
            onChange={(e) => onFormOverlapChange(e.target.value)}
          />
        </div>
        <div>
          <label className={label} htmlFor="set-max">
            {t('admin.syncPage.maxIssues')}
          </label>
          <Input
            id="set-max"
            inputMode="numeric"
            type="text"
            value={formMaxIssuesPerRun}
            onChange={(e) => onFormMaxIssuesChange(e.target.value)}
          />
        </div>
      </div>
      <Button
        disabled={settingsSaving || !connectOrgId}
        type="submit"
        variant="primary"
      >
        {settingsSaving ? t('admin.syncPage.saveSaving') : t('admin.syncPage.save')}
      </Button>
    </form>
  );
}
