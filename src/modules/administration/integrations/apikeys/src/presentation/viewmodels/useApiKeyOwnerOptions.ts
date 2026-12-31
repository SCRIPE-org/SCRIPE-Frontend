/**
 * Tenant-scoped API Key Owner Options ViewModel (`GET /api/v1/integrations/apikeys/owner-options`).
 *
 * Returns strictly non-PII active tenant-member steward options `{ userId, displayName, initials }`
 * gated on `apikeys.create || apikeys.update`. Degrades gracefully to `[]` on 403/404/501 and
 * purges cached entries for the active scope when disabled or access is lost.
 */
"use client";

import { useLayoutEffect } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useModuleQueryScope } from "@core/cache";
import { usePermission } from "@core/hooks/use-permission";
import { integrationsContainer } from "@modules/integrations/di";
import { INTEGRATIONS_PERMISSIONS } from "@modules/integrations/permission-constants";
import type { ApiKeyOwnerOption } from "../../domain/entities/ApiKeyInsights";

function getHttpStatus(error: unknown): number | undefined {
  if (!error || typeof error !== "object") return undefined;
  if ("status" in error && typeof error.status === "number") return error.status;
  if ("statusCode" in error && typeof error.statusCode === "number") return error.statusCode;
  if ("details" in error && error.details && typeof error.details === "object") {
    const details = error.details as Record<string, unknown>;
    if (typeof details.statusCode === "number") return details.statusCode;
    if (typeof details.status === "number") return details.status;
  }
  if ("response" in error && error.response && typeof error.response === "object") {
    const response = error.response as Record<string, unknown>;
    if (typeof response.status === "number") return response.status;
  }
  return undefined;
}

function isGracefulFallbackStatus(status: number | undefined): boolean {
  return status === 401 || status === 403 || status === 404 || status === 501;
}

export const apiKeyOwnerOptionsKeys = {
  all: ["apikeys", "owner-options"] as const,
  scoped: (tenantScope: string) => ["apikeys", "owner-options", tenantScope] as const,
};

export interface UseApiKeyOwnerOptionsResult {
  options: ApiKeyOwnerOption[];
  isLoading: boolean;
  isUnavailable: boolean;
}

export function useApiKeyOwnerOptions(enabled = true): UseApiKeyOwnerOptionsResult {
  const { apiKeyRepository } = integrationsContainer;
  const queryClient = useQueryClient();
  const { tenantScope, isScopeReady } = useModuleQueryScope({ requireAuth: true });
  const canCreate = usePermission(INTEGRATIONS_PERMISSIONS.API_KEYS_CREATE);
  const canUpdate = usePermission(INTEGRATIONS_PERMISSIONS.API_KEYS_UPDATE);
  const allowed = enabled && (canCreate || canUpdate);

  useLayoutEffect(() => {
    if (allowed || !isScopeReady) return;
    const filters = {
      queryKey: apiKeyOwnerOptionsKeys.all,
      predicate: ({ queryKey }: { queryKey: readonly unknown[] }) =>
        queryKey.at(-1) === tenantScope,
    };
    void queryClient.cancelQueries(filters);
    queryClient.removeQueries(filters);
  }, [allowed, isScopeReady, queryClient, tenantScope]);

  const query = useQuery({
    queryKey: apiKeyOwnerOptionsKeys.scoped(tenantScope),
    queryFn: () => apiKeyRepository.getOwnerOptions(),
    enabled: allowed && isScopeReady,
    staleTime: 60_000,
    retry: (failureCount, err) => !isGracefulFallbackStatus(getHttpStatus(err)) && failureCount < 1,
    refetchOnWindowFocus: false,
  });

  const status = getHttpStatus(query.error);
  const isUnavailable = isGracefulFallbackStatus(status);
  return {
    options: allowed && !isUnavailable ? (query.data ?? []) : [],
    isLoading: allowed && query.isLoading,
    isUnavailable: allowed && isUnavailable,
  };
}
