'use client';

import type { useI18n } from '@/contexts/LanguageContext';
import type { useProductTenantOrganizations } from '@/hooks/useProductTenantOrganizations';
import type { FormEvent, ReactNode } from 'react';

import Link from 'next/link';

import { AuthCard, authTextLinkClassName } from '@/components/AuthScreenChrome';
import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import {
  useIssueTrackerProviderKind,
  useIssueTrackerTokenHelpUrl,
} from '@/contexts/IssueTrackerProviderKindContext';
import { AdminInlineAlert } from '@/features/admin/components/AdminInlineAlert';
import { translateIssueTrackerProviderMessage } from '@/lib/issueTrackerProvider/issueTrackerUi';

import { AuthSetupOAuthSection } from './AuthSetupOAuthSection';
import { AuthSetupOtorvaSection } from './AuthSetupOtorvaSection';
import { type OnPremGateState } from './authSetupPageHelpers';
import { AuthSetupTokenPasteSection } from './AuthSetupTokenPasteSection';

type TranslateFn = ReturnType<typeof useI18n>['t'];
type ProductTenant = ReturnType<typeof useProductTenantOrganizations>;

interface AuthSetupCardInnerProps {
  error: string;
  isLoading: boolean;
  localToken: string;
  /** Токен получен через OAuth-редирект (Atlassian / Яндекс ID), идёт автовход. */
  oauthConnected: boolean;
  premGate: OnPremGateState;
  productTenant: ProductTenant;
  showAuthSetupSpinner: boolean;
  t: TranslateFn;
  onSubmit: (e: FormEvent) => void;
  onTokenChange: (value: string) => void;
  setError: (value: string) => void;
}

export function AuthSetupCardInner({
  error,
  isLoading,
  localToken,
  oauthConnected,
  premGate,
  onSubmit,
  onTokenChange,
  productTenant,
  setError,
  showAuthSetupSpinner,
  t,
}: AuthSetupCardInnerProps): ReactNode {
  const issueTrackerProviderKind = useIssueTrackerProviderKind();
  const tokenHelpUrl = useIssueTrackerTokenHelpUrl();
  // Встроенный трекер: email и пароль вместо вставки токена.
  const isOtorva = issueTrackerProviderKind === 'otorva';
  const oauthProvider =
    issueTrackerProviderKind === 'jira-cloud' || issueTrackerProviderKind === 'tracker'
      ? issueTrackerProviderKind
      : null;

  if (showAuthSetupSpinner) {
    return <AuthCard loading={t('auth.setup.sessionLoading')} />;
  }

  if (productTenant.signedIn && productTenant.organizations.length === 0) {
    return (
      <AuthCard
        description={t('auth.setup.noOrganizationsDescription')}
        footer={
          <Link className={authTextLinkClassName} href="/register">
            {t('auth.setup.registerOrganizationAction')}
          </Link>
        }
        title={t('auth.setup.welcome')}
      />
    );
  }

  return (
    <AuthCard
      description={translateIssueTrackerProviderMessage(
        t,
        oauthProvider ?? issueTrackerProviderKind,
        'auth.setup.infoMessage'
      )}
      // Jira Cloud: Connect / auto-login only — admin entry elsewhere. Hide while validating.
      footer={
        productTenant.signedIn && issueTrackerProviderKind !== 'jira-cloud' && !isLoading ? (
          <>
            {t('auth.setup.adminLoginHint')}{' '}
            <Link className={authTextLinkClassName} href="/admin">
              {t('auth.setup.adminLoginLink')}
            </Link>
          </>
        ) : null
      }
      title={t('auth.setup.welcome')}
    >
      {premGate.loadError ? (
        <div className="mb-4">
          <AdminInlineAlert variant="error">{t('auth.setup.setupLoadError')}</AdminInlineAlert>
        </div>
      ) : null}
      {oauthProvider ? (
        <AuthSetupOAuthSection
          error={error}
          isLoading={isLoading}
          oauthConnected={oauthConnected}
          provider={oauthProvider}
          t={t}
        />
      ) : (
        <form className="space-y-4" onSubmit={onSubmit}>
          {isOtorva ? (
            <AuthSetupOtorvaSection error={error} isLoading={isLoading} />
          ) : (
            <AuthSetupTokenPasteSection
              error={error}
              issueTrackerProviderKind={issueTrackerProviderKind}
              localToken={localToken}
              setError={setError}
              t={t}
              tokenHelpUrl={tokenHelpUrl}
              onTokenChange={onTokenChange}
            />
          )}
          <Button
            className="h-10 w-full"
            disabled={
              (!isOtorva && !localToken.trim()) ||
              isLoading ||
              !(productTenant.activeOrganizationId ?? premGate.organizationId)
            }
            type="submit"
            variant="primary"
          >
            {isLoading ? (
              <>
                <Icon className="h-4 w-4 animate-spin" name="loader" />
                <span>{t('auth.setup.validatingToken')}</span>
              </>
            ) : (
              t('auth.setup.continueAction')
            )}
          </Button>
        </form>
      )}
    </AuthCard>
  );
}
