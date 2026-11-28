'use client';

import type { ReactNode } from 'react';

import { Icon } from '@/components/Icon';

interface AuthCardProps {
  /** Заголовок и пояснение по центру — экран с парой логотипов сверху (согласие MCP). */
  centered?: boolean;
  children?: ReactNode;
  description?: ReactNode;
  /** Ссылка под карточкой: «Уже есть аккаунт?», «Открыть админку». */
  footer?: ReactNode;
  /** Идёт загрузка: индикатор с этой подписью; остальное в это время не передают. */
  loading?: string;
  /** Блок над заголовком. */
  media?: ReactNode;
  title?: string;
}

/** Карточка экрана входа: панель как в планере (тонкая рамка, без стекла), заголовок с пояснением и форма. */
export function AuthCard({
  centered = false,
  children,
  description,
  footer,
  loading,
  media,
  title,
}: AuthCardProps) {
  const align = centered ? 'text-center' : '';
  return (
    <div className="w-full max-w-md">
      <div className="rounded-xl border border-ds-border-subtle bg-white p-6 shadow-sm sm:p-8 dark:bg-gray-800">
        {loading ? (
          <div className="flex min-h-[200px] flex-col items-center justify-center gap-3 text-ds-text-muted">
            <Icon className="h-7 w-7 animate-spin text-blue-600 dark:text-blue-400" name="loader" />
            <p className="text-sm">{loading}</p>
          </div>
        ) : null}
        {media ? <div className="mb-6">{media}</div> : null}
        {title ? (
          <h1 className={`text-xl font-semibold text-gray-900 dark:text-gray-100 ${align}`}>{title}</h1>
        ) : null}
        {description ? (
          <p className={`mt-1.5 text-sm leading-relaxed text-ds-text-muted ${align}`}>{description}</p>
        ) : null}
        {children ? <div className={title ? 'mt-6' : ''}>{children}</div> : null}
      </div>
      {footer ? <div className="mt-4 text-center text-sm text-ds-text-muted">{footer}</div> : null}
    </div>
  );
}

/** Ссылка в тексте экрана входа/регистрации. */
export const authTextLinkClassName =
  'font-medium text-blue-600 underline-offset-2 hover:underline dark:text-blue-400';
