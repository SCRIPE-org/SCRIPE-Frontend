"use client";

import { useQuery } from "@tanstack/react-query";
import { useModuleQueryScope } from "@core/cache";
import { integrationsContainer } from "@modules/integrations/di";
import type { ApiKeyUnlockedEndpoints } from "../../domain/entities/ApiKeyEndpoints";
import { useIsApiKeyFieldRestricted } from "./useApiKeyRestrictedFields";

function getHttpStatus(error: unknown): number | undefined {
  if (!error || typeof error !== "object") return undefined;
  if ("status" in error && typeof error.status === "number") return error.status;
  if ("statusCode" in error && typeof error.statusCode === "number") return error.statusCode;
  return undefined;
}

export const apiKeyEndpointsKeys = {
  scoped: (keyId: string, tenantScope: string) => ["apikey-endpoints", keyId, tenantScope] as const,
};

export interface UseApiKeyUnlockedEndpointsResult {
  readonly data: ApiKeyUnlockedEndpoints | null;
  readonly isLoading: boolean;
  readonly isUnavailable: boolean;
  readonly isDenied: boolean;
  readonly refetch: () => void;
}

/**
 * Tenant-scoped discovery ViewModel for unlocked endpoints, canonical base URL,
 * `whoami` check path, and HTTP error reference. Enforces client-side FLS suppression.
 */
export function useApiKeyUnlockedEndpoints(
  keyId: string,
  enabled = true,
): UseApiKeyUnlockedEndpointsResult {
  const { apiKeyDetailRepository } = integrationsContainer;
  const { tenantScope, isScopeReady } = useModuleQueryScope({ requireAuth: true });
  const restricted = useIsApiKeyFieldRestricted();
  const isScopesRestricted = restricted("scopes");

  const query = useQuery({
    queryKey: apiKeyEndpointsKeys.scoped(keyId, tenantScope),
    queryFn: () => apiKeyDetailRepository.getUnlockedEndpoints(keyId),
    enabled: enabled && isScopeReady && !!keyId,
    staleTime: 60_000,
    retry: (failureCount, err) => {
      const status = getHttpStatus(err);
      if (status === 401 || status === 403 || status === 404 || status === 501) return false;
      return failureCount < 1;
    },
    refetchOnWindowFocus: false,
  });

  const status = getHttpStatus(query.error);
  const isUnavailable = status === 404 || status === 501;
  const isDenied = status === 401 || status === 403;
  const raw = enabled && !isUnavailable && !isDenied ? (query.data ?? null) : null;

  const data: ApiKeyUnlockedEndpoints | null = raw
    ? isScopesRestricted || raw.isScopesRestricted
      ? { ...raw, isScopesRestricted: true, totalUnlockedCount: 0, endpoints: [] }
      : raw
    : null;

  return {
    data,
    isLoading: enabled && query.isLoading,
    isUnavailable: enabled && isUnavailable,
    isDenied: enabled && isDenied,
    refetch: () => {
      if (enabled && isScopeReady) void query.refetch();
    },
  };
}
