/**
 * Security gate по уязвимым зависимостям (AGENTS.md, «Безопасность»).
 *
 *   pnpm security:audit            — новые high/critical в прод и critical в dev валят проверку
 *   pnpm security:audit:baseline   — переснять `.security-baseline.json` (после обновления зависимостей — закоммитить)
 *   pnpm security:audit --report   — все находки high+ с путём и версией, где исправлено
 */
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';

import {
  collectFindings,
  compareWithBaseline,
  isBlocking,
  toBaseline,
  type AuditFinding,
  type PnpmAuditReport,
  type SecurityBaseline,
} from './auditGate';

const ROOT = path.resolve(__dirname, '../..');
const BASELINE_FILE = path.join(ROOT, '.security-baseline.json');

function print(line: string): void {
  process.stdout.write(`${line}\n`);
}

/** `pnpm audit` выходит с 1, когда находки есть: это не ошибка, ошибка — ответ без `advisories`. */
function runAudit(extraArgs: string[]): PnpmAuditReport {
  const result = spawnSync('pnpm', ['audit', '--json', ...extraArgs], {
    cwd: ROOT,
    encoding: 'utf8',
    maxBuffer: 256 * 1024 * 1024,
  });
  let parsed: (PnpmAuditReport & { error?: unknown }) | null = null;
  try {
    parsed = JSON.parse(result.stdout) as PnpmAuditReport & { error?: unknown };
  } catch {
    parsed = null;
  }
  if (!parsed || parsed.error || !parsed.advisories) {
    const reason = parsed?.error ? JSON.stringify(parsed.error) : result.stderr.trim() || result.stdout.slice(0, 500);
    throw new Error(`pnpm audit ${extraArgs.join(' ')} не вернул отчёт: ${reason}`);
  }
  return parsed;
}

function loadFindings(): AuditFinding[] {
  return collectFindings(runAudit(['--prod']), runAudit([]));
}

function readBaseline(): SecurityBaseline {
  return existsSync(BASELINE_FILE) ? (JSON.parse(readFileSync(BASELINE_FILE, 'utf8')) as SecurityBaseline) : {};
}

function describe(finding: AuditFinding): string {
  return [
    `${finding.severity} [${finding.scope}] ${finding.module}: ${finding.title}`,
    `    ${finding.id} ${finding.url}`,
    `    путь ${finding.path}, исправлено в ${finding.patched || '—'}`,
  ].join('\n');
}

function check(): number {
  const { added, fixed } = compareWithBaseline(loadFindings(), readBaseline());
  if (fixed.length > 0) {
    print(`Закрыто уязвимостей: ${fixed.length} — обновите baseline: pnpm security:audit:baseline`);
    for (const key of fixed) print(`  ${key}`);
  }
  if (added.length > 0) {
    for (const finding of added) console.error(`новая: ${describe(finding)}`);
    console.error(
      '\nНовые уязвимости в зависимостях. Обновите пакет до исправленной версии (прямая зависимость — в package.json, ' +
        'транзитивная — через обновление родителя или pnpm.overrides). В baseline — только если исправления нет ' +
        'и уязвимый код у нас не исполняется, с причиной в описании коммита (AGENTS.md, «Безопасность»).'
    );
    return 1;
  }
  print('security:audit: новых уязвимостей нет.');
  return 0;
}

function updateBaseline(): number {
  const baseline = toBaseline(loadFindings());
  writeFileSync(BASELINE_FILE, `${JSON.stringify(baseline, null, 2)}\n`);
  print(`.security-baseline.json: ${Object.keys(baseline).length} записей.`);
  return 0;
}

function report(): number {
  const findings = loadFindings().filter((finding) => finding.severity === 'critical' || finding.severity === 'high');
  const baseline = readBaseline();
  print(`Находок high+: ${findings.length}, блокирующих: ${findings.filter(isBlocking).length}, в baseline: ${Object.keys(baseline).length}.\n`);
  for (const finding of findings) print(describe(finding));
  return 0;
}

const mode = process.argv[2];
try {
  process.exitCode = mode === '--update-baseline' ? updateBaseline() : mode === '--report' ? report() : check();
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 2;
}
