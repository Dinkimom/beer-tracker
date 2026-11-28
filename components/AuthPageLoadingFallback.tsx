'use client';

import { useI18n } from '@/contexts/LanguageContext';

import { AuthBackground } from './AuthBackground';
import { AuthCard } from './AuthCard';

/** Общий fallback для Suspense на страницах входа/регистрации. */
export function AuthPageLoadingFallback() {
  const { t } = useI18n();
  return (
    <AuthBackground>
      <AuthCard loading={t('common.loading')} />
    </AuthBackground>
  );
}
