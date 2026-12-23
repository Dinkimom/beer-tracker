/**
 * Security gate по `pnpm audit` (AGENTS.md, «Безопасность»): чистые функции без запуска pnpm.
 *
 * Политика: в прод-зависимостях блокируют high и critical, в dev-зависимостях (сборка, линтеры,
 * тесты — код, который исполняется на машинах разработчиков и в CI) — critical. Сегодняшний долг
 * заморожен в `.security-baseline.json` и может только уменьшаться.
 */

export type AuditSeverity = 'critical' | 'high' | 'info' | 'low' | 'moderate';
export type AuditScope = 'dev' | 'prod';

/** Срез ответа `pnpm audit --json`, который нужен gate. */
export interface PnpmAuditReport {
  advisories?: Record<
    string,
    {
      findings?: { paths?: string[]; version?: string }[];
      github_advisory_id?: string | null;
      id: number;
      module_name: string;
      patched_versions?: string;
      severity: AuditSeverity;
      title: string;
      url?: string;
    }
  >;
}

export interface AuditFinding {
  /** GHSA-id, без него — `npm-<id>`. */
  id: string;
  module: string;
  patched: string;
  /** Первый путь до пакета: через какую прямую зависимость он пришёл. */
  path: string;
  scope: AuditScope;
  severity: AuditSeverity;
  title: string;
  url: string;
}

/** Запись baseline: ключ — `<id> <module>`, значение — чтобы diff baseline читался без справочника. */
export type SecurityBaseline = Record<string, { scope: AuditScope; severity: AuditSeverity; title: string }>;

const BLOCKING: Record<AuditScope, ReadonlySet<AuditSeverity>> = {
  dev: new Set(['critical']),
  prod: new Set(['critical', 'high']),
};

function findingKey(finding: Pick<AuditFinding, 'id' | 'module'>): string {
  return `${finding.id} ${finding.module}`;
}

function toFindings(report: PnpmAuditReport, scope: AuditScope): AuditFinding[] {
  return Object.values(report.advisories ?? {}).map((advisory) => ({
    id: advisory.github_advisory_id?.trim() || `npm-${advisory.id}`,
    module: advisory.module_name,
    patched: advisory.patched_versions ?? '',
    path: advisory.findings?.[0]?.paths?.[0] ?? '',
    scope,
    severity: advisory.severity,
    title: advisory.title,
    url: advisory.url ?? '',
  }));
}

/**
 * Находки обоих прогонов: `prod` — из `pnpm audit --prod`, остальное из полного прогона — `dev`.
 * Одна и та же уязвимость в прод-дереве считается прод-находкой, даже если пакет есть и в dev.
 */
export function collectFindings(prodReport: PnpmAuditReport, fullReport: PnpmAuditReport): AuditFinding[] {
  const prod = toFindings(prodReport, 'prod');
  const prodKeys = new Set(prod.map(findingKey));
  const dev = toFindings(fullReport, 'dev').filter((finding) => !prodKeys.has(findingKey(finding)));
  return [...prod, ...dev];
}

export function isBlocking(finding: Pick<AuditFinding, 'scope' | 'severity'>): boolean {
  return BLOCKING[finding.scope].has(finding.severity);
}

export function toBaseline(findings: readonly AuditFinding[]): SecurityBaseline {
  const entries = findings
    .filter(isBlocking)
    .map((finding) => [findingKey(finding), { scope: finding.scope, severity: finding.severity, title: finding.title }] as const)
    .sort(([a], [b]) => a.localeCompare(b));
  return Object.fromEntries(entries);
}

interface AuditComparison {
  /** Блокирующие находки, которых нет в baseline: валят проверку. */
  added: AuditFinding[];
  /** Ключи baseline, которых больше нет: уязвимость закрыта, baseline можно переснять. */
  fixed: string[];
}

export function compareWithBaseline(findings: readonly AuditFinding[], baseline: SecurityBaseline): AuditComparison {
  const blocking = findings.filter(isBlocking);
  const current = new Set(blocking.map(findingKey));
  const seen = new Set<string>();
  const added = blocking.filter((finding) => {
    const key = findingKey(finding);
    if (key in baseline || seen.has(key)) return false;
    seen.add(key);
    return true;
  });
  const fixed = Object.keys(baseline).filter((key) => !current.has(key));
  return { added, fixed };
}
