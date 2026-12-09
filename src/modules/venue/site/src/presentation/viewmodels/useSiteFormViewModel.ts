import { useQuery } from "@tanstack/react-query";
import { SYSTEM_PERMISSIONS } from "@core/common/types/permissions";
import { useActiveTenantScopeKey } from "@core/hooks/use-active-tenant-scope";
import { usePermission } from "@core/hooks/use-permission";
import { useAppStore } from "@core/store/useAppStore";
import { venueContainer } from "@modules/venue/di";
import type { SiteBranchOption } from "../../domain/interfaces/ISiteRepository";

const EMPTY_BRANCHES: SiteBranchOption[] = [];

/**
 * Provides tenant-scoped site list and authorized branch lookup queries for Site form dialogs.
 */
export function useSiteFormViewModel(enabled: boolean) {
  const tenantScope = useActiveTenantScopeKey("no-tenant");
  const isAuthenticated = useAppStore((s) => s.isAuthenticated);
  const canViewBranches = usePermission(SYSTEM_PERMISSIONS.BRANCH_VIEW);

  const { data: sites } = useQuery({
    queryKey: ["sites", "list", tenantScope],
    queryFn: async () => {
      const response = await venueContainer.siteRepository.getAll({ page: 1, pageSize: 100 });
      return response.items;
    },
    enabled,
  });

  const { data: branches = EMPTY_BRANCHES, isLoading: isLoadingBranches } = useQuery({
    queryKey: ["sites", "branches", tenantScope],
    queryFn: async () => {
      if (typeof venueContainer.siteRepository.listBranches !== "function") {
        return EMPTY_BRANCHES;
      }
      try {
        return await venueContainer.siteRepository.listBranches();
      } catch {
        return EMPTY_BRANCHES;
      }
    },
    enabled: enabled && (!isAuthenticated || canViewBranches),
    staleTime: 60_000,
  });

  return {
    sites,
    branches,
    isLoadingBranches,
  };
}
