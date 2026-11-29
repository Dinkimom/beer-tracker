'use client';

import type { ReactNode } from 'react';

import { useId, useState } from 'react';

import { Icon } from '@/components/Icon';

interface TaskInfoSidebarSectionProps {
  children: ReactNode;
  /** Счётчик рядом с заголовком: число полей, «2/5» у чеклиста. */
  count?: string;
  title: string;
}

/** Сворачиваемый блок панели задачи: «Сведения», «Поля трекера», «Описание», «Чеклист». */
export function TaskInfoSidebarSection({ children, count, title }: TaskInfoSidebarSectionProps) {
  const [open, setOpen] = useState(true);
  const contentId = useId();

  return (
    <section className="border-t border-ds-border-subtle py-2 first:border-t-0">
      <button
        aria-controls={contentId}
        aria-expanded={open}
        className="-mx-2 flex w-[calc(100%+1rem)] cursor-pointer items-center gap-1.5 rounded-md px-2 py-1.5 text-left text-sm font-semibold text-gray-900 transition-colors hover:bg-gray-100 active:bg-gray-200 dark:text-gray-100 dark:hover:bg-gray-700 dark:active:bg-gray-600"
        type="button"
        onClick={() => setOpen((value) => !value)}
      >
        <Icon
          className={`h-4 w-4 shrink-0 text-ds-text-muted transition-transform duration-200 ${open ? '' : '-rotate-90'}`}
          name="chevron-down"
        />
        <span className="min-w-0 truncate">{title}</span>
        {count ? <span className="shrink-0 text-xs font-medium text-ds-text-muted">{count}</span> : null}
      </button>
      {open ? (
        <div className="pb-1" id={contentId}>
          {children}
        </div>
      ) : null}
    </section>
  );
}
