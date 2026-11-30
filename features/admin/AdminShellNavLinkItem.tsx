'use client';

import type { AdminShellNavContext } from './AdminShellNavHelpers';

import Link from 'next/link';

import { Icon } from '@/components/Icon';
import { issueTrackerProviderMessageKey } from '@/lib/issueTrackerProvider/issueTrackerUi';

import { showAdminTrackerIncomplete } from './AdminShellNavHelpers';

function navLinkSurface(isActive: boolean, trackerIncomplete: boolean): string {
  // Незавершённое подключение трекера: пункт зовёт янтарным, пока раздел не настроен.
  if (trackerIncomplete) {
    return 'bg-amber-50 text-amber-900 hover:bg-amber-100 active:bg-amber-200 dark:bg-amber-400/10 dark:text-amber-100 dark:hover:bg-amber-400/20 dark:active:bg-amber-400/30';
  }
  if (isActive) {
    return 'bg-gray-100 text-gray-900 hover:bg-gray-200/70 active:bg-gray-200 dark:bg-white/10 dark:text-white dark:hover:bg-white/15 dark:active:bg-white/20';
  }
  return 'text-ds-text-muted hover:bg-gray-100 hover:text-gray-900 active:bg-gray-200 dark:hover:bg-white/[0.06] dark:hover:text-gray-100 dark:active:bg-white/10';
}

/** Пункт списка разделов в левой части панели админки. */
export function AdminShellNavLinkItem({ ctx }: { ctx: AdminShellNavContext }) {
  const isActive = ctx.pathname.startsWith(ctx.item.href);
  const trackerIncomplete = showAdminTrackerIncomplete(ctx);

  return (
    <li key={ctx.item.href}>
      <Link
        aria-current={isActive ? 'page' : undefined}
        aria-label={
          trackerIncomplete
            ? ctx.t(
                issueTrackerProviderMessageKey(
                  'admin.shell.trackerIncompleteAria',
                  ctx.issueTrackerProviderKind
                )
              )
            : undefined
        }
        className={[
          'flex h-8 cursor-pointer items-center gap-2.5 whitespace-nowrap rounded-lg px-2.5 text-sm font-medium transition-all duration-200 active:scale-[0.98]',
          navLinkSurface(isActive, trackerIncomplete),
        ].join(' ')}
        href={ctx.item.href}
        title={
          trackerIncomplete
            ? ctx.t(
                issueTrackerProviderMessageKey(
                  'admin.shell.trackerIncompleteTitle',
                  ctx.issueTrackerProviderKind
                )
              )
            : undefined
        }
      >
        <Icon className="h-4 w-4 shrink-0" name={ctx.item.icon} />
        <span className="min-w-0 flex-1 truncate">{ctx.t(ctx.item.labelKey)}</span>
        {trackerIncomplete ? <Icon aria-hidden className="h-3.5 w-3.5 shrink-0" name="alert-triangle" /> : null}
      </Link>
    </li>
  );
}
