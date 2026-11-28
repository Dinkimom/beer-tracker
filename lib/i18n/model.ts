export const SUPPORTED_LANGUAGES = ['ru', 'en', 'kk'] as const;

export type AppLanguage = (typeof SUPPORTED_LANGUAGES)[number];

export const DEFAULT_LANGUAGE: AppLanguage = 'ru';

export const FALLBACK_LANGUAGE: AppLanguage = 'ru';

const INTL_LOCALE_BY_LANGUAGE: Record<AppLanguage, string> = {
  en: 'en-US',
  kk: 'kk-KZ',
  ru: 'ru-RU',
};

/** BCP 47 tag for `Intl` / `toLocale*String` in the given UI language. */
export function intlLocaleFor(language: AppLanguage): string {
  return INTL_LOCALE_BY_LANGUAGE[language];
}

/** Decimal separator of the UI language (ru and kk use a comma). */
export function decimalSeparatorFor(language: AppLanguage): ',' | '.' {
  return language === 'en' ? '.' : ',';
}

export function isAppLanguage(value: string): value is AppLanguage {
  return SUPPORTED_LANGUAGES.includes(value as AppLanguage);
}

/**
 * localStorage language is unavailable during SSR. Until hydration finishes,
 * always render {@link DEFAULT_LANGUAGE} so the first client pass matches HTML.
 */
export function resolveLanguageForHydration(
  storedLanguage: AppLanguage,
  isHydrated: boolean
): AppLanguage {
  return isHydrated ? storedLanguage : DEFAULT_LANGUAGE;
}
