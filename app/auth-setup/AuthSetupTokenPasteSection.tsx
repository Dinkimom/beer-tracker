'use client';

import type { useI18n } from '@/contexts/LanguageContext';
import type { IssueTrackerProviderKind } from '@/lib/issueTrackerProvider/types';
import type { ReactNode } from 'react';

import { authTextLinkClassName } from '@/components/AuthScreenChrome';
import { PasswordInput } from '@/components/PasswordInput';
import { AdminInlineAlert } from '@/features/admin/components/AdminInlineAlert';
import { translateIssueTrackerProviderMessage } from '@/lib/issueTrackerProvider/issueTrackerUi';

type TranslateFn = ReturnType<typeof useI18n>['t'];

interface AuthSetupTokenPasteSectionProps {
  error: string;
  issueTrackerProviderKind: IssueTrackerProviderKind;
  localToken: string;
  t: TranslateFn;
  tokenHelpUrl: string;
  onTokenChange: (value: string) => void;
  setError: (value: string) => void;
}

export function AuthSetupTokenPasteSection({
  error,
  issueTrackerProviderKind,
  localToken,
  onTokenChange,
  setError,
  t,
  tokenHelpUrl,
}: AuthSetupTokenPasteSectionProps): ReactNode {
  return (
    <div>
      <label
        className="block text-sm font-medium text-gray-700 dark:text-gray-300"
        htmlFor="token"
      >
        {translateIssueTrackerProviderMessage(
          t,
          issueTrackerProviderKind,
          'auth.setup.tokenLabel'
        )}
      </label>
      <div className="mt-1">
        <PasswordInput
          autoComplete="off"
          autoFocus
          id="token"
          invalid={Boolean(error)}
          placeholder={translateIssueTrackerProviderMessage(
            t,
            issueTrackerProviderKind,
            'auth.setup.tokenPlaceholder'
          )}
          required
          value={localToken}
          onChange={(e) => {
            onTokenChange(e.target.value);
            setError('');
          }}
        />
      </div>
      <p className="mt-2 text-xs text-ds-text-muted">
        {t('auth.setup.getTokenPrefix')}{' '}
        <a
          className={authTextLinkClassName}
          href={tokenHelpUrl}
          rel="noopener noreferrer"
          target="_blank"
        >
          {translateIssueTrackerProviderMessage(
            t,
            issueTrackerProviderKind,
            'auth.setup.oauthLink'
          )}
        </a>
      </p>
      {error ? (
        <div className="mt-4">
          <AdminInlineAlert variant="error">{error}</AdminInlineAlert>
        </div>
      ) : null}
    </div>
  );
}
