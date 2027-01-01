/**
 * Dedicated Flagship Webhook Edit ViewModel (`/integrations/webhooks/$id/edit`).
 *
 * Orchestrates dirty-tracked editing across Endpoint Details, Identity/Use Case, Events,
 * Retry Policy, and steward-only Owner, alongside live deterministic Security Posture preview.
 * `environment` is strictly immutable after creation and never sent on update.
 * Signing secrets are never exposed on GET or stored in QueryClient/MutationCache.
 */
"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { integrationsContainer } from "@modules/integrations/di";
import { useModuleQueryScope } from "@core/cache";
import { useIsFieldRestricted } from "@core/hooks/use-restricted-fields";
import {
  MAX_WEBHOOK_TAGS,
  WEBHOOK_USE_CASE_DEFAULTS,
  computeRetryScheduleSeconds,
  computeTotalRetryDurationSeconds,
  isValidWebhookTag,
  normalizeWebhookTag,
  type WebhookEnvironment,
  type WebhookIconColor,
  type WebhookIconKey,
  type WebhookRetryBackoffStrategy,
  type WebhookUseCase,
} from "../../domain/entities/WebhookMetadata";
import { computeWebhookSecurityPosture } from "../../domain/entities/WebhookSecurityPosture";
import type { WebhookOwnerOption } from "../../domain/entities/WebhookDashboard";
import type { UpdateWebhookRequest } from "../../domain/entities/WebhookRequests";
import { isValidWebhookUrl } from "../types/webhookFormTypes";
import { useWebhookDetailViewModel } from "./useWebhookDetailViewModel";
import { webhookKeys } from "./useWebhooksViewModel";

export interface WebhookEditDraft {
  name: string;
  url: string;
  description: string;
  scope: string;
  useCase: WebhookUseCase | null;
  iconKey: WebhookIconKey | null;
  iconColor: WebhookIconColor | null;
  events: string[];
  subscribeAllEvents: boolean;
  maxRetries: string;
  maxConsecutiveFailures: string;
  timeoutSeconds: string;
  retryBackoffStrategy: WebhookRetryBackoffStrategy;
  initialRetryDelaySeconds: string;
  maxRetryDelaySeconds: string;
  deadLetterEnabled: boolean;
  tags: string[];
  alertingEnabled: boolean;
  alertFailureRatePercent: string;
  alertWindowMinutes: string;
  ownerUserId: string | null;
}

export interface UseWebhookEditViewModelOptions {
  /** Optional tenant-member options from `useWebhookOwnerOptions()` or test fixtures. */
  ownerOptions?: readonly WebhookOwnerOption[];
  /** Gates detail/sub-query fetching when the caller lacks `webhooks.update` (default `true`). */
  enabled?: boolean;
}

function useIsWebhookFieldRestricted() {
  const webhooks = useIsFieldRestricted("webhooks");
  const integrations = useIsFieldRestricted("integrations");
  return (field: string) => webhooks(field) || integrations(field);
}

function parseIntStrict(value: string): number | null {
  const trimmed = value.trim();
  if (!trimmed || !/^\d+$/.test(trimmed)) return null;
  const parsed = Number(trimmed);
  return Number.isSafeInteger(parsed) ? parsed : null;
}

function sameEvents(left: readonly string[], right: readonly string[]): boolean {
  if (left.length !== right.length) return false;
  const a = new Set(left);
  return right.every((item) => a.has(item));
}

function draftFromWebhook(
  webhook: NonNullable<ReturnType<typeof useWebhookDetailViewModel>["webhook"]>,
): WebhookEditDraft {
  return {
    name: webhook.name ?? "",
    url: webhook.url ?? "",
    description: webhook.description ?? "",
    scope: webhook.scope ?? "",
    useCase: webhook.useCase ?? null,
    iconKey: webhook.iconKey ?? null,
    iconColor: webhook.iconColor ?? null,
    events: [...(webhook.events ?? [])],
    subscribeAllEvents: webhook.subscribeAllEvents,
    maxRetries: webhook.maxRetries != null ? String(webhook.maxRetries) : "",
    maxConsecutiveFailures:
      webhook.maxConsecutiveFailures != null ? String(webhook.maxConsecutiveFailures) : "",
    timeoutSeconds: String(webhook.timeoutSeconds),
    retryBackoffStrategy: webhook.retryBackoffStrategy,
    initialRetryDelaySeconds: String(webhook.initialRetryDelaySeconds),
    maxRetryDelaySeconds: String(webhook.maxRetryDelaySeconds),
    deadLetterEnabled: webhook.deadLetterEnabled,
    tags: [...webhook.tags],
    alertingEnabled: webhook.alertingEnabled,
    alertFailureRatePercent: String(webhook.alertFailureRatePercent),
    alertWindowMinutes: String(webhook.alertWindowMinutes),
    ownerUserId: webhook.ownerUserId ?? null,
  };
}

function sameDraft(a: WebhookEditDraft, b: WebhookEditDraft): boolean {
  return (
    a.name === b.name &&
    a.url === b.url &&
    a.description === b.description &&
    a.scope === b.scope &&
    a.useCase === b.useCase &&
    a.iconKey === b.iconKey &&
    a.iconColor === b.iconColor &&
    a.subscribeAllEvents === b.subscribeAllEvents &&
    a.maxRetries === b.maxRetries &&
    a.maxConsecutiveFailures === b.maxConsecutiveFailures &&
    a.timeoutSeconds === b.timeoutSeconds &&
    a.retryBackoffStrategy === b.retryBackoffStrategy &&
    a.initialRetryDelaySeconds === b.initialRetryDelaySeconds &&
    a.maxRetryDelaySeconds === b.maxRetryDelaySeconds &&
    a.deadLetterEnabled === b.deadLetterEnabled &&
    a.alertingEnabled === b.alertingEnabled &&
    a.alertFailureRatePercent === b.alertFailureRatePercent &&
    a.alertWindowMinutes === b.alertWindowMinutes &&
    a.ownerUserId === b.ownerUserId &&
    sameEvents(a.events, b.events) &&
    sameEvents(a.tags, b.tags)
  );
}

export function useWebhookEditViewModel(
  webhookId: string,
  options: UseWebhookEditViewModelOptions = {},
) {
  const detailVm = useWebhookDetailViewModel(webhookId, options.enabled ?? true, false);
  const queryClient = useQueryClient();
  const { tenantScope, isScopeReady } = useModuleQueryScope({ requireAuth: true });
  const restricted = useIsWebhookFieldRestricted();
  const webhook = detailVm.webhook;

  const isEnabled = options.enabled ?? true;
  const analyticsScopeKey = JSON.stringify([tenantScope, webhookId]);
  const liveAnalyticsScopeRef = useRef(analyticsScopeKey);
  const [analyticsDeniedScope, setAnalyticsDeniedScope] = useState<string | null>(null);
  const analyticsDeniedForScope = analyticsDeniedScope === analyticsScopeKey;

  useLayoutEffect(() => {
    liveAnalyticsScopeRef.current = analyticsScopeKey;
  }, [analyticsScopeKey]);

  const analytics7dQuery = useQuery({
    queryKey: [...webhookKeys.detail(webhookId), "analytics", 7, tenantScope],
    queryFn: async () => {
      try {
        return await integrationsContainer.webhookRepository.getAnalytics(webhookId, 7);
      } catch (err) {
        const errStatus =
          err && typeof err === "object"
            ? ((err as { status?: number; statusCode?: number }).status ??
              (err as { statusCode?: number }).statusCode)
            : undefined;
        if (
          (errStatus === 401 || errStatus === 403) &&
          liveAnalyticsScopeRef.current === analyticsScopeKey
        ) {
          setAnalyticsDeniedScope(analyticsScopeKey);
        }
        throw err;
      }
    },
    enabled:
      isEnabled &&
      isScopeReady &&
      Boolean(webhookId) &&
      !detailVm.detailDenied &&
      !analyticsDeniedForScope,
    staleTime: 60_000,
    retry: false,
  });

  const analyticsError = analytics7dQuery.error as { status?: number; statusCode?: number } | null;
  const analyticsDenied =
    analyticsDeniedForScope ||
    analyticsError?.status === 401 ||
    analyticsError?.status === 403 ||
    analyticsError?.statusCode === 401 ||
    analyticsError?.statusCode === 403;

  useLayoutEffect(() => {
    if ((isEnabled && !detailVm.detailDenied && !analyticsDenied) || !webhookId) return;
    const key = [...webhookKeys.detail(webhookId), "analytics", 7, tenantScope];
    void queryClient.cancelQueries({ queryKey: key, exact: true });
    queryClient.removeQueries({ queryKey: key, exact: true });
  }, [analyticsDenied, detailVm.detailDenied, isEnabled, queryClient, tenantScope, webhookId]);

  const sourceKey = webhook
    ? JSON.stringify([
        webhook.id,
        webhook.name,
        webhook.url,
        webhook.description,
        webhook.scope,
        webhook.useCase,
        webhook.iconKey,
        webhook.iconColor,
        webhook.events,
        webhook.subscribeAllEvents,
        webhook.maxRetries,
        webhook.maxConsecutiveFailures,
        webhook.timeoutSeconds,
        webhook.retryBackoffStrategy,
        webhook.initialRetryDelaySeconds,
        webhook.maxRetryDelaySeconds,
        webhook.deadLetterEnabled,
        webhook.tags,
        webhook.alertingEnabled,
        webhook.alertFailureRatePercent,
        webhook.alertWindowMinutes,
        webhook.ownerUserId,
      ])
    : "";

  const [state, setState] = useState<{
    key: string;
    baseline: WebhookEditDraft | null;
    draft: WebhookEditDraft | null;
  }>({ key: sourceKey, baseline: null, draft: null });

  if (state.key !== sourceKey) {
    const initialized = webhook ? draftFromWebhook(webhook) : null;
    setState({ key: sourceKey, baseline: initialized, draft: initialized });
  }

  const baseline = state.key === sourceKey ? state.baseline : null;
  const draft = state.key === sourceKey ? state.draft : null;
  const environment: WebhookEnvironment = webhook?.environment ?? "Production";
  const isDirty = baseline !== null && draft !== null && !sameDraft(baseline, draft);

  const updateField = <K extends keyof WebhookEditDraft>(field: K, value: WebhookEditDraft[K]) => {
    setState((current) => {
      if (!current.draft) return current;
      return { ...current, draft: { ...current.draft, [field]: value } };
    });
  };

  const selectUseCase = (useCase: WebhookUseCase) => {
    const defaults = WEBHOOK_USE_CASE_DEFAULTS[useCase];
    setState((current) => {
      if (!current.draft) return current;
      const prevDefaults = current.draft.useCase
        ? WEBHOOK_USE_CASE_DEFAULTS[current.draft.useCase]
        : null;
      const shouldUpdateDefaults = useCase !== "custom";
      const nextIconKey =
        !current.draft.iconKey ||
        (shouldUpdateDefaults &&
          prevDefaults !== null &&
          current.draft.iconKey === prevDefaults.iconKey)
          ? defaults.iconKey
          : current.draft.iconKey;
      const nextIconColor =
        !current.draft.iconColor ||
        (shouldUpdateDefaults &&
          prevDefaults !== null &&
          current.draft.iconColor === prevDefaults.iconColor)
          ? defaults.iconColor
          : current.draft.iconColor;
      return {
        ...current,
        draft: {
          ...current.draft,
          useCase,
          iconKey: nextIconKey,
          iconColor: nextIconColor,
        },
      };
    });
  };

  const nameRestricted = restricted("name");
  const descriptionRestricted = restricted("description");
  const scopeRestricted = restricted("scope");
  const useCaseRestricted = restricted("useCase");
  const iconKeyRestricted = restricted("iconKey");
  const iconColorRestricted = restricted("iconColor");
  const urlRestricted = restricted("url");
  const eventsRestricted = restricted("events");
  const subscribeAllEventsRestricted = restricted("subscribeAllEvents");
  const maxRetriesRestricted = restricted("maxRetries");
  const maxConsecutiveFailuresRestricted = restricted("maxConsecutiveFailures");
  const timeoutSecondsRestricted = restricted("timeoutSeconds");
  const retryStrategyRestricted = restricted("retryBackoffStrategy");
  const initialDelayRestricted = restricted("initialRetryDelaySeconds");
  const maxDelayRestricted = restricted("maxRetryDelaySeconds");
  const deadLetterRestricted = restricted("deadLetterEnabled");
  const tagsRestricted = restricted("tags");
  const alertingEnabledRestricted = restricted("alertingEnabled");
  const alertFailureRateRestricted = restricted("alertFailureRatePercent");
  const alertWindowRestricted = restricted("alertWindowMinutes");
  const ownerRestricted = restricted("ownerUserId");

  const urlInvalid =
    !urlRestricted && !!draft && (!draft.url.trim() || !isValidWebhookUrl(draft.url));
  const nameTooLong = !nameRestricted && !!draft && draft.name.trim().length > 100;
  const descriptionTooLong = !descriptionRestricted && !!draft && draft.description.length > 500;
  const eventsEmpty =
    !eventsRestricted && !!draft && !draft.subscribeAllEvents && draft.events.length === 0;
  const retriesNum = draft ? parseIntStrict(draft.maxRetries) : null;
  const maxRetriesInvalid =
    !maxRetriesRestricted && !!draft && (retriesNum === null || retriesNum < 0 || retriesNum > 10);
  const thresholdNum = draft ? parseIntStrict(draft.maxConsecutiveFailures) : null;
  const maxConsecutiveFailuresInvalid =
    !maxConsecutiveFailuresRestricted &&
    !!draft &&
    (thresholdNum === null || thresholdNum < 1 || thresholdNum > 100);
  const timeoutNum = draft ? parseIntStrict(draft.timeoutSeconds) : null;
  const timeoutInvalid =
    !timeoutSecondsRestricted &&
    !!draft &&
    (timeoutNum === null || timeoutNum < 1 || timeoutNum > 60);
  const initialDelayNum = draft ? parseIntStrict(draft.initialRetryDelaySeconds) : null;
  const initialDelayInvalid =
    !initialDelayRestricted &&
    !!draft &&
    (initialDelayNum === null || initialDelayNum < 1 || initialDelayNum > 300);
  const maxDelayNum = draft ? parseIntStrict(draft.maxRetryDelaySeconds) : null;
  const maxDelayInvalid =
    !maxDelayRestricted &&
    !!draft &&
    (maxDelayNum === null ||
      maxDelayNum < 10 ||
      maxDelayNum > 86400 ||
      (initialDelayNum !== null && maxDelayNum < initialDelayNum));
  const alertRateNum = draft ? parseIntStrict(draft.alertFailureRatePercent) : null;
  const alertFailureRateInvalid =
    !alertFailureRateRestricted &&
    !!draft &&
    draft.alertingEnabled &&
    (alertRateNum === null || alertRateNum < 1 || alertRateNum > 100);
  const alertWindowNum = draft ? parseIntStrict(draft.alertWindowMinutes) : null;
  const alertWindowInvalid =
    !alertWindowRestricted &&
    !!draft &&
    draft.alertingEnabled &&
    (alertWindowNum === null || alertWindowNum < 5 || alertWindowNum > 1440);
  const hasValidationErrors =
    urlInvalid ||
    nameTooLong ||
    descriptionTooLong ||
    eventsEmpty ||
    maxRetriesInvalid ||
    maxConsecutiveFailuresInvalid ||
    timeoutInvalid ||
    initialDelayInvalid ||
    maxDelayInvalid ||
    alertFailureRateInvalid ||
    alertWindowInvalid;

  const retryScheduleSeconds = draft
    ? computeRetryScheduleSeconds(
        retriesNum ?? 0,
        initialDelayNum ?? 10,
        maxDelayNum ?? 1800,
        draft.retryBackoffStrategy,
      )
    : [];
  const totalRetryDurationSeconds = computeTotalRetryDurationSeconds(retryScheduleSeconds);

  const addTag = (raw: string): "ok" | "invalid" | "limit" | "duplicate" => {
    if (!draft || tagsRestricted) return "invalid";
    const normalized = normalizeWebhookTag(raw);
    if (!isValidWebhookTag(normalized)) return "invalid";
    if (draft.tags.includes(normalized)) return "duplicate";
    if (draft.tags.length >= MAX_WEBHOOK_TAGS) return "limit";
    updateField("tags", [...draft.tags, normalized]);
    return "ok";
  };

  const removeTag = (tag: string) => {
    if (!draft || tagsRestricted) return;
    updateField(
      "tags",
      draft.tags.filter((item) => item !== tag),
    );
  };

  const posturePreview = draft
    ? computeWebhookSecurityPosture({
        url: draft.url,
        events: draft.events,
        maxRetries: retriesNum ?? 3,
        maxConsecutiveFailures: thresholdNum ?? 10,
        isActive: webhook?.isActive ?? true,
        consecutiveFailures: webhook?.consecutiveFailures ?? 0,
        totalDeliveries: webhook?.totalDeliveries ?? 0,
        successRatePct: webhook?.successRate ?? 100,
        isFieldRestricted: restricted,
      })
    : null;

  // Strictly non-PII owner options (never expose email in ownerOptions picker).
  const ownerOptions: WebhookOwnerOption[] = options.ownerOptions?.length
    ? options.ownerOptions.map((opt) => ({
        userId: opt.userId,
        displayName: opt.displayName,
        initials: opt.initials,
      }))
    : webhook?.ownerUserId && webhook.ownerName
      ? [
          {
            userId: webhook.ownerUserId,
            displayName: webhook.ownerName,
            initials: webhook.ownerInitials ?? "",
          },
        ]
      : [];

  const hideEmail = restricted("ownerEmail") || restricted("email");
  const ownerEmail = hideEmail ? null : (webhook?.ownerEmail ?? null);

  const save = (): boolean => {
    if (!webhook || !baseline || !draft || !isDirty || hasValidationErrors) return false;
    const patch: UpdateWebhookRequest = {};
    if (!urlRestricted && draft.url.trim() !== baseline.url.trim()) patch.url = draft.url.trim();
    if (!nameRestricted && draft.name.trim() !== baseline.name.trim()) {
      patch.name = draft.name.trim();
    }
    if (!descriptionRestricted && draft.description !== baseline.description) {
      patch.description = draft.description;
    }
    if (!scopeRestricted && draft.scope !== baseline.scope) patch.scope = draft.scope;
    // Emit "" when clearing optional fields from a non-null baseline (null omits on C# PATCH).
    if (!useCaseRestricted && draft.useCase !== baseline.useCase) {
      patch.useCase = draft.useCase ?? "";
    }
    if (!iconKeyRestricted && draft.iconKey !== baseline.iconKey) {
      patch.iconKey = draft.iconKey ?? "";
    }
    if (!iconColorRestricted && draft.iconColor !== baseline.iconColor) {
      patch.iconColor = draft.iconColor ?? "";
    }
    if (!eventsRestricted && !sameEvents(draft.events, baseline.events)) {
      patch.events = [...draft.events];
    }
    if (!subscribeAllEventsRestricted && draft.subscribeAllEvents !== baseline.subscribeAllEvents) {
      patch.subscribeAllEvents = draft.subscribeAllEvents;
    }
    if (!maxRetriesRestricted && draft.maxRetries !== baseline.maxRetries && retriesNum !== null) {
      patch.maxRetries = retriesNum;
    }
    if (
      !maxConsecutiveFailuresRestricted &&
      draft.maxConsecutiveFailures !== baseline.maxConsecutiveFailures &&
      thresholdNum !== null
    ) {
      patch.maxConsecutiveFailures = thresholdNum;
    }
    if (
      !timeoutSecondsRestricted &&
      draft.timeoutSeconds !== baseline.timeoutSeconds &&
      timeoutNum !== null
    ) {
      patch.timeoutSeconds = timeoutNum;
    }
    if (!retryStrategyRestricted && draft.retryBackoffStrategy !== baseline.retryBackoffStrategy) {
      patch.retryBackoffStrategy = draft.retryBackoffStrategy;
    }
    if (
      !initialDelayRestricted &&
      draft.initialRetryDelaySeconds !== baseline.initialRetryDelaySeconds &&
      initialDelayNum !== null
    ) {
      patch.initialRetryDelaySeconds = initialDelayNum;
    }
    if (
      !maxDelayRestricted &&
      draft.maxRetryDelaySeconds !== baseline.maxRetryDelaySeconds &&
      maxDelayNum !== null
    ) {
      patch.maxRetryDelaySeconds = maxDelayNum;
    }
    if (!deadLetterRestricted && draft.deadLetterEnabled !== baseline.deadLetterEnabled) {
      patch.deadLetterEnabled = draft.deadLetterEnabled;
    }
    if (!tagsRestricted && !sameEvents(draft.tags, baseline.tags)) {
      patch.tags = [...draft.tags];
    }
    if (!alertingEnabledRestricted && draft.alertingEnabled !== baseline.alertingEnabled) {
      patch.alertingEnabled = draft.alertingEnabled;
    }
    if (
      !alertFailureRateRestricted &&
      draft.alertFailureRatePercent !== baseline.alertFailureRatePercent &&
      alertRateNum !== null
    ) {
      patch.alertFailureRatePercent = alertRateNum;
    }
    if (
      !alertWindowRestricted &&
      draft.alertWindowMinutes !== baseline.alertWindowMinutes &&
      alertWindowNum !== null
    ) {
      patch.alertWindowMinutes = alertWindowNum;
    }
    if (!ownerRestricted && draft.ownerUserId !== baseline.ownerUserId) {
      patch.ownerUserId = draft.ownerUserId ?? "";
    }
    if ("environment" in patch || Object.keys(patch).length === 0) return false;
    detailVm.update(patch);
    return true;
  };

  const reset = () => {
    setState((current) => ({ ...current, draft: current.baseline }));
  };

  return {
    detailVm,
    webhook,
    /** Environment is strictly immutable after creation (cannot be changed on edit). */
    environment,
    ownerEmail,
    draft,
    isDirty,
    updateField,
    selectUseCase,
    addTag,
    removeTag,
    retryScheduleSeconds,
    totalRetryDurationSeconds,
    ownerOptions,
    analytics7d:
      !isEnabled || detailVm.detailDenied || analyticsDenied
        ? null
        : (analytics7dQuery.data ?? null),
    isLoadingAnalytics7d:
      !isEnabled || detailVm.detailDenied || analyticsDenied ? false : analytics7dQuery.isLoading,
    posturePreview,
    validation: {
      urlInvalid,
      nameTooLong,
      descriptionTooLong,
      eventsEmpty,
      maxRetriesInvalid,
      maxConsecutiveFailuresInvalid,
      timeoutInvalid,
      initialDelayInvalid,
      maxDelayInvalid,
      alertFailureRateInvalid,
      alertWindowInvalid,
      hasValidationErrors,
    },
    save,
    reset,
  };
}
