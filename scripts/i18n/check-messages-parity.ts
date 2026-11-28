import { readFile } from 'node:fs/promises';
import path from 'node:path';
import process from 'node:process';

import { enMessages } from '@/lib/i18n/messages/en';
import { analyzeEnglishLeafQuality } from '@/lib/i18n/messages/englishMessageQuality';
import { kkMessages } from '@/lib/i18n/messages/kk';
import { collectLeafKeys } from '@/lib/i18n/messages/messageTree';
import { ruMessages } from '@/lib/i18n/messages/ru';

const ALLOWLIST_PATH = path.join(process.cwd(), 'scripts/i18n/english-quality-allowlist.json');

interface AllowlistFile {
  allowEmptyKeys?: string[];
  allowPlaceholderKeys?: string[];
}

async function loadAllowlist(): Promise<{ allowEmptyKeys: Set<string>; allowPlaceholderKeys: Set<string> }> {
  try {
    const raw = await readFile(ALLOWLIST_PATH, 'utf8');
    const data = JSON.parse(raw) as AllowlistFile;
    const empty = Array.isArray(data.allowEmptyKeys) ? data.allowEmptyKeys : [];
    const ph = Array.isArray(data.allowPlaceholderKeys) ? data.allowPlaceholderKeys : [];
    return {
      allowEmptyKeys: new Set(empty),
      allowPlaceholderKeys: new Set(ph),
    };
  } catch (e) {
    const err = e as NodeJS.ErrnoException;
    if (err.code === 'ENOENT') {
      return { allowEmptyKeys: new Set(), allowPlaceholderKeys: new Set() };
    }
    throw e;
  }
}

function reportMissing(label: string, missing: string[]): void {
  if (missing.length === 0) return;
  console.error(`Missing in ${label} (${missing.length}):`);
  for (const k of missing) console.error(`- ${k}`);
}

function checkParity(): boolean {
  const ruKeys = new Set(collectLeafKeys(ruMessages));
  let ok = true;

  for (const [label, messages] of [
    ['en', enMessages],
    ['kk', kkMessages],
  ] as const) {
    const keys = new Set(collectLeafKeys(messages));
    const missingInLocale = [...ruKeys].filter((k) => !keys.has(k)).sort();
    const missingInRu = [...keys].filter((k) => !ruKeys.has(k)).sort();
    if (missingInLocale.length === 0 && missingInRu.length === 0) continue;
    ok = false;
    console.error(`i18n parity FAILED: ru/${label} message catalogs diverged.`);
    reportMissing(label, missingInLocale);
    reportMissing('ru', missingInRu);
  }

  if (ok) console.warn('i18n parity OK: ru/en/kk message catalogs have identical leaf keys.');
  return ok;
}

async function main(): Promise<void> {
  const parityOk = checkParity();
  if (!parityOk) {
    process.exitCode = 1;
    return;
  }

  const { allowEmptyKeys, allowPlaceholderKeys } = await loadAllowlist();
  const issues = analyzeEnglishLeafQuality(enMessages, { allowEmptyKeys, allowPlaceholderKeys });

  if (issues.length === 0) {
    console.warn('i18n English quality OK: no empty leaves or obvious TODO/TBD/FIXME placeholders.');
    return;
  }

  console.error(`i18n English quality FAILED (${issues.length} issue(s)).`);
  for (const i of issues) {
    console.error(`- [${i.kind}] ${i.key}: ${i.detail}`);
  }
  console.error(`Allow documented exceptions in ${path.relative(process.cwd(), ALLOWLIST_PATH)}`);
  process.exitCode = 1;
}

main().catch((err) => {
  console.error('[check:i18n] failed', err);
  process.exitCode = 1;
});
