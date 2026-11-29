import type { PlannerTrackerField } from '@/lib/tracker/plannerTrackerFieldOptions';

import { useQuery } from '@tanstack/react-query';

import { useProductTenantOrganizations } from '@/hooks/useProductTenantOrganizations';
import { fetchPlannerTrackerFields } from '@/lib/api/plannerTrackerFields';

const NO_FIELDS: PlannerTrackerField[] = [];

/** Каталог полей трекера организации: названия и типы полей для карточки и панели задачи. */
export function usePlannerTrackerFields(): {
  fields: PlannerTrackerField[];
  organizationId: string | null;
  status: 'loading' | 'ready' | 'unavailable';
} {
  const { activeOrganizationId, sessionLoading } = useProductTenantOrganizations({ pollIntervalMs: 0 });
  const query = useQuery({
    enabled: Boolean(activeOrganizationId),
    queryFn: () => fetchPlannerTrackerFields(activeOrganizationId ?? ''),
    queryKey: ['planner-tracker-fields', activeOrganizationId],
    staleTime: 5 * 60 * 1000,
  });
  const fields = query.data ?? NO_FIELDS;
  if (query.isLoading || sessionLoading) {
    return { fields, organizationId: activeOrganizationId, status: 'loading' };
  }
  return {
    fields,
    organizationId: activeOrganizationId,
    status: !activeOrganizationId || query.isError ? 'unavailable' : 'ready',
  };
}
