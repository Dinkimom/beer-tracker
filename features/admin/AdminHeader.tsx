'use client';

import Link from 'next/link';

import { Avatar } from '@/components/Avatar';
import { BeerTrackerLogoButton } from '@/components/BeerTrackerLogoButton';
import { HeaderIconButton } from '@/components/HeaderIconButton';
import { Icon } from '@/components/Icon';
import { LanguageSelector } from '@/components/LanguageSelector';
import { useI18n } from '@/contexts/LanguageContext';
import { AdminHeaderOrganizationTitle } from '@/features/admin/AdminHeaderOrganizationTitle';
import { useThemeStorage } from '@/hooks/useLocalStorage';
import { getInitials } from '@/utils/displayUtils';

interface AdminHeaderProps {
  canAdmin: boolean;
  displayName: string;
  organizationName: string | null;
  roleLine: string | null;
  onLogout: () => void;
}

/**
 * Шапка админки — на холсте, без своей заливки и рамки, как шапка планера: бренд и организация,
 * справа — язык, тема, возврат в планер и пользователь. Разделы — в левой части панели (`AdminShell`).
 */
export function AdminHeader({ canAdmin, displayName, onLogout, organizationName, roleLine }: AdminHeaderProps) {
  const { t } = useI18n();
  const [theme, setTheme] = useThemeStorage();

  return (
    <header className="shrink-0 bg-ds-canvas">
      <div className="flex items-center gap-4 px-4 pb-1 pt-3">
        <div className="flex min-w-0 items-center gap-3">
          <BeerTrackerLogoButton label={t('admin.header.brandTitle')} />
          <AdminHeaderOrganizationTitle
            canAdmin={canAdmin}
            fallbackTitle={t('admin.header.fallbackTitle')}
            organizationName={organizationName}
          />
        </div>

        <div className="ml-auto flex shrink-0 items-center gap-2">
          <LanguageSelector className="!w-28 !border-transparent !bg-transparent !text-ds-text-muted !shadow-none hover:!bg-black/[0.05] hover:!text-gray-900 dark:hover:!bg-white/10 dark:hover:!text-gray-100" />
          <HeaderIconButton
            title={
              theme === 'light' ? t('header.actions.switchToDarkTheme') : t('header.actions.switchToLightTheme')
            }
            onCanvas
            onClick={() => setTheme(theme === 'light' ? 'dark' : 'light')}
          >
            {theme === 'light' ? (
              <Icon className="h-4 w-4 text-amber-500" name="sun" />
            ) : (
              <Icon className="h-4 w-4 text-amber-400" name="moon" />
            )}
          </HeaderIconButton>
          <Link
            className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-md px-2.5 text-sm font-medium text-ds-text-muted transition-colors hover:bg-black/[0.05] hover:text-gray-900 active:bg-black/10 dark:hover:bg-white/10 dark:hover:text-gray-100 dark:active:bg-white/15"
            href="/"
          >
            <Icon className="h-4 w-4 shrink-0" name="timeline" />
            <span className="whitespace-nowrap">{t('admin.header.toPlanner')}</span>
          </Link>
          <div className="flex min-w-0 max-w-[14rem] items-center gap-2 pl-1">
            <Avatar avatarUrl={null} initials={getInitials(displayName)} initialsVariant="default" size="lg" title={displayName} />
            <div className="hidden min-w-0 sm:block">
              <p className="truncate text-sm font-medium leading-tight text-gray-800 dark:text-gray-100">{displayName}</p>
              {roleLine ? <p className="truncate text-xs leading-tight text-ds-text-muted">{roleLine}</p> : null}
            </div>
          </div>
          <HeaderIconButton aria-label={t('admin.shell.logoutAria')} title={t('admin.shell.logout')} onCanvas onClick={onLogout}>
            <Icon className="h-4 w-4" name="log-out" />
          </HeaderIconButton>
        </div>
      </div>
    </header>
  );
}
