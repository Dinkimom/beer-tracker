'use client';

import type { ReactNode } from 'react';

import { BeerTrackerLogoButton } from '@/components/BeerTrackerLogoButton';
import { LanguageSelector } from '@/components/LanguageSelector';

/**
 * Экран вне приложения (вход, первичная настройка, согласие MCP): тот же холст и бренд в том же углу,
 * что у шапки планера, содержимое — по центру.
 */
export function AuthBackground({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col bg-ds-canvas">
      <header className="flex shrink-0 items-center justify-between gap-4 px-4 py-3 sm:px-6">
        <BeerTrackerLogoButton />
        <LanguageSelector />
      </header>
      {/* Нижний отступ равен высоте шапки: карточка стоит по центру окна, а не остатка под шапкой. */}
      <main className="flex flex-1 items-start justify-center px-4 pb-14 pt-4 sm:items-center sm:pt-0">
        {children}
      </main>
    </div>
  );
}
