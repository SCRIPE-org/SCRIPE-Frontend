/**
 * Tenant-scoped Webhook Owner Options ViewModel (`GET /api/v1/webhooks/owner-options`).
 *
 * Returns strictly non-PII active tenant-member steward options `{ userId, displayName, initials }`
 * gated on `webhooks.create || webhooks.update`. Degrades gracefully to `[]` on 401/403/404/501 and
 * purges cached entries for the active scope when disabled or access is revoked.
 */
"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useModuleQueryScope } from "@core/cache";
import { usePermission } from "@core/hooks/use-permission";
import { integrationsContainer } from "@modules/integrations/di";
import { INTEGRATIONS_PERMISSIONS } from "@modules/integrations/permission-constants";
import type { WebhookOwnerOption } from "../../domain/entities/WebhookDashboard";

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

export const webhookOwnerOptionsKeys = {
  all: ["webhooks", "owner-options"] as const,
  scoped: (tenantScope: string) => ["webhooks", "owner-options", tenantScope] as const,
};

export interface UseWebhookOwnerOptionsResult {
  options: WebhookOwnerOption[];
  isLoading: boolean;
  isUnavailable: boolean;
}

export function useWebhookOwnerOptions(enabled = true): UseWebhookOwnerOptionsResult {
  const { webhookRepository } = integrationsContainer;
  const queryClient = useQueryClient();
  const { tenantScope, isScopeReady } = useModuleQueryScope({ requireAuth: true });
  const canCreate = usePermission(INTEGRATIONS_PERMISSIONS.WEBHOOKS_CREATE);
  const canUpdate = usePermission(INTEGRATIONS_PERMISSIONS.WEBHOOKS_UPDATE);
  const allowed = enabled && (canCreate || canUpdate);
  const liveScopeRef = useRef(tenantScope);
  const [deniedScope, setDeniedScope] = useState<string | null>(null);
  const deniedForScope = deniedScope === tenantScope;

  useLayoutEffect(() => {
    liveScopeRef.current = tenantScope;
  }, [tenantScope]);

  const query = useQuery({
    queryKey: webhookOwnerOptionsKeys.scoped(tenantScope),
    queryFn: async () => {
      try {
        return await webhookRepository.getOwnerOptions();
      } catch (err) {
        const status = getHttpStatus(err);
        if ((status === 401 || status === 403) && liveScopeRef.current === tenantScope) {
          setDeniedScope(tenantScope);
        }
        throw err;
      }
    },
    enabled: allowed && isScopeReady && !deniedForScope,
    staleTime: 60_000,
    retry: (failureCount, err) => !isGracefulFallbackStatus(getHttpStatus(err)) && failureCount < 1,
    refetchOnWindowFocus: false,
  });

  const status = getHttpStatus(query.error);
  const isDenied = deniedForScope || status === 401 || status === 403;
  const isUnavailable = isDenied || isGracefulFallbackStatus(status);

  // Fail closed on client access loss or HTTP 401/403: evict active tenant scope only.
  useLayoutEffect(() => {
    if ((allowed && !isDenied) || !isScopeReady) return;
    const filters = {
      queryKey: webhookOwnerOptionsKeys.all,
      predicate: ({ queryKey }: { queryKey: readonly unknown[] }) =>
        queryKey.at(-1) === tenantScope,
    };
    void queryClient.cancelQueries(filters);
    queryClient.removeQueries(filters);
  }, [allowed, isDenied, isScopeReady, queryClient, tenantScope]);

  return {
    options: allowed && !isUnavailable ? (query.data ?? []) : [],
    isLoading: allowed && query.isLoading,
    isUnavailable: allowed && isUnavailable,
  };
}
