import { findOrganizationById } from '@/lib/organizations';
import { readPlannerTimelineScale, type PlannerTimelineScale } from '@/lib/plannerTimelineScale';

/**
 * Шкала планера организации (частей в дне, единица оценки) для серверного кода.
 * Активная шкала (`getPartsPerDay()`) живёт только в браузере: на сервере она всегда по умолчанию.
 */
export async function loadOrgPlannerScale(organizationId: string): Promise<PlannerTimelineScale> {
  const org = await findOrganizationById(organizationId);
  return readPlannerTimelineScale(org?.settings);
}
