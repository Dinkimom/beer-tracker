'use client';

import type { TrackerOAuthProviderKind } from '@/components/TrackerOAuthConnectButton';
import type { useI18n } from '@/contexts/LanguageContext';
import type { ReactNode } from 'react';

import { TrackerOAuthConnectButton } from '@/components/TrackerOAuthConnectButton';
import { TrackerOAuthConnectedNote } from '@/components/TrackerOAuthConnectedNote';
import { AdminInlineAlert } from '@/features/admin/components/AdminInlineAlert';

type TranslateFn = ReturnType<typeof useI18n>['t'];

interface AuthSetupOAuthSectionProps {
  error: string;
  isLoading: boolean;
  oauthConnected: boolean;
  provider: TrackerOAuthProviderKind;
  t: TranslateFn;
}

export function AuthSetupOAuthSection({
  error,
  isLoading,
  oauthConnected,
  provider,
  t,
}: AuthSetupOAuthSectionProps): ReactNode {
  return (
    <div className="space-y-3">
      {/* Вход после подключения не удался — кнопка возвращается, чтобы подключиться заново. */}
      {oauthConnected && !error ? (
        <TrackerOAuthConnectedNote
          busy={isLoading}
          label={
            provider === 'tracker'
              ? t('auth.setup.yandexConnectedHint')
              : t('auth.setup.atlassianConnectedHint')
          }
          provider={provider}
        />
      ) : (
        <TrackerOAuthConnectButton disabled={isLoading} provider={provider} returnPath="/auth-setup" />
      )}
      {error ? <AdminInlineAlert variant="error">{error}</AdminInlineAlert> : null}
    </div>
  );
}
