/**
 * Tenant-scoped per-webhook lifecycle audit timeline hook.
 *
 * Powers the Detail `Audit Timeline` card (and remains cleanly gated on HTTP 401/403/404/501).
 */
"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useModuleQueryScope } from "@core/cache";
import { integrationsContainer } from "@modules/integrations/di";
import type { WebhookAuditEventItem } from "../../domain/entities/Webhook";

function getHttpStatus(error: unknown): number | undefined {
  if (!error || typeof error !== "object") return undefined;
  if ("status" in error && typeof error.status === "number") return error.status;
  if ("statusCode" in error && typeof error.statusCode === "number") return error.statusCode;
  if ("response" in error && error.response && typeof error.response === "object") {
    const response = error.response as Record<string, unknown>;
    if (typeof response.status === "number") return response.status;
  }
  return undefined;
}

export const webhookAuditKeys = {
  all: ["webhooks", "audit"] as const,
  scoped: (webhookId: string, limit: number, tenantScope: string) =>
    ["webhooks", "audit", webhookId, limit, tenantScope] as const,
};

export interface UseWebhookAuditTimelineResult {
  items: WebhookAuditEventItem[];
  isLoading: boolean;
  isUnavailable: boolean;
  isDenied: boolean;
  refetch: () => void;
}

export function useWebhookAuditTimeline(
  webhookId: string,
  limit = 20,
  enabled = true,
): UseWebhookAuditTimelineResult {
  const { webhookRepository } = integrationsContainer;
  const queryClient = useQueryClient();
  const { tenantScope, isScopeReady } = useModuleQueryScope({ requireAuth: true });
  const safeLimit = Math.min(50, Math.max(1, Math.round(limit)));
  const scopeKey = JSON.stringify([tenantScope, webhookId, safeLimit]);
  const liveScopeRef = useRef(scopeKey);
  const [deniedScope, setDeniedScope] = useState<string | null>(null);
  const deniedForScope = deniedScope === scopeKey;

  useLayoutEffect(() => {
    liveScopeRef.current = scopeKey;
  }, [scopeKey]);

  const query = useQuery({
    queryKey: webhookAuditKeys.scoped(webhookId, safeLimit, tenantScope),
    queryFn: async () => {
      try {
        return await webhookRepository.getAuditTimeline(webhookId, safeLimit);
      } catch (err) {
        const code = getHttpStatus(err);
        if ((code === 401 || code === 403) && liveScopeRef.current === scopeKey) {
          setDeniedScope(scopeKey);
        }
        throw err;
      }
    },
    enabled: enabled && isScopeReady && Boolean(webhookId) && !deniedForScope,
    staleTime: 30_000,
    retry: (count, err) => {
      const code = getHttpStatus(err);
      return code !== 401 && code !== 403 && code !== 404 && code !== 501 && count < 1;
    },
    refetchOnWindowFocus: false,
  });

  const code = getHttpStatus(query.error);
  const isDenied = deniedForScope || code === 401 || code === 403;
  const isUnavailable = !isDenied && (code === 404 || code === 501);

  useLayoutEffect(() => {
    if ((enabled && !isDenied) || !webhookId) return;
    const filters = {
      queryKey: webhookAuditKeys.scoped(webhookId, safeLimit, tenantScope),
      exact: true,
    };
    void queryClient.cancelQueries(filters);
    queryClient.removeQueries(filters);
  }, [enabled, isDenied, queryClient, safeLimit, tenantScope, webhookId]);

  return {
    items: enabled && !isDenied && !isUnavailable ? (query.data ?? []) : [],
    isLoading: enabled && query.isLoading,
    isUnavailable: enabled && isUnavailable,
    isDenied: enabled && isDenied,
    refetch: () => {
      if (!enabled || !isScopeReady || !webhookId) return;
      if (deniedForScope) setDeniedScope(null);
      void query.refetch();
    },
  };
}
