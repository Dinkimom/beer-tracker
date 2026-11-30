import type { ReactNode } from 'react';

import { hPage, muted } from '@/features/admin/adminUiTokens';

interface AdminPageHeaderProps {
  actions?: ReactNode;
  description?: string;
  title: string;
  titleId?: string;
}

/** Заголовок страницы админки: название и пояснение слева, действия справа, линия под ним — до разделов. */
export function AdminPageHeader({ actions, description, title, titleId }: AdminPageHeaderProps) {
  return (
    <header className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 border-b border-gray-200 pb-5 dark:border-gray-700">
      <div className="min-w-0">
        <h1 className={hPage} id={titleId}>
          {title}
        </h1>
        {description ? <p className={`mt-1 max-w-2xl ${muted}`}>{description}</p> : null}
      </div>
      {actions ? <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div> : null}
    </header>
  );
}
