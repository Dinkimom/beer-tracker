'use client';

import type { TrackerOAuthProviderKind } from '@/components/TrackerOAuthConnectButton';

import { AtlassianLogoIcon } from '@/components/AtlassianLogoIcon';
import { Icon } from '@/components/Icon';
import { YandexLogoIcon } from '@/components/YandexLogoIcon';

interface TrackerOAuthConnectedNoteProps {
  /** После подключения идёт вход: вместо галочки — индикатор. */
  busy?: boolean;
  label: string;
  provider: TrackerOAuthProviderKind;
}

/** Аккаунт подключён через OAuth: строка на месте кнопки `TrackerOAuthConnectButton`. */
export function TrackerOAuthConnectedNote({ busy = false, label, provider }: TrackerOAuthConnectedNoteProps) {
  return (
    <div
      className="flex min-h-10 items-center gap-3 rounded-lg border border-ds-border-subtle bg-gray-50 px-3 py-2 text-sm text-gray-900 dark:bg-gray-900/40 dark:text-gray-100"
      role="status"
    >
      {provider === 'tracker' ? (
        <YandexLogoIcon className="h-5 w-5 shrink-0" />
      ) : (
        <AtlassianLogoIcon className="h-5 w-5 shrink-0" />
      )}
      <span className="min-w-0 flex-1 break-words">{label}</span>
      {busy ? (
        <Icon className="h-4 w-4 shrink-0 animate-spin text-ds-text-muted" name="loader" />
      ) : (
        <Icon className="h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-400" name="check-circle" />
      )}
    </div>
  );
}
