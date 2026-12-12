import { query } from '@/lib/db';

export interface PlanPatchApplyResultRow {
  appliedAt: string;
  items: unknown[];
  proposalId: string;
  via: string;
}

interface Scope {
  organizationId: string;
  ownerId: string;
  sprintId: number;
}

/**
 * Одна запись на владельца в спринте. Тот же черновик (карточки принимают по одной) — операции
 * дописываются; другой черновик — запись заменяется.
 */
export async function savePlanPatchApplyResult(
  input: Scope & { items: readonly unknown[]; proposalId: string; via: string }
): Promise<void> {
  await query(
    `INSERT INTO plan_patch_apply_results (organization_id, sprint_id, owner_id, proposal_id, via, items)
     VALUES ($1::uuid, $2, $3, $4, $5, $6::jsonb)
     ON CONFLICT (organization_id, sprint_id, owner_id) DO UPDATE
     SET items = CASE
           WHEN plan_patch_apply_results.proposal_id = EXCLUDED.proposal_id
             THEN plan_patch_apply_results.items || EXCLUDED.items
           ELSE EXCLUDED.items
         END,
         proposal_id = EXCLUDED.proposal_id,
         via = EXCLUDED.via,
         applied_at = CURRENT_TIMESTAMP`,
    [input.organizationId, input.sprintId, input.ownerId, input.proposalId, input.via, JSON.stringify(input.items)]
  );
}

export async function loadPlanPatchApplyResult(input: Scope): Promise<PlanPatchApplyResultRow | null> {
  const result = await query<{ applied_at: Date | string; items: unknown; proposal_id: string; via: string }>(
    `SELECT proposal_id, via, items, applied_at
     FROM plan_patch_apply_results
     WHERE organization_id = $1::uuid AND sprint_id = $2 AND owner_id = $3`,
    [input.organizationId, input.sprintId, input.ownerId]
  );
  const row = result.rows[0];
  if (!row) {
    return null;
  }
  return {
    appliedAt: new Date(row.applied_at).toISOString(),
    items: Array.isArray(row.items) ? row.items : [],
    proposalId: row.proposal_id,
    via: row.via,
  };
}
