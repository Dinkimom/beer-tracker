'use client';

import type { IssueTrackerProviderKind } from '@/lib/issueTrackerProvider/types';
import type { UserOrganizationSummary } from '@/lib/organizations';
import type { ReactNode } from 'react';

import { Icon } from '@/components/Icon';
import { TextTooltip } from '@/components/TextTooltip';
import { issueTrackerProviderMessageKey } from '@/lib/issueTrackerProvider/issueTrackerUi';

import { AdminShellNavLinkItem } from './AdminShellNavLinkItem';

interface NavItem {
  href: string;
  icon: string;
  labelKey: string;
  requiresSuperAdmin?: boolean;
  requiresTracker?: boolean;
}

export interface AdminShellNavContext {
  activeOrg: UserOrganizationSummary | null | undefined;
  connectOrgId: string;
  exporterEnabled: boolean;
  isOrgAdminForActive: boolean;
  issueTrackerProviderKind: IssueTrackerProviderKind;
  isSuperAdmin: boolean;
  item: NavItem;
  pathname: string;
  trackerConnectionReady: boolean;
  trackerGateLoading: boolean;
  t: (key: string) => string;
}

export function isAdminNavItemVisible(ctx: AdminShellNavContext): boolean {
  if (ctx.item.requiresSuperAdmin) {
    return ctx.isSuperAdmin;
  }
  if (!ctx.exporterEnabled && ctx.item.href === '/admin/sync') return false;
  if (!ctx.activeOrg?.canAccessAdmin) return false;
  if (!ctx.isOrgAdminForActive) return false;
  return true;
}

function isAdminNavTrackerLocked(ctx: AdminShellNavContext): boolean {
  return Boolean(
    ctx.item.requiresTracker &&
      ctx.connectOrgId &&
      (ctx.trackerGateLoading || !ctx.trackerConnectionReady)
  );
}

export function showAdminTrackerIncomplete(ctx: AdminShellNavContext): boolean {
  return (
    ctx.item.href === '/admin/tracker' &&
    Boolean(ctx.activeOrg) &&
    Boolean(ctx.connectOrgId) &&
    !ctx.trackerGateLoading &&
    !ctx.trackerConnectionReady
  );
}

function AdminShellLockedNavItem({ ctx }: { ctx: AdminShellNavContext }) {
  return (
    <li key={ctx.item.href}>
      <TextTooltip
        content={ctx.t(
          issueTrackerProviderMessageKey('admin.shell.trackerNavLockTitle', ctx.issueTrackerProviderKind)
        )}
      >
      <span
        aria-disabled="true"
        className="flex h-8 cursor-not-allowed items-center gap-2.5 whitespace-nowrap rounded-lg px-2.5 text-sm font-medium text-gray-400 dark:text-gray-500"
      >
        <Icon className="h-4 w-4 shrink-0" name={ctx.item.icon} />
        <span className="min-w-0 flex-1 truncate">{ctx.t(ctx.item.labelKey)}</span>
        <Icon className="h-3.5 w-3.5 shrink-0" name="lock" />
      </span>
      </TextTooltip>
    </li>
  );
}

export function renderAdminNavListEntry(ctx: AdminShellNavContext): ReactNode {
  if (!isAdminNavItemVisible(ctx)) return null;
  if (isAdminNavTrackerLocked(ctx)) {
    return <AdminShellLockedNavItem key={ctx.item.href} ctx={ctx} />;
  }
  return (
    <AdminShellNavLinkItem key={ctx.item.href} ctx={ctx} />
  );
}
