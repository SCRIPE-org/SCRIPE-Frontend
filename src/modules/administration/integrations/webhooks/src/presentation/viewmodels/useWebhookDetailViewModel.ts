// FILE-EXCEPTION: file length
/**
 * Webhook Detail ViewModel
 *
 * Orchestrates the webhook detail page with tabs:
 * Overview, Delivery Log, Analytics, Dead Letters.
 * Handles transient one-time secret rotation capture, fail-closed access clearing,
 * test pings, toggle, and DLQ replay.
 */
"use client";

import { useState, useCallback, useLayoutEffect, useRef } from "react";
import { integrationsContainer } from "@modules/integrations/di";
import { useI18n } from "@core/providers/i18n-provider";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { isContextEpochStale, useModuleQueryScope } from "@core/cache";
import { useEnhancedToast } from "@core/hooks/use-enhanced-toast";
import { useRouter } from "@core/routing/navigation";
import { webhookKeys } from "./useWebhooksViewModel";
import { webhookDashboardKeys } from "./useWebhookDashboardSummary";
import { webhookAuditKeys } from "./useWebhookAuditTimeline";
import { webhookRecentDeliveriesKeys } from "./useWebhookRecentDeliveries";
import { webhookTestFailureKey } from "../webhookTestOutcome";
import type { WebhookTestResult } from "../../domain/entities/Webhook";
import type { UpdateWebhookRequest } from "../../domain/entities/WebhookRequests";

function getErrorStatus(error: unknown): number | undefined {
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

function isDeniedOrMissingStatus(status: number | undefined): boolean {
  return status === 401 || status === 403 || status === 404;
}

interface ActionIntent {
  capturedScope: string;
  capturedEpoch: number;
  eventType?: string;
}

interface RotatedSecretReveal {
  scopeKey: string;
  secret: string;
  previousSecretExpiresAt: string | null;
}

/**
 * React hook/ViewModel orchestrating state and data flows for webhook detail view model.
 * Manages TanStack Query hooks, transient rotated secret custody, fail-closed cache clearing,
 * and repository mutations.
 */
export function useWebhookDetailViewModel(
  webhookId: string,
  enabled = true,
  loadOverviewAnalytics = true,
) {
  const { webhookRepository } = integrationsContainer;
  const { t } = useI18n();
  const queryClient = useQueryClient();
  const { tenantScope, epoch, isScopeReady } = useModuleQueryScope({ requireAuth: true });
  const { success, error: toastError } = useEnhancedToast();
  const router = useRouter();

  const scopeKey = JSON.stringify([tenantScope, epoch, webhookId]);
  const liveScopeRef = useRef<{ scopeKey: string; epoch: number } | null>(null);

  // ─── Tabs ──────────────────────────────────────────────────
  const [activeTab, setActiveTab] = useState("overview");

  // ─── Fail-closed access/missing state per scope ────────────
  const [deniedState, setDeniedState] = useState<{ scopeKey: string; error: Error } | null>(null);

  // ─── Transient one-time rotated secret (never persisted) ──
  const [rotationReveal, setRotationReveal] = useState<RotatedSecretReveal | null>(null);
  const [rotatingScope, setRotatingScope] = useState<string | null>(null);
  const rotatingRef = useRef<{ id: number; scopeKey: string } | null>(null);
  const rotationSeqRef = useRef(0);
  const [testResultState, setTestResultState] = useState<{
    scopeKey: string;
    result: WebhookTestResult;
    eventType: string | null;
  } | null>(null);

  if (rotationReveal !== null && rotationReveal.scopeKey !== scopeKey) {
    setRotationReveal(null);
  }
  if (testResultState !== null && testResultState.scopeKey !== scopeKey) {
    setTestResultState(null);
  }
  if (deniedState !== null && deniedState.scopeKey !== scopeKey) {
    setDeniedState(null);
  }

  useLayoutEffect(() => {
    liveScopeRef.current = { scopeKey, epoch };
    return () => {
      liveScopeRef.current = null;
    };
  }, [scopeKey, epoch]);

  const clearRotatedSecret = useCallback(() => setRotationReveal(null), []);

  // ─── Delivery log pagination/filters ──────────────────────
  const [deliveryPage, setDeliveryPage] = useState(1);
  const [deliveryFilter, setDeliveryFilter] = useState<"all" | "success" | "failed">("all");
  const deliveryPageSize = 10;

  // ─── Dead letter pagination ────────────────────────────────
  const [dlqPage, setDlqPage] = useState(1);
  const dlqPageSize = 10;

  // ============ Queries ============

  const deniedForScope = deniedState?.scopeKey === scopeKey;

  // Main webhook detail (never retry 401/403/404)
  const {
    data: webhookData,
    isLoading,
    error: queryError,
  } = useQuery({
    queryKey: [...webhookKeys.detail(webhookId), tenantScope],
    queryFn: async () => {
      const capturedScope = scopeKey;
      const capturedEpoch = epoch;
      try {
        return await webhookRepository.getById(webhookId);
      } catch (err) {
        if (
          isDeniedOrMissingStatus(getErrorStatus(err)) &&
          liveScopeRef.current?.scopeKey === capturedScope &&
          !isContextEpochStale(capturedEpoch)
        ) {
          setDeniedState({
            scopeKey: capturedScope,
            error: err instanceof Error ? err : new Error(t("webhooks.notFound")),
          });
        }
        throw err;
      }
    },
    enabled: enabled && isScopeReady && !!webhookId && !deniedForScope,
    retry: (failureCount, err) => !isDeniedOrMissingStatus(getErrorStatus(err)) && failureCount < 1,
  });

  const error = deniedForScope ? deniedState.error : queryError;
  const detailDenied = deniedForScope || isDeniedOrMissingStatus(getErrorStatus(queryError));

  if (detailDenied && rotationReveal !== null) {
    setRotationReveal(null);
  }
  if (detailDenied && testResultState !== null) {
    setTestResultState(null);
  }

  // Fail closed on 401/403/404: purge cached detail, logs, analytics, and DLQ rows for this key/scope.
  useLayoutEffect(() => {
    if (!detailDenied || !webhookId) return;
    const clearDependent = (prefix: readonly unknown[]) => {
      void queryClient.cancelQueries({ queryKey: prefix });
      queryClient.removeQueries({ queryKey: prefix });
    };
    const clearScopedPrefix = (prefix: readonly unknown[]) => {
      const filters = {
        queryKey: prefix,
        predicate: ({ queryKey }: { queryKey: readonly unknown[] }) =>
          queryKey.length > prefix.length && queryKey.at(-1) === tenantScope,
      };
      void queryClient.cancelQueries(filters);
      queryClient.removeQueries(filters);
    };
    clearDependent([...webhookKeys.detail(webhookId), tenantScope]);
    clearScopedPrefix(webhookKeys.deliveries(webhookId));
    clearScopedPrefix([...webhookKeys.detail(webhookId), "analytics"]);
    clearScopedPrefix([...webhookKeys.detail(webhookId), "dead-letters"]);
    clearScopedPrefix([...webhookAuditKeys.all, webhookId]);
  }, [detailDenied, queryClient, tenantScope, webhookId]);

  const subQueriesEnabled = enabled && isScopeReady && !!webhookId && !detailDenied;

  // Delivery logs (only when on delivery tab or always for count)
  const { data: deliveryLogsData, isLoading: isLoadingDeliveries } = useQuery({
    queryKey: [...webhookKeys.deliveries(webhookId), deliveryPage, deliveryFilter, tenantScope],
    queryFn: () =>
      webhookRepository.getDeliveryLogs({
        subscriptionId: webhookId,
        page: deliveryPage,
        pageSize: deliveryPageSize,
        isSuccess: deliveryFilter === "all" ? undefined : deliveryFilter === "success",
      }),
    enabled: subQueriesEnabled,
  });

  // Analytics (fetched for overview Delivery trend chart and analytics tab)
  const { data: analytics, isLoading: isLoadingAnalytics } = useQuery({
    queryKey: [...webhookKeys.detail(webhookId), "analytics", tenantScope],
    queryFn: () => webhookRepository.getAnalytics(webhookId, 30),
    enabled:
      subQueriesEnabled &&
      ((loadOverviewAnalytics && activeTab === "overview") || activeTab === "analytics"),
  });

  // Dead letters (lazy, fetched when DLQ tab is active)
  const { data: deadLettersData, isLoading: isLoadingDeadLetters } = useQuery({
    queryKey: [...webhookKeys.detail(webhookId), "dead-letters", dlqPage, tenantScope],
    queryFn: () =>
      webhookRepository.getDeadLetters({
        subscriptionId: webhookId,
        page: dlqPage,
        pageSize: dlqPageSize,
      }),
    enabled: subQueriesEnabled && activeTab === "dead-letters",
  });

  // ============ Mutations ============

  const invalidateDashboard = useCallback(() => {
    void queryClient.invalidateQueries({
      queryKey: webhookDashboardKeys.all,
      predicate: ({ queryKey }) => queryKey.at(-1) === tenantScope,
    });
    void queryClient.invalidateQueries({
      queryKey: webhookAuditKeys.all,
      predicate: ({ queryKey }) => queryKey.at(-1) === tenantScope,
    });
    void queryClient.invalidateQueries({
      queryKey: webhookRecentDeliveriesKeys.all,
      predicate: ({ queryKey }) => queryKey.at(-1) === tenantScope,
    });
  }, [queryClient, tenantScope]);

  // Toggle active/inactive
  const toggleMutation = useMutation({
    mutationFn: () => webhookRepository.toggle(webhookId),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: webhookKeys.detail(webhookId),
      });
      queryClient.invalidateQueries({ queryKey: webhookKeys.all });
      invalidateDashboard();
      success({
        title: t("webhooks.toggled"),
        description: t("webhooks.toggledDesc"),
      });
    },
    onError: (err: Error) => {
      toastError({
        title: t("common.error"),
        description: err.message,
      });
    },
  });

  // Rotate secret directly so the plaintext signing secret never enters QueryClient.getMutationCache().
  const rotateSecret = useCallback(async () => {
    if (detailDenied || !isScopeReady || !webhookId) return;
    const capturedScope = scopeKey;
    const capturedEpoch = epoch;
    if (rotatingRef.current?.scopeKey === capturedScope) return;
    const requestId = ++rotationSeqRef.current;
    rotatingRef.current = { id: requestId, scopeKey: capturedScope };
    setRotatingScope(capturedScope);
    try {
      const rotated = await webhookRepository.rotateSecret(webhookId);
      if (liveScopeRef.current?.scopeKey !== capturedScope || isContextEpochStale(capturedEpoch)) {
        return;
      }
      void queryClient.invalidateQueries({
        queryKey: [...webhookKeys.detail(webhookId), tenantScope],
      });
      invalidateDashboard();
      if (rotated?.secret) {
        setRotationReveal({
          scopeKey: capturedScope,
          secret: rotated.secret,
          previousSecretExpiresAt: rotated.previousSecretExpiresAt ?? null,
        });
      }
      success({
        title: t("webhooks.secretRotated"),
        description: t("webhooks.secretRotatedDesc"),
      });
    } catch (err) {
      if (liveScopeRef.current?.scopeKey !== capturedScope || isContextEpochStale(capturedEpoch)) {
        return;
      }
      toastError({
        title: t("common.error"),
        description: err instanceof Error ? err.message : t("common.error"),
      });
    } finally {
      if (rotatingRef.current?.id === requestId) {
        rotatingRef.current = null;
        setRotatingScope((current) => (current === capturedScope ? null : current));
      }
    }
  }, [
    detailDenied,
    isScopeReady,
    webhookId,
    scopeKey,
    epoch,
    webhookRepository,
    queryClient,
    tenantScope,
    invalidateDashboard,
    success,
    toastError,
    t,
  ]);

  // Test ping or sample event delivery (captures intent synchronously)
  const testMutation = useMutation({
    mutationFn: async (intent: ActionIntent) => {
      const result =
        intent.eventType !== undefined
          ? await webhookRepository.test(webhookId, intent.eventType)
          : await webhookRepository.test(webhookId);
      return { result, ...intent };
    },
    onSuccess: ({ result, capturedScope, capturedEpoch, eventType }) => {
      if (liveScopeRef.current?.scopeKey !== capturedScope || isContextEpochStale(capturedEpoch)) {
        return;
      }
      setTestResultState({ scopeKey: capturedScope, result, eventType: eventType ?? null });
      queryClient.invalidateQueries({
        queryKey: webhookKeys.deliveries(webhookId),
      });
      invalidateDashboard();
      if (result.isSuccess) {
        success({
          title: t("webhooks.testSuccess"),
          description: t("webhooks.testResultMeta", {
            statusCode: result.statusCode,
            latencyMs: result.latencyMs.toFixed(0),
          }),
        });
      } else {
        toastError({
          title: t("webhooks.testFailed"),
          description: t(webhookTestFailureKey(result), { statusCode: result.statusCode }),
        });
      }
    },
    onError: (_err: Error, { capturedScope, capturedEpoch }) => {
      if (liveScopeRef.current?.scopeKey !== capturedScope || isContextEpochStale(capturedEpoch))
        return;
      toastError({
        title: t("common.error"),
        description: t("webhooks.testRequestFailed"),
      });
    },
  });

  // Update
  const updateMutation = useMutation({
    mutationFn: (data: UpdateWebhookRequest) => webhookRepository.update(webhookId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: webhookKeys.detail(webhookId),
      });
      queryClient.invalidateQueries({ queryKey: webhookKeys.all });
      invalidateDashboard();
      success({
        title: t("webhooks.updated"),
        description: t("webhooks.updatedDesc"),
      });
    },
    onError: (err: Error) => {
      toastError({
        title: t("common.error"),
        description: err.message,
      });
    },
  });

  // Delete
  const deleteMutation = useMutation({
    mutationFn: () => webhookRepository.remove(webhookId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: webhookKeys.all });
      invalidateDashboard();
      success({
        title: t("webhooks.deleted"),
        description: t("webhooks.deletedDesc"),
      });
      router.push("/integrations/webhooks");
    },
    onError: (err: Error) => {
      toastError({
        title: t("common.error"),
        description: err.message,
      });
    },
  });

  // ─── DLQ Replay mutations ──────────────────────────────────

  const replayMutation = useMutation({
    mutationFn: (logId: string) => webhookRepository.replayDeadLetter(logId),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: [...webhookKeys.detail(webhookId), "dead-letters"],
      });
      queryClient.invalidateQueries({
        queryKey: webhookKeys.deliveries(webhookId),
      });
      invalidateDashboard();
      success({
        title: t("webhooks.deadLetters.replayed"),
        description: t("webhooks.deadLetters.replayedDesc"),
      });
    },
    onError: (err: Error) => {
      toastError({
        title: t("common.error"),
        description: err.message,
      });
    },
  });

  const replayAllMutation = useMutation({
    mutationFn: () => webhookRepository.replayAllDeadLetters(webhookId),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: [...webhookKeys.detail(webhookId), "dead-letters"],
      });
      queryClient.invalidateQueries({
        queryKey: webhookKeys.deliveries(webhookId),
      });
      invalidateDashboard();
      success({
        title: t("webhooks.deadLetters.allReplayed"),
        description: t("webhooks.deadLetters.allReplayedDesc"),
      });
    },
    onError: (err: Error) => {
      toastError({
        title: t("common.error"),
        description: err.message,
      });
    },
  });

  return {
    // Data
    webhook: detailDenied || !isScopeReady ? null : (webhookData ?? null),
    isLoading,
    error: (error as Error | null) ?? null,
    detailDenied,

    // Tabs
    activeTab,
    setActiveTab,

    // Secret (one-time rotation custody only — never exposed on ordinary GET reads)
    rotatedSecret:
      !detailDenied && rotationReveal?.scopeKey === scopeKey ? rotationReveal.secret : null,
    rotatedPreviousSecretExpiresAt:
      !detailDenied && rotationReveal?.scopeKey === scopeKey
        ? rotationReveal.previousSecretExpiresAt
        : null,
    clearRotatedSecret,
    rotateSecret: () => {
      void rotateSecret();
    },
    isRotating: !detailDenied && rotatingScope === scopeKey,

    // Test
    testPing: () => {
      if (detailDenied || !isScopeReady) return;
      testMutation.mutate({ capturedScope: scopeKey, capturedEpoch: epoch });
    },
    testSampleEvent: (eventType: string) => {
      const trimmed = eventType.trim();
      if (!trimmed || detailDenied || !isScopeReady) return;
      testMutation.mutate({ capturedScope: scopeKey, capturedEpoch: epoch, eventType: trimmed });
    },
    isTesting: testMutation.isPending,
    testingEventType: testMutation.isPending ? (testMutation.variables?.eventType ?? null) : null,
    testResult:
      !detailDenied && testResultState?.scopeKey === scopeKey ? testResultState.result : null,
    lastTestedEventType:
      !detailDenied && testResultState?.scopeKey === scopeKey ? testResultState.eventType : null,
    clearTestResult: () => setTestResultState(null),

    // Delivery logs
    deliveryLogs: detailDenied ? [] : (deliveryLogsData?.items ?? []),
    deliveryTotalCount: detailDenied ? 0 : (deliveryLogsData?.totalCount ?? 0),
    deliveryPage,
    setDeliveryPage,
    deliveryPageSize,
    deliveryFilter,
    setDeliveryFilter,
    isLoadingDeliveries: detailDenied ? false : isLoadingDeliveries,

    // Analytics
    analytics: detailDenied ? null : (analytics ?? null),
    isLoadingAnalytics: detailDenied ? false : isLoadingAnalytics,

    // Dead Letter Queue
    deadLetters: detailDenied ? [] : (deadLettersData?.items ?? []),
    deadLetterTotalCount: detailDenied
      ? 0
      : (deadLettersData?.totalCount ?? analytics?.deadLetteredCount ?? 0),
    dlqPage,
    setDlqPage,
    dlqPageSize,
    isLoadingDeadLetters: detailDenied ? false : isLoadingDeadLetters,
    replayDeadLetter: (logId: string) => {
      if (detailDenied || !isScopeReady) return;
      replayMutation.mutate(logId);
    },
    isReplaying: replayMutation.isPending,
    replayAllDeadLetters: () => {
      if (detailDenied || !isScopeReady) return;
      replayAllMutation.mutate();
    },
    isReplayingAll: replayAllMutation.isPending,

    // Actions
    toggle: () => {
      if (detailDenied || !isScopeReady) return;
      toggleMutation.mutate();
    },
    isToggling: toggleMutation.isPending,
    update: (data: UpdateWebhookRequest) => {
      if (detailDenied || !isScopeReady || "environment" in data) return;
      updateMutation.mutate(data);
    },
    isUpdating: updateMutation.isPending,
    remove: () => {
      if (detailDenied || !isScopeReady) return;
      deleteMutation.mutate();
    },
    isDeleting: deleteMutation.isPending,

    t,
  };
}
