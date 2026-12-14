"use client";

import { useQuery } from "@tanstack/react-query";
import { useAppStore } from "@core/store/useAppStore";
import { getCrmContainer } from "../../../../di";
import type { CrmAccessScopeSummaryData } from "../../types/crmSettingsSharedTypes";
import { useCrmTenantScope, useSafeQueryClient } from "../utils/useSafeQueryClient";

const DEFAULT_SCOPE_SUMMARY: CrmAccessScopeSummaryData = {
  effectiveScope: "own",
  provenanceLabel: null,
  hasRestrictedPipelines: false,
  canFilterByOwner: false,
  canFilterByTeam: false,
  canViewUnassigned: false,
};

/**
 * Fetches the caller's server-authoritative CRM record access scope ceiling
 * (`GET /api/v1/crm/settings/access-scope`) scoped by tenant and user ID.
 */
export function useCrmAccessScope(entityType?: string) {
  const safeQueryClient = useSafeQueryClient();
  const { tenantId, userId, cacheScope: crmCacheScope, isScopeReady = true } = useCrmTenantScope();
  const cacheScope = crmCacheScope ?? tenantId;
  const isAuthenticated = useAppStore((s) => Boolean(s.isAuthenticated && s.user));

  const query = useQuery<CrmAccessScopeSummaryData>(
    {
      queryKey: ["crm", "access-scope", cacheScope, userId, entityType ?? "all"],
      queryFn: async () => {
        const repo = getCrmContainer().settingsRepository;
        if (typeof repo?.getAccessScope === "function") {
          return repo.getAccessScope(entityType);
        }
        return DEFAULT_SCOPE_SUMMARY;
      },
      enabled: isAuthenticated && isScopeReady,
      staleTime: 60_000,
    },
    safeQueryClient,
  );

  return {
    scopeSummary: query.data ?? DEFAULT_SCOPE_SUMMARY,
    isLoading: query.isLoading,
    refetch: query.refetch,
  };
}
