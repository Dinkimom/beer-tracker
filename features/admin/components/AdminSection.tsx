import type { ReactNode } from 'react';

interface AdminSectionProps {
  /** Действие раздела («Добавить участника») — справа в строке названия. */
  actions?: ReactNode;
  children: ReactNode;
  /** Счётчик рядом с названием: сколько строк в списке раздела. */
  count?: number;
  description?: string;
  /** Форма: держит читаемую ширину. Таблицы идут на всю ширину страницы. */
  narrow?: boolean;
  title: string;
}

/**
 * Раздел страницы админки: строка названия с действием, под ней содержимое. Разделы идут друг под
 * другом через линию, без вложенных карточек: фон у панели страницы один.
 */
export function AdminSection({ actions, children, count, description, narrow = false, title }: AdminSectionProps) {
  return (
    <section className="border-b border-gray-200 py-5 last:border-b-0 dark:border-gray-700">
      <div className="mb-3 flex min-h-8 flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <div className="min-w-0">
          <h2 className="flex items-center gap-2 text-sm font-semibold text-gray-900 dark:text-gray-100">
            {title}
            {count ? (
              <span className="rounded-full bg-gray-100 px-2 py-0.5 text-xs font-normal text-ds-text-muted dark:bg-white/[0.06]">
                {count}
              </span>
            ) : null}
          </h2>
          {description ? <p className="mt-1 text-sm leading-relaxed text-ds-text-muted">{description}</p> : null}
        </div>
        {actions ? <div className="flex shrink-0 gap-2">{actions}</div> : null}
      </div>
      <div className={narrow ? 'max-w-3xl' : undefined}>{children}</div>
    </section>
  );
}
