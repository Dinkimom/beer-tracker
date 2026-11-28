'use client';

import { AtlassianLogoIcon } from '@/components/AtlassianLogoIcon';
import { buttonClassName } from '@/components/Button';
import { YandexLogoIcon } from '@/components/YandexLogoIcon';
import { useI18n } from '@/contexts/LanguageContext';
import { JIRA_CLOUD_OAUTH_START_PATH } from '@/lib/issueTrackerProvider/issueTrackerUi';
import { YANDEX_OAUTH_START_PATH } from '@/lib/yandexOAuth/constants';

/** Провайдеры с входом пользователя через OAuth-редирект. */
export type TrackerOAuthProviderKind = 'jira-cloud' | 'tracker';

interface TrackerOAuthConnectButtonProps {
  className?: string;
  disabled?: boolean;
  provider: TrackerOAuthProviderKind;
  /** Path to return to after OAuth (must start with `/`). */
  returnPath: string;
}

export function TrackerOAuthConnectButton({
  className = '',
  disabled = false,
  provider,
  returnPath,
}: TrackerOAuthConnectButtonProps) {
  const { t } = useI18n();
  const isYandex = provider === 'tracker';
  const startPath = isYandex ? YANDEX_OAUTH_START_PATH : JIRA_CLOUD_OAUTH_START_PATH;
  const href = `${startPath}?return=${encodeURIComponent(returnPath)}`;
  const label = (
    <>
      {isYandex ? (
        <YandexLogoIcon className="h-5 w-5 shrink-0" />
      ) : (
        <AtlassianLogoIcon className="h-5 w-5 shrink-0" />
      )}
      <span>
        {isYandex ? t('auth.setup.yandexConnectButton') : t('auth.setup.atlassianConnectButton')}
      </span>
    </>
  );
  // Как `Button` outline — единый вид на auth/register/settings; высота как у поля ввода.
  const look = buttonClassName({ className: `h-10 w-full ${className}`, variant: 'outline' });
  if (disabled) {
    return <span className={`${look} pointer-events-none opacity-50`}>{label}</span>;
  }
  return (
    <a className={look} href={href}>
      {label}
    </a>
  );
}
