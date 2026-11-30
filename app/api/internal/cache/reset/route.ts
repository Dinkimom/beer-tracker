import { NextResponse } from 'next/server';

import { apiCache } from '@/lib/cache';
import { syncCronSecretFromRequest, verifySyncCronSecret } from '@/lib/env';

/**
 * POST /api/internal/cache/reset
 * Сбросить кэш ответов трекера в памяти сервера (доступ по SYNC_CRON_SECRET). Нужен, когда данные
 * поменялись в обход приложения: стенд регресса откатывает базы к снимку (scripts/e2e/stand.sh restore).
 */
export function POST(request: Request): NextResponse {
  if (!verifySyncCronSecret(syncCronSecretFromRequest(request))) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  apiCache.clear();
  return NextResponse.json({ ok: true });
}
