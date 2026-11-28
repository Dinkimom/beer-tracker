'use client';

import type { IssueTrackerProviderKind } from '@/lib/issueTrackerProvider/types';

import Link from 'next/link';

import {
  AuthBackground,
  AuthCard,
  authTextLinkClassName,
} from '@/components/AuthScreenChrome';
import { Button } from '@/components/Button';
import { Input } from '@/components/Input';
import { IssueTrackerConnectionFields } from '@/components/IssueTrackerConnectionFields';
import {
  useIssueTrackerProviderKind,
} from '@/contexts/IssueTrackerProviderKindContext';
import { useI18n } from '@/contexts/LanguageContext';
import { AdminInlineAlert } from '@/features/admin/components/AdminInlineAlert';
import {
  issueTrackerRequiresExternalOrgId,
  translateIssueTrackerProviderMessage,
} from '@/lib/issueTrackerProvider/issueTrackerUi';

import { RegisterFormOrgNameField } from './RegisterFormOrgNameField';
import { RegisterTrackerCredentials } from './RegisterTrackerCredentials';

interface RegisterFormFieldsProps {
  atlassianConnected: boolean;
  /** Сайт Jira Cloud из OAuth (`https://acme.atlassian.net`). */
  atlassianSiteUrl: string;
  error: string;
  loading: boolean;
  /** Return path after Atlassian / Yandex ID OAuth (keeps typed form fields). */
  oauthReturnPath: string;
  onboardingMode: boolean;
  organizationName: string;
  signInHref: string;
  token: string;
  trackerApiBaseUrl: string;
  trackerOrgId: string;
  onOrganizationNameChange: (value: string) => void;
  onProviderKindChange: (value: IssueTrackerProviderKind) => void;
  onSubmit: (e: React.FormEvent) => void;
  onTokenChange: (value: string) => void;
  onTrackerApiBaseUrlChange: (value: string) => void;
  onTrackerOrgIdChange: (value: string) => void;
}

export function RegisterFormFields({
  atlassianConnected,
  atlassianSiteUrl,
  error,
  loading,
  oauthReturnPath,
  onboardingMode,
  organizationName,
  signInHref,
  token,
  trackerApiBaseUrl,
  trackerOrgId,
  onOrganizationNameChange,
  onProviderKindChange,
  onSubmit,
  onTokenChange,
  onTrackerApiBaseUrlChange,
  onTrackerOrgIdChange,
}: RegisterFormFieldsProps) {
  const { t } = useI18n();
  const issueTrackerProviderKind = useIssueTrackerProviderKind();
  const isJiraCloud = issueTrackerProviderKind === 'jira-cloud';
  const isYandex = issueTrackerProviderKind === 'tracker';
  const showTrackerOrgId = issueTrackerRequiresExternalOrgId(issueTrackerProviderKind);
  const title = onboardingMode
    ? t('productAuth.register.onboardingTitle')
    : t('productAuth.register.title');
  const tagline = onboardingMode
    ? translateIssueTrackerProviderMessage(
        t,
        issueTrackerProviderKind,
        'productAuth.register.onboardingTagline'
      )
    : t('productAuth.register.tagline');
  const submitLabel = onboardingMode
    ? t('productAuth.register.onboardingSubmit')
    : t('productAuth.register.submit');

  return (
    <AuthBackground>
      <AuthCard
        description={tagline}
        footer={
          onboardingMode ? null : (
            <>
              {t('productAuth.register.footerPrompt')}{' '}
              <Link className={authTextLinkClassName} href={signInHref}>
                {t('productAuth.register.signInLink')}
              </Link>
            </>
          )
        }
        title={title}
      >
        <form className="space-y-4" onSubmit={(e) => void onSubmit(e)}>
          <RegisterFormOrgNameField
            onboardingMode={onboardingMode}
            organizationName={organizationName}
            onOrganizationNameChange={onOrganizationNameChange}
          />
          {onboardingMode ? (
            <IssueTrackerConnectionFields
              apiUrl={trackerApiBaseUrl}
              apiUrlHidden={isJiraCloud}
              disabled={loading}
              idPrefix="reg"
              kind={issueTrackerProviderKind}
              onApiUrlChange={onTrackerApiBaseUrlChange}
              onKindChange={onProviderKindChange}
            />
          ) : null}
          {showTrackerOrgId ? (
            <div>
              <label
                className="block text-sm font-medium text-gray-700 dark:text-gray-300"
                htmlFor="reg-tracker-org-id"
              >
                {translateIssueTrackerProviderMessage(
                  t,
                  issueTrackerProviderKind,
                  'admin.trackerSection.orgIdLabel'
                )}
              </label>
              <Input
                className="mt-1"
                id="reg-tracker-org-id"
                placeholder={translateIssueTrackerProviderMessage(
                  t,
                  issueTrackerProviderKind,
                  'admin.trackerSection.orgPlaceholder'
                )}
                required
                type="text"
                value={trackerOrgId}
                onChange={(e) => onTrackerOrgIdChange(e.target.value)}
              />
            </div>
          ) : null}
          <RegisterTrackerCredentials
            atlassianConnected={atlassianConnected}
            atlassianSiteUrl={atlassianSiteUrl}
            loading={loading}
            oauthReturnPath={oauthReturnPath}
            token={token}
            onTokenChange={onTokenChange}
          />
          {error ? <AdminInlineAlert variant="error">{error}</AdminInlineAlert> : null}
          <Button
            className="h-10 w-full"
            disabled={loading || ((isJiraCloud || isYandex) && !token.trim())}
            type="submit"
            variant="primary"
          >
            {loading ? t('productAuth.register.submitLoading') : submitLabel}
          </Button>
        </form>
      </AuthCard>
    </AuthBackground>
  );
}
