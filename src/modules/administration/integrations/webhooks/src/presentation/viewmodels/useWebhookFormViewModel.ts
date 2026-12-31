/**
 * Webhook Form ViewModel
 *
 * Orchestrates webhook subscription creation and editing flows, integrating
 * validation rules, custom fields persistence, and event catalog queries.
 */
"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { getContextCacheEpoch, isContextEpochStale } from "@core/cache/context-epoch-fence";
import { integrationsContainer } from "@modules/integrations/di";
import { useI18n } from "@core/providers/i18n-provider";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useEnhancedToast } from "@core/hooks/use-enhanced-toast";
import { useAppStore } from "@core/store/useAppStore";
import { webhookKeys } from "./useWebhooksViewModel";
import { webhookDashboardKeys } from "./useWebhookDashboardSummary";
import type { WebhookSubscription } from "../../domain/entities/Webhook";
import {
  MAX_WEBHOOK_TAGS,
  WEBHOOK_USE_CASE_DEFAULTS,
  isValidWebhookTag,
  normalizeWebhookTag,
  type WebhookEnvironment,
  type WebhookIconColor,
  type WebhookIconKey,
  type WebhookRetryBackoffStrategy,
  type WebhookUseCase,
} from "../../domain/entities/WebhookMetadata";
import type { UpdateWebhookRequest } from "../../domain/entities/WebhookRequests";
import { CustomFieldValidationError } from "@core/crud/customFieldsExtension";
import {
  WEBHOOK_ENTITY_TYPE_KEY,
  type UseWebhookFormViewModelOptions,
  isValidWebhookUrl,
} from "../types/webhookFormTypes";
import { useWebhookCustomFields } from "./useWebhookCustomFields";
import { useWebhookEvents } from "./useWebhookEvents";

/**
 * Documentation for module export
 */
export { WEBHOOK_ENTITY_TYPE_KEY, type UseWebhookFormViewModelOptions, isValidWebhookUrl };

function sameSelection(left: readonly string[], right: readonly string[]) {
  const keys = new Set(left);
  return keys.size === new Set(right).size && right.every((key) => keys.has(key));
}

/**
 * React hook/ViewModel orchestrating state and data flows for webhook subscription forms.
 *
 * @param options Form mode, initial webhook entity, and optional completion callback.
 * @returns Comprehensive state, catalog queries, validation flags, and submission handlers.
 */
export function useWebhookFormViewModel({
  mode,
  webhook,
  onSuccess,
}: UseWebhookFormViewModelOptions) {
  const { webhookRepository } = integrationsContainer;
  const { t } = useI18n();
  const queryClient = useQueryClient();
  const { success, error: toastError } = useEnhancedToast();
  const { user } = useAppStore();
  const isPlatformScope = user?.tenantId === null;

  // ─── Form state ──────────────────────────────────────────
  const [name, setName] = useState("");
  const [url, setUrl] = useState("");
  const [description, setDescription] = useState("");
  const [environment, setEnvironment] = useState<WebhookEnvironment>("Production");
  const [useCase, setUseCase] = useState<WebhookUseCase>("system_integration");
  const [iconKey, setIconKey] = useState<WebhookIconKey>(
    WEBHOOK_USE_CASE_DEFAULTS.system_integration.iconKey,
  );
  const [iconColor, setIconColor] = useState<WebhookIconColor>(
    WEBHOOK_USE_CASE_DEFAULTS.system_integration.iconColor,
  );
  const [ownerUserId, setOwnerUserId] = useState<string | null>(null);
  const [selectedEvents, setSelectedEvents] = useState<string[]>([]);
  const [scope, setScope] = useState<string>(isPlatformScope ? "platform_only" : "tenant_only");
  const [maxRetries, setMaxRetries] = useState(3);
  const [maxConsecutiveFailures, setMaxConsecutiveFailures] = useState(10);
  const [timeoutSeconds, setTimeoutSeconds] = useState(30);
  const [retryBackoffStrategy, setRetryBackoffStrategy] =
    useState<WebhookRetryBackoffStrategy>("Exponential");
  const [initialRetryDelaySeconds, setInitialRetryDelaySeconds] = useState(10);
  const [maxRetryDelaySeconds, setMaxRetryDelaySeconds] = useState(1800);
  const [deadLetterEnabled, setDeadLetterEnabled] = useState(true);
  const [subscribeAllEvents, setSubscribeAllEvents] = useState(false);
  const [tags, setTags] = useState<string[]>([]);
  const [tagDraft, setTagDraft] = useState("");
  const [tagError, setTagError] = useState<string | null>(null);
  const [alertingEnabled, setAlertingEnabled] = useState(false);
  const [alertFailureRatePercent, setAlertFailureRatePercent] = useState(5);
  const [alertWindowMinutes, setAlertWindowMinutes] = useState(15);

  const addTag = (raw?: string): boolean => {
    const normalized = normalizeWebhookTag(raw ?? tagDraft);
    if (!normalized) return false;
    if (!isValidWebhookTag(normalized)) {
      setTagError(t("webhooks.flagship.tags.invalidError"));
      return false;
    }
    if (tags.includes(normalized)) {
      setTagError(t("webhooks.flagship.tags.duplicateError"));
      return false;
    }
    if (tags.length >= MAX_WEBHOOK_TAGS) {
      setTagError(t("webhooks.flagship.tags.limitError"));
      return false;
    }
    setTags((prev) => [...prev, normalized]);
    setTagDraft("");
    setTagError(null);
    return true;
  };

  const removeTag = (tag: string) => {
    setTags((prev) => prev.filter((item) => item !== tag));
    setTagError(null);
  };

  const selectUseCase = (next: WebhookUseCase) => {
    const defaults = WEBHOOK_USE_CASE_DEFAULTS[next];
    const prevDefaults = WEBHOOK_USE_CASE_DEFAULTS[useCase];
    setUseCase(next);
    if (next !== "custom") {
      if (iconKey === prevDefaults.iconKey) setIconKey(defaults.iconKey);
      if (iconColor === prevDefaults.iconColor) setIconColor(defaults.iconColor);
    }
  };

  // Initialize preloaded records too. A refetch of the same owner must not replace a draft.
  const record = mode === "edit" ? webhook : null;
  const [initial, setInitial] = useState<Pick<
    WebhookSubscription,
    "id" | "tenantId" | "events"
  > | null>(null);
  if (record?.id !== initial?.id || record?.tenantId !== initial?.tenantId) {
    setInitial(record ? { id: record.id, tenantId: record.tenantId, events: record.events } : null);
    setName(record?.name ?? "");
    setUrl(record?.url ?? "");
    setDescription(record?.description ?? "");
    setEnvironment(record?.environment ?? "Production");
    const nextUseCase = record?.useCase ?? "system_integration";
    setUseCase(nextUseCase);
    setIconKey(record?.iconKey ?? WEBHOOK_USE_CASE_DEFAULTS[nextUseCase].iconKey);
    setIconColor(record?.iconColor ?? WEBHOOK_USE_CASE_DEFAULTS[nextUseCase].iconColor);
    setOwnerUserId(record?.ownerUserId ?? null);
    setSelectedEvents(record?.events ?? []);
    setScope(record?.scope || (isPlatformScope ? "platform_only" : "tenant_only"));
    setMaxRetries(record?.maxRetries ?? 3);
    setMaxConsecutiveFailures(record?.maxConsecutiveFailures ?? 10);
    setTimeoutSeconds(record?.timeoutSeconds ?? 30);
    setRetryBackoffStrategy(record?.retryBackoffStrategy ?? "Exponential");
    setInitialRetryDelaySeconds(record?.initialRetryDelaySeconds ?? 10);
    setMaxRetryDelaySeconds(record?.maxRetryDelaySeconds ?? 1800);
    setDeadLetterEnabled(record?.deadLetterEnabled ?? true);
    setSubscribeAllEvents(record?.subscribeAllEvents ?? false);
    setTags(record?.tags ?? []);
    setTagDraft("");
    setTagError(null);
    setAlertingEnabled(record?.alertingEnabled ?? false);
    setAlertFailureRatePercent(record?.alertFailureRatePercent ?? 5);
    setAlertWindowMinutes(record?.alertWindowMinutes ?? 15);
  }

  // ─── Custom Fields ─────────────────────────────────────────
  const { customFieldsQuery, customFieldValues, updateCustomFieldValue, saveCustomFieldValues } =
    useWebhookCustomFields(mode, webhook?.id, t);

  // ─── Events catalog & filtering ───────────────────────────
  const {
    availableEvents,
    selectedCount,
    allSelected,
    retainedEvents,
    isLoadingEvents,
    eventSearchTerm,
    setEventSearchTerm,
    eventsByCategory,
    toggleEvent,
    selectAllInCategory,
    selectAll,
  } = useWebhookEvents(selectedEvents, setSelectedEvents, initial?.events);

  const selectionChanged = initial !== null && !sameSelection(initial.events, selectedEvents);
  const selectionConflict =
    selectionChanged && record && !sameSelection(initial.events, record.events);

  // ─── Mutations ───────────────────────────────────────────
  // The keyed editor owns both writes. A delayed response cannot start a
  // custom-field save or close a different editor after a scope transition.
  const [epoch] = useState(getContextCacheEpoch);
  const mounted = useRef(false);
  useLayoutEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);
  const isCurrent = () => mounted.current && !isContextEpochStale(epoch);
  const updateMutation = useMutation({
    mutationFn: async (data: UpdateWebhookRequest) => {
      if (!isCurrent() || !record) return false;
      await webhookRepository.update(record.id, data);
      return true;
    },
  });

  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async () => {
    if (!isCurrent() || isSubmitting || (mode === "edit" && (!record || selectionConflict))) return;
    setIsSubmitting(true);
    try {
      let ownerId: string;
      let createdRecord: WebhookSubscription | undefined;
      try {
        const details = {
          description: description || undefined,
          scope,
          maxRetries,
          maxConsecutiveFailures,
          timeoutSeconds,
          retryBackoffStrategy,
          initialRetryDelaySeconds,
          maxRetryDelaySeconds,
          deadLetterEnabled,
          subscribeAllEvents,
          tags,
          alertingEnabled,
          alertFailureRatePercent,
          alertWindowMinutes,
        };
        if (mode === "create") {
          // Call repository directly so the one-time signing secret never enters MutationCache.
          const resolvedEvents = subscribeAllEvents
            ? (availableEvents ?? []).map((item) => item.key)
            : selectedEvents;
          const created = isCurrent()
            ? await webhookRepository.create({
                ...details,
                url,
                name: name.trim() || undefined,
                environment,
                useCase,
                iconKey,
                iconColor,
                ownerUserId: ownerUserId || undefined,
                events: resolvedEvents,
              })
            : undefined;
          if (!created) return;
          createdRecord = created;
          ownerId = created.id;
        } else {
          if (!record) return;
          ownerId = record.id;
          // A metadata edit must not replay a stale event list.
          const events = selectionChanged && selectedEvents.length > 0 ? selectedEvents : undefined;
          const committed = await updateMutation.mutateAsync({
            ...details,
            url: url || undefined,
            events,
          });
          if (!committed) return;
          // Custom fields are a separate write. A retry must compare with the selection
          // already committed by this editor, even if that second write fails.
          if (events && isCurrent()) {
            setInitial({ id: record.id, tenantId: record.tenantId, events });
          }
        }
      } catch (err) {
        if (isCurrent())
          toastError({
            title: t("common.error"),
            description: err instanceof Error ? err.message : t("common.error"),
          });
        return;
      }
      // The list and detail share this prefix. Closing the editor does not undo
      // the repository commit, but a new security context owns a different cache.
      if (isContextEpochStale(epoch)) return;
      void queryClient.invalidateQueries({ queryKey: webhookKeys.all });
      void queryClient.invalidateQueries({ queryKey: webhookDashboardKeys.all });
      if (!isCurrent()) return;
      try {
        await saveCustomFieldValues(ownerId);
      } catch (err) {
        if (isCurrent())
          toastError({
            title:
              err instanceof CustomFieldValidationError
                ? err.message
                : t("webhooks.customFieldsSaveError"),
          });
        return;
      }
      if (!isCurrent()) return;
      if (mode === "edit") {
        success({ title: t("webhooks.updated"), description: t("webhooks.updatedDesc") });
        onSuccess?.();
      } else {
        success({ title: t("webhooks.created"), description: t("webhooks.createdDesc") });
        // Hand the one-time created record (including secret) directly to the caller's dialog.
        // Never persist created.secret into QueryClient, storage, URLs, or form defaults.
        onSuccess?.(createdRecord);
      }
    } finally {
      if (isCurrent()) setIsSubmitting(false);
    }
  };

  // ─── Validation ──────────────────────────────────────────
  const nameError = name.trim().length > 100 ? t("webhooks.flagship.edit.nameTooLong") : undefined;
  const maxRetriesError =
    !Number.isInteger(maxRetries) || maxRetries < 0 || maxRetries > 10
      ? t("webhooks.flagship.edit.maxRetriesInvalid")
      : undefined;
  const maxFailuresError =
    !Number.isInteger(maxConsecutiveFailures) ||
    maxConsecutiveFailures < 1 ||
    maxConsecutiveFailures > 100
      ? t("webhooks.flagship.edit.maxFailuresInvalid")
      : undefined;
  const timeoutError =
    !Number.isInteger(timeoutSeconds) || timeoutSeconds < 1 || timeoutSeconds > 60
      ? t("webhooks.flagship.retry.timeoutInvalid")
      : undefined;
  const initialDelayError =
    !Number.isInteger(initialRetryDelaySeconds) ||
    initialRetryDelaySeconds < 1 ||
    initialRetryDelaySeconds > 300
      ? t("webhooks.flagship.retry.initialDelayInvalid")
      : undefined;
  const maxDelayError =
    !Number.isInteger(maxRetryDelaySeconds) ||
    maxRetryDelaySeconds < 10 ||
    maxRetryDelaySeconds > 86400 ||
    maxRetryDelaySeconds < initialRetryDelaySeconds
      ? t("webhooks.flagship.retry.maxDelayInvalid")
      : undefined;
  const alertRateError =
    alertingEnabled &&
    (!Number.isInteger(alertFailureRatePercent) ||
      alertFailureRatePercent < 1 ||
      alertFailureRatePercent > 100)
      ? t("webhooks.flagship.alerting.rateInvalid")
      : undefined;
  const alertWindowError =
    alertingEnabled &&
    (!Number.isInteger(alertWindowMinutes) || alertWindowMinutes < 5 || alertWindowMinutes > 1440)
      ? t("webhooks.flagship.alerting.windowInvalid")
      : undefined;

  const hasEventsSelection = subscribeAllEvents
    ? (availableEvents?.length ?? 0) > 0
    : selectedEvents.length > 0;

  const isValid =
    !selectionConflict &&
    !nameError &&
    !maxRetriesError &&
    !maxFailuresError &&
    !timeoutError &&
    !initialDelayError &&
    !maxDelayError &&
    !alertRateError &&
    !alertWindowError &&
    url.trim().length > 0 &&
    hasEventsSelection &&
    isValidWebhookUrl(url);

  const urlError =
    url.length > 0 && !isValidWebhookUrl(url) ? t("webhooks.urlHttpsRequired") : undefined;

  const eventsError = selectionConflict
    ? t("webhooks.eventsChanged")
    : !hasEventsSelection
      ? t("webhooks.eventsRequired")
      : undefined;

  return {
    // Form fields
    name,
    setName,
    url,
    setUrl,
    description,
    setDescription,
    environment,
    setEnvironment,
    useCase,
    setUseCase,
    selectUseCase,
    iconKey,
    setIconKey,
    iconColor,
    setIconColor,
    ownerUserId,
    setOwnerUserId,
    selectedEvents,
    setSelectedEvents,
    maxRetries,
    setMaxRetries,
    maxConsecutiveFailures,
    setMaxConsecutiveFailures,
    timeoutSeconds,
    setTimeoutSeconds,
    retryBackoffStrategy,
    setRetryBackoffStrategy,
    initialRetryDelaySeconds,
    setInitialRetryDelaySeconds,
    maxRetryDelaySeconds,
    setMaxRetryDelaySeconds,
    deadLetterEnabled,
    setDeadLetterEnabled,
    subscribeAllEvents,
    setSubscribeAllEvents,
    tags,
    tagDraft,
    setTagDraft,
    tagError,
    addTag,
    removeTag,
    alertingEnabled,
    setAlertingEnabled,
    alertFailureRatePercent,
    setAlertFailureRatePercent,
    alertWindowMinutes,
    setAlertWindowMinutes,
    scope,
    setScope,
    isPlatformScope,

    // Event catalog
    availableEvents: availableEvents ?? [],
    selectedCount,
    allSelected,
    retainedEvents,
    eventsByCategory,
    isLoadingEvents,
    eventSearchTerm,
    setEventSearchTerm,

    // Actions
    handleSubmit,
    isSubmitting,

    // Validation
    isValid,
    nameError,
    urlError,
    eventsError,
    maxRetriesError,
    maxFailuresError,
    timeoutError,
    initialDelayError,
    maxDelayError,
    alertRateError,
    alertWindowError,

    // Custom fields
    customFieldConfigs: customFieldsQuery.fieldConfigs,
    customFieldsLoading: customFieldsQuery.isLoading,
    customFieldValues,
    updateCustomFieldValue,
    refetchCustomFields: customFieldsQuery.refetch,

    // Helpers
    toggleEvent,
    selectAllInCategory,
    selectAll,

    t,
    mode,
  };
}

/**
 * Exported type defining parameters and fields for webhook form view model configurations.
 */
export type WebhookFormViewModel = ReturnType<typeof useWebhookFormViewModel>;
