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
import type { WebhookSubscription } from "../../domain/entities/Webhook";
import type {
  CreateWebhookRequest,
  UpdateWebhookRequest,
} from "../../domain/entities/WebhookRequests";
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
  const [url, setUrl] = useState("");
  const [description, setDescription] = useState("");
  const [selectedEvents, setSelectedEvents] = useState<string[]>([]);
  const [scope, setScope] = useState<string>(isPlatformScope ? "platform_only" : "tenant_only");
  const [maxRetries, setMaxRetries] = useState(3);
  const [maxConsecutiveFailures, setMaxConsecutiveFailures] = useState(10);

  // Initialize preloaded records too. A refetch of the same owner must not replace a draft.
  const record = mode === "edit" ? webhook : null;
  const [initial, setInitial] = useState<Pick<
    WebhookSubscription,
    "id" | "tenantId" | "events"
  > | null>(null);
  if (record?.id !== initial?.id || record?.tenantId !== initial?.tenantId) {
    setInitial(record ? { id: record.id, tenantId: record.tenantId, events: record.events } : null);
    setUrl(record?.url ?? "");
    setDescription(record?.description ?? "");
    setSelectedEvents(record?.events ?? []);
    setScope(record?.scope || (isPlatformScope ? "platform_only" : "tenant_only"));
    setMaxRetries(record?.maxRetries ?? 3);
    setMaxConsecutiveFailures(record?.maxConsecutiveFailures ?? 10);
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
  const createMutation = useMutation({
    mutationFn: (data: CreateWebhookRequest) =>
      isCurrent() ? webhookRepository.create(data) : Promise.resolve(undefined),
  });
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
        };
        if (mode === "create") {
          const created = await createMutation.mutateAsync({
            ...details,
            url,
            events: selectedEvents,
          });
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
  const isValid =
    !selectionConflict &&
    url.trim().length > 0 &&
    selectedEvents.length > 0 &&
    isValidWebhookUrl(url);

  const urlError =
    url.length > 0 && !isValidWebhookUrl(url) ? t("webhooks.urlHttpsRequired") : undefined;

  const eventsError = selectionConflict
    ? t("webhooks.eventsChanged")
    : selectedEvents.length === 0
      ? t("webhooks.eventsRequired")
      : undefined;

  return {
    // Form fields
    url,
    setUrl,
    description,
    setDescription,
    selectedEvents,
    setSelectedEvents,
    maxRetries,
    setMaxRetries,
    maxConsecutiveFailures,
    setMaxConsecutiveFailures,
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
    urlError,
    eventsError,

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
