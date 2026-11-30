'use client';

import type { UserOrganizationSummary } from '@/lib/organizations';
import type { ReactNode } from 'react';

import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useMemo } from 'react';

import { useIssueTrackerProviderKind } from '@/contexts/IssueTrackerProviderKindContext';
import { useI18n } from '@/contexts/LanguageContext';
import { AdminHeader } from '@/features/admin/AdminHeader';
import { useAdminOrganizationId } from '@/features/admin/AdminOrganizationIdContext';
import { persistActiveOrganizationId, resolveAdminShellRoleLine } from '@/features/admin/AdminShellHelpers';
import { renderAdminNavListEntry } from '@/features/admin/AdminShellNavHelpers';
import { useAdminTrackerConnectionReady } from '@/features/admin/hooks/useAdminTrackerConnectionReady';
import { resolvePrimaryAdminOrganization } from '@/lib/access/resolvePrimaryAdminOrganization';
import { postProductLogout } from '@/lib/api/auth';

function useAdminShellPersistence(connectOrgId: string | null): void {
  useEffect(() => {
    persistActiveOrganizationId(connectOrgId);
  }, [connectOrgId]);
}

interface NavItem {
  href: string;
  icon: string;
  /** i18n key under messages, e.g. `admin.shell.nav.organization` */
  labelKey: string;
  requiresSuperAdmin?: boolean;
  /** Needs saved tracker token and org/site id (tracker settings section). */
  requiresTracker?: boolean;
}

const NAV_ITEMS: NavItem[] = [
  { href: '/admin/org', icon: 'home', labelKey: 'admin.shell.nav.organization' },
  { href: '/admin/teams', icon: 'users', labelKey: 'admin.shell.nav.teams', requiresTracker: true },
  { href: '/admin/members', icon: 'user', labelKey: 'admin.shell.nav.members' },
  { href: '/admin/tracker', icon: 'link', labelKey: 'admin.shell.nav.tracker' },
  { href: '/admin/roles', icon: 'hash', labelKey: 'admin.shell.nav.roles' },
  { href: '/admin/planner', icon: 'calendar', labelKey: 'admin.shell.nav.planner' },
  { href: '/admin/retro', icon: 'menu', labelKey: 'admin.shell.nav.retro' },
  { href: '/admin/sync', icon: 'refresh', labelKey: 'admin.shell.nav.sync', requiresTracker: true },
];

interface AdminShellProps {
  children: ReactNode;
  displayName: string;
  exporterEnabled: boolean;
  isSuperAdmin: boolean;
  orgs: UserOrganizationSummary[];
}

export function AdminShell({
  children,
  displayName,
  exporterEnabled,
  isSuperAdmin,
  orgs,
}: AdminShellProps) {
  const { has, t } = useI18n();
  const issueTrackerProviderKind = useIssueTrackerProviderKind();
  const router = useRouter();
  const pathname = usePathname();
  const connectOrgId = useAdminOrganizationId();
  const activeOrg = useMemo(
    () =>
      orgs.find((o) => o.organization_id === connectOrgId) ?? resolvePrimaryAdminOrganization(orgs),
    [connectOrgId, orgs]
  );
  const canAdmin = Boolean(activeOrg);
  const isOrgAdminForActive = activeOrg?.role === 'org_admin';

  const { loading: trackerGateLoading, ready: trackerConnectionReady } =
    useAdminTrackerConnectionReady(canAdmin && connectOrgId ? connectOrgId : '');

  useAdminShellPersistence(connectOrgId);

  async function logout() {
    await postProductLogout();
    router.push('/auth-setup');
    router.refresh();
  }

  const roleLine = resolveAdminShellRoleLine(activeOrg, isSuperAdmin, has, t);
  /** Список пользователей: шапка и поиск фиксированы, скроллится только список. */
  const fillMainViewport = pathname.startsWith('/admin/members');

  /** Разделы — списком в левой части панели; на узком экране список становится прокручиваемой строкой. */
  const nav = (
    <nav
      aria-label={t('admin.shell.navAriaLabel')}
      className="shrink-0 overflow-x-auto border-b border-gray-200 p-2 md:w-56 md:overflow-y-auto md:border-b-0 md:border-r dark:border-gray-700"
    >
      <ul className="flex gap-1 md:flex-col">
        {NAV_ITEMS.map((item) =>
          renderAdminNavListEntry({
            activeOrg,
            connectOrgId,
            exporterEnabled,
            isOrgAdminForActive,
            issueTrackerProviderKind,
            isSuperAdmin,
            item,
            pathname,
            trackerConnectionReady,
            trackerGateLoading,
            t,
          })
        )}
      </ul>
    </nav>
  );

  return (
    <div className="flex h-full flex-col bg-ds-canvas">
      <AdminHeader
        canAdmin={canAdmin}
        displayName={displayName}
        organizationName={activeOrg?.name ?? null}
        roleLine={roleLine}
        onLogout={() => void logout()}
      />

      {/* Одна панель на холсте, как рамка доски в планере: слева разделы, справа страница. */}
      <div className="min-h-0 flex-1 px-3 pb-3 pt-2">
        <div className="flex h-full min-h-0 flex-col overflow-hidden rounded-2xl border border-gray-200 bg-white md:flex-row dark:border-gray-700 dark:bg-ds-surface-header">
          {nav}
          <main
            className={
              fillMainViewport
                ? 'flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden'
                : 'min-w-0 flex-1 overflow-y-auto overscroll-y-contain'
            }
          >
            {/* Страница идёт от левого края панели и держит читаемую ширину: таблицы не растягиваются на весь экран. */}
            <div
              className={
                fillMainViewport
                  ? 'flex min-h-0 w-full max-w-5xl flex-1 flex-col overflow-hidden px-6 py-5'
                  : 'w-full max-w-5xl px-6 py-5'
              }
            >
              {children}
            </div>
          </main>
        </div>
      </div>
    </div>
  );
}
