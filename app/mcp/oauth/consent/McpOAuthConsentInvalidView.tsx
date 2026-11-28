'use client';

import { AuthBackground, AuthCard } from '@/components/AuthScreenChrome';
import { useI18n } from '@/contexts/LanguageContext';

export function McpOAuthConsentInvalidView() {
  const { t } = useI18n();

  return (
    <AuthBackground>
      <AuthCard
        description={t('mcpOAuth.consent.invalidBody')}
        title={t('mcpOAuth.consent.invalidTitle')}
      />
    </AuthBackground>
  );
}
