import type { Page, TestInfo } from '@playwright/test';

import fs from 'node:fs';
import path from 'node:path';

import { expect } from '@playwright/test';

import { collectFindings, type Finding } from './detectors';

/**
 * Сверка находок детекторов с известными: файл — ключ «правило · элемент» → сколько раз.
 * Падает на новых находках и на исчезнувших (исправил — убери из списка: `E2E_AUDIT_UPDATE=1`).
 * Общая для аудита демо (`screens.spec.ts`) и админки на стенде (`e2e/stand/admin.audit.ts`).
 */
const UPDATE = Boolean(process.env.E2E_AUDIT_UPDATE);

type Counts = Record<string, number>;

const keyOf = (finding: Finding) => `${finding.rule} · ${finding.element}`;

function countByKey(findings: Finding[]): Counts {
  const counts: Counts = {};
  for (const finding of findings) counts[keyOf(finding)] = (counts[keyOf(finding)] ?? 0) + 1;
  return Object.fromEntries(Object.entries(counts).sort(([a], [b]) => a.localeCompare(b)));
}

function readKnown(file: string): Counts {
  return fs.existsSync(file) ? (JSON.parse(fs.readFileSync(file, 'utf8')) as Counts) : {};
}

/** Прогнать детекторы по текущему состоянию страницы и сверить с `file`. `label` — экран в тексте падения. */
export async function expectKnownFindings(
  page: Page,
  testInfo: TestInfo,
  options: { file: string; label: string; language: 'en' | 'ru'; updateCommand: string }
): Promise<void> {
  const { file, label } = options;
  const findings = await collectFindings(page, options.language);
  const counts = countByKey(findings);
  await testInfo.attach('findings.json', { body: JSON.stringify(findings, null, 2), contentType: 'application/json' });
  await testInfo.attach('screen.png', { body: await page.screenshot(), contentType: 'image/png' });

  if (UPDATE) {
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, `${JSON.stringify(counts, null, 2)}\n`);
    return;
  }

  const known = readKnown(file);
  const fresh = findings
    .filter((finding) => (counts[keyOf(finding)] ?? 0) > (known[keyOf(finding)] ?? 0))
    .map((finding) => `${keyOf(finding)} — ${finding.detail}`);
  const gone = Object.keys(known).filter((key) => (counts[key] ?? 0) < known[key]);

  expect([...new Set(fresh)], `новые проблемы интерфейса на ${label}`).toEqual([]);
  expect(gone, `исправлено — убрать из ${path.relative(process.cwd(), file)}: ${options.updateCommand}`).toEqual([]);
}
