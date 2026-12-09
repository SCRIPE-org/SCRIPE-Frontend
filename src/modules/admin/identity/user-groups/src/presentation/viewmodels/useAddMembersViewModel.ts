"use client";

import { useQuery } from "@tanstack/react-query";
import { useActiveTenantScopeKey } from "@core/hooks/use-active-tenant-scope";
import { useI18n } from "@core/providers/i18n-provider";
import { identityContainer } from "@modules/identity/di";

interface UseAddMembersViewModelProps {
  groupId: string;
  tenantId?: string;
  open: boolean;
}

/**
 * React hook/ViewModel orchestrating state and data flows for add members view model.
 * Manages TanStack Query hooks, query cache keys, and repository fetch requests.
 */
export function useAddMembersViewModel({ groupId, tenantId, open }: UseAddMembersViewModelProps) {
  const { t, language } = useI18n();
  const activeTenantScope = useActiveTenantScopeKey();

  // Fetch all admins (scoped to tenant if specified)
  const { data: adminsData, isLoading } = useQuery({
    queryKey: ["admins-for-group", groupId, tenantId ?? activeTenantScope],
    queryFn: () =>
      tenantId
        ? identityContainer.adminRepository.getByTenantId(tenantId, {
            page: 1,
            pageSize: 100,
            isActive: true,
          })
        : identityContainer.adminRepository.getAll({
            page: 1,
            pageSize: 100,
            isActive: true,
          }),
    enabled: open,
  });

  return {
    t,
    language,
    adminsData,
    isLoading,
  };
}
