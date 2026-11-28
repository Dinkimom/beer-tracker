'use client';

import type { ReactNode } from 'react';

import { OtorvaCredentialsFields } from '@/components/OtorvaCredentialsFields';
import { AdminInlineAlert } from '@/features/admin/components/AdminInlineAlert';

/** Встроенный трекер: email и пароль вместо вставки токена (обмен — при отправке формы). */
export function AuthSetupOtorvaSection({ error, isLoading }: { error: string; isLoading: boolean }): ReactNode {
  return (
    <>
      <OtorvaCredentialsFields disabled={isLoading} idPrefix="auth" />
      {error ? <AdminInlineAlert variant="error">{error}</AdminInlineAlert> : null}
    </>
  );
}
