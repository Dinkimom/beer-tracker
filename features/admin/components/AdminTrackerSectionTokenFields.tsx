'use client';

import { Button } from '@/components/Button';
import { Input } from '@/components/Input';
import { useIssueTrackerProviderKind } from '@/contexts/IssueTrackerProviderKindContext';
import { useI18n } from '@/contexts/LanguageContext';
import { label } from '@/features/admin/adminUiTokens';
import { translateIssueTrackerProviderMessage } from '@/lib/issueTrackerProvider/issueTrackerUi';

/** Токен доступа к трекеру: сохранённый показывается кнопкой «Сменить», новый вводится в поле. */
export interface AdminTrackerTokenField {
  /** Открыто поле ввода нового токена поверх сохранённого. */
  editOpen: boolean;
  /** У организации уже есть сохранённый токен. */
  hasStored: boolean;
  value: string;
  onChange: (value: string) => void;
  onEditCancel: () => void;
  onEditOpen: () => void;
}

export function AdminTrackerSectionTokenFields({ token }: { token: AdminTrackerTokenField }) {
  const {
    editOpen: trackerTokenEditOpen,
    hasStored: trackerHasStoredToken,
    value: trackerToken,
    onChange: onTrackerTokenChange,
    onEditCancel: onTokenEditCancel,
    onEditOpen: onTokenEditOpen,
  } = token;
  const storedTokenOnly = trackerHasStoredToken && !trackerTokenEditOpen;
  const { t } = useI18n();
  const issueTrackerProviderKind = useIssueTrackerProviderKind();

  if (storedTokenOnly) {
    return (
      <div className="flex min-w-0 flex-1 flex-col gap-0 sm:flex-none">
        <span className={label}>
          {translateIssueTrackerProviderMessage(
            t,
            issueTrackerProviderKind,
            'admin.trackerSection.oauthTokenLabel'
          )}
        </span>
        <Button
          className="h-9 w-full px-3.5 sm:w-auto sm:self-start"
          type="button"
          variant="accent"
          onClick={onTokenEditOpen}
        >
          {t('admin.trackerSection.changeToken')}
        </Button>
      </div>
    );
  }

  const tokenLabel = trackerTokenEditOpen
    ? translateIssueTrackerProviderMessage(
        t,
        issueTrackerProviderKind,
        'admin.trackerSection.oauthTokenNewLabel'
      )
    : translateIssueTrackerProviderMessage(
        t,
        issueTrackerProviderKind,
        'admin.trackerSection.oauthTokenLabel'
      );

  return (
    <div className="min-w-0 flex-1">
      <label className={label} htmlFor="tr-token">
        {tokenLabel}
      </label>
      {trackerTokenEditOpen ? (
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:gap-2">
          <Input
            autoComplete="off"
            className="min-w-0 w-full sm:flex-1"
            id="tr-token"
            placeholder={t('admin.trackerSection.pasteTokenPlaceholder')}
            required
            type="password"
            value={trackerToken}
            onChange={(e) => onTrackerTokenChange(e.target.value)}
          />
          <Button
            className="h-9 w-full shrink-0 px-3.5 sm:w-auto"
            type="button"
            variant="outline"
            onClick={onTokenEditCancel}
          >
            {t('common.cancel')}
          </Button>
        </div>
      ) : (
        <Input
          autoComplete="off"
          id="tr-token"
          placeholder={t('admin.trackerSection.pasteTokenPlaceholder')}
          required={!trackerHasStoredToken}
          type="password"
          value={trackerToken}
          onChange={(e) => onTrackerTokenChange(e.target.value)}
        />
      )}
    </div>
  );
}
