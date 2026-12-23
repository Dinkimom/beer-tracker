import { describe, expect, it } from 'vitest';

import {
  collectFindings,
  compareWithBaseline,
  isBlocking,
  toBaseline,
  type AuditSeverity,
  type PnpmAuditReport,
} from './auditGate';

function report(
  ...advisories: { ghsa?: string; id: number; module: string; severity: AuditSeverity }[]
): PnpmAuditReport {
  return {
    advisories: Object.fromEntries(
      advisories.map((advisory) => [
        String(advisory.id),
        {
          findings: [{ paths: [`.>${advisory.module}`], version: '1.0.0' }],
          github_advisory_id: advisory.ghsa ?? null,
          id: advisory.id,
          module_name: advisory.module,
          patched_versions: '>=2.0.0',
          severity: advisory.severity,
          title: `${advisory.module} issue`,
          url: `https://example.test/${advisory.id}`,
        },
      ])
    ),
  };
}

const nextCritical = { ghsa: 'GHSA-next', id: 1, module: 'next', severity: 'critical' as const };
const axiosHigh = { ghsa: 'GHSA-axios', id: 2, module: 'axios', severity: 'high' as const };
const eslintHigh = { ghsa: 'GHSA-mm', id: 3, module: 'minimatch', severity: 'high' as const };
const viteCritical = { ghsa: 'GHSA-vite', id: 4, module: 'vite', severity: 'critical' as const };
const lodashModerate = { ghsa: 'GHSA-lodash', id: 5, module: 'lodash', severity: 'moderate' as const };

describe('collectFindings', () => {
  it('splits prod and dev-only findings, prod wins for shared advisories', () => {
    const findings = collectFindings(report(nextCritical, axiosHigh), report(nextCritical, axiosHigh, eslintHigh));
    expect(findings.map((finding) => [finding.module, finding.scope])).toEqual([
      ['next', 'prod'],
      ['axios', 'prod'],
      ['minimatch', 'dev'],
    ]);
  });

  it('falls back to npm id when GHSA is missing', () => {
    const [finding] = collectFindings(report({ id: 42, module: 'x', severity: 'high' }), {});
    expect(finding.id).toBe('npm-42');
    expect(finding.path).toBe('.>x');
  });
});

describe('isBlocking', () => {
  it('blocks high+ in prod and only critical in dev', () => {
    expect(isBlocking({ scope: 'prod', severity: 'high' })).toBe(true);
    expect(isBlocking({ scope: 'prod', severity: 'moderate' })).toBe(false);
    expect(isBlocking({ scope: 'dev', severity: 'high' })).toBe(false);
    expect(isBlocking({ scope: 'dev', severity: 'critical' })).toBe(true);
  });
});

describe('baseline ratchet', () => {
  const findings = collectFindings(
    report(nextCritical, axiosHigh, lodashModerate),
    report(nextCritical, axiosHigh, lodashModerate, eslintHigh, viteCritical)
  );

  it('keeps only blocking findings in baseline, sorted', () => {
    expect(Object.keys(toBaseline(findings))).toEqual(['GHSA-axios axios', 'GHSA-next next', 'GHSA-vite vite']);
  });

  it('passes when nothing new appeared', () => {
    expect(compareWithBaseline(findings, toBaseline(findings))).toEqual({ added: [], fixed: [] });
  });

  it('reports a new blocking finding once and closed ones as fixed', () => {
    const baseline = toBaseline(findings);
    const later = collectFindings(
      report(axiosHigh, { ...axiosHigh, id: 6 }, { ghsa: 'GHSA-new', id: 7, module: 'zod', severity: 'high' }),
      report(axiosHigh, viteCritical)
    );
    const { added, fixed } = compareWithBaseline(later, baseline);
    expect(added.map((finding) => finding.id)).toEqual(['GHSA-new']);
    expect(fixed).toEqual(['GHSA-next next']);
  });
});
