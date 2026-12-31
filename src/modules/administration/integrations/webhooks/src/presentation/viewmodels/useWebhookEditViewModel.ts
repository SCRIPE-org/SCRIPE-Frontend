/**
 * Dedicated Flagship Webhook Edit ViewModel (`/integrations/webhooks/$id/edit`).
 *
 * Orchestrates dirty-tracked editing across Endpoint Details, Identity/Use Case, Events,
 * Retry Policy, and steward-only Owner, alongside live deterministic Security Posture preview.
 * `environment` is strictly immutable after creation and never sent on update.
 * Signing secrets are never exposed on GET or stored in QueryClient/MutationCache.
 */
"use client";

import { useState } from "react";
import { useIsFieldRestricted } from "@core/hooks/use-restricted-fields";
import {
  WEBHOOK_USE_CASE_DEFAULTS,
  type WebhookEnvironment,
  type WebhookIconColor,
  type WebhookIconKey,
  type WebhookUseCase,
} from "../../domain/entities/WebhookMetadata";
import { computeWebhookSecurityPosture } from "../../domain/entities/WebhookSecurityPosture";
import type { WebhookOwnerOption } from "../../domain/entities/WebhookDashboard";
import type { UpdateWebhookRequest } from "../../domain/entities/WebhookRequests";
import { isValidWebhookUrl } from "../types/webhookFormTypes";
import { useWebhookDetailViewModel } from "./useWebhookDetailViewModel";

export interface WebhookEditDraft {
  name: string;
  url: string;
  description: string;
  scope: string;
  useCase: WebhookUseCase | null;
  iconKey: WebhookIconKey | null;
  iconColor: WebhookIconColor | null;
  events: string[];
  maxRetries: string;
  maxConsecutiveFailures: string;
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
    maxRetries: webhook.maxRetries != null ? String(webhook.maxRetries) : "",
    maxConsecutiveFailures:
      webhook.maxConsecutiveFailures != null ? String(webhook.maxConsecutiveFailures) : "",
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
    a.maxRetries === b.maxRetries &&
    a.maxConsecutiveFailures === b.maxConsecutiveFailures &&
    a.ownerUserId === b.ownerUserId &&
    sameEvents(a.events, b.events)
  );
}

export function useWebhookEditViewModel(
  webhookId: string,
  options: UseWebhookEditViewModelOptions = {},
) {
  const detailVm = useWebhookDetailViewModel(webhookId, options.enabled ?? true);
  const restricted = useIsWebhookFieldRestricted();
  const webhook = detailVm.webhook;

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
        webhook.maxRetries,
        webhook.maxConsecutiveFailures,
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

  const urlRestricted = restricted("url");
  const eventsRestricted = restricted("events");
  const maxRetriesRestricted = restricted("maxRetries");
  const maxConsecutiveFailuresRestricted = restricted("maxConsecutiveFailures");

  const urlInvalid =
    !urlRestricted && !!draft && (!draft.url.trim() || !isValidWebhookUrl(draft.url));
  const nameTooLong = !!draft && draft.name.trim().length > 100;
  const descriptionTooLong = !!draft && draft.description.length > 500;
  const eventsEmpty = !eventsRestricted && !!draft && draft.events.length === 0;
  const retriesNum = draft ? parseIntStrict(draft.maxRetries) : null;
  const maxRetriesInvalid =
    !maxRetriesRestricted && !!draft && (retriesNum === null || retriesNum < 0 || retriesNum > 10);
  const thresholdNum = draft ? parseIntStrict(draft.maxConsecutiveFailures) : null;
  const maxConsecutiveFailuresInvalid =
    !maxConsecutiveFailuresRestricted &&
    !!draft &&
    (thresholdNum === null || thresholdNum < 1 || thresholdNum > 100);
  const hasValidationErrors =
    urlInvalid ||
    nameTooLong ||
    descriptionTooLong ||
    eventsEmpty ||
    maxRetriesInvalid ||
    maxConsecutiveFailuresInvalid;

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
    if (draft.name.trim() !== baseline.name.trim()) patch.name = draft.name.trim();
    if (draft.description !== baseline.description) patch.description = draft.description;
    if (draft.scope !== baseline.scope) patch.scope = draft.scope;
    // Emit "" when clearing optional fields from a non-null baseline (null omits on C# PATCH).
    if (draft.useCase !== baseline.useCase) patch.useCase = draft.useCase ?? "";
    if (draft.iconKey !== baseline.iconKey) patch.iconKey = draft.iconKey ?? "";
    if (draft.iconColor !== baseline.iconColor) patch.iconColor = draft.iconColor ?? "";
    if (!eventsRestricted && !sameEvents(draft.events, baseline.events)) {
      patch.events = [...draft.events];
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
    if (draft.ownerUserId !== baseline.ownerUserId) patch.ownerUserId = draft.ownerUserId ?? "";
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
    ownerOptions,
    posturePreview,
    validation: {
      urlInvalid,
      nameTooLong,
      descriptionTooLong,
      eventsEmpty,
      maxRetriesInvalid,
      maxConsecutiveFailuresInvalid,
      hasValidationErrors,
    },
    save,
    reset,
  };
}
