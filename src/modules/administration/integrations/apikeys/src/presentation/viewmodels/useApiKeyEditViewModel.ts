/**
 * Dedicated Flagship API Key Edit ViewModel (`/integrations/apikeys/$id/edit`).
 *
 * Orchestrates dirty-tracked editing across Basic Info, Use Case/Icon, Scopes (no-widening),
 * IP Allowlist, Allowed Origins (CORS), Rate/Quota Limits, Alerts, and steward-only Owner,
 * alongside live 7-day ECharts insights and deterministic Security Posture preview.
 * `environment` is strictly immutable and never sent on update.
 */
"use client";

import { useState } from "react";
import {
  API_KEY_USE_CASE_DEFAULTS,
  normalizeAllowedOrigins,
  resolveRateLimitProfileId,
  type ApiKeyEnvironment,
  type ApiKeyIconColor,
  type ApiKeyIconKey,
  type ApiKeyRateLimitProfileId,
  type ApiKeyUseCase,
} from "../../domain/entities/ApiKeyMetadata";
import { computeApiKeySecurityPosture } from "../../domain/entities/ApiKeySecurityPosture";
import type { UpdateApiKeyDetailRequest } from "../../domain/entities/ApiKeyDetail";
import type { ApiKeyOwnerOption } from "../../domain/entities/ApiKeyInsights";
import { normalizeApiKeyAddresses, validateApiKeyAddresses } from "./apiKeyAddresses";
import { useApiKeyDetailViewModel } from "./useApiKeyDetailViewModel";
import { useApiKeyInsights } from "./useApiKeyInsights";
import { useIsApiKeyFieldRestricted } from "./useApiKeyRestrictedFields";

export interface ApiKeyEditDraft {
  name: string;
  description: string;
  useCase: ApiKeyUseCase | null;
  iconKey: ApiKeyIconKey | null;
  iconColor: ApiKeyIconColor | null;
  scopes: string[];
  rateLimitPerMinute: string;
  monthlyQuota: string;
  alertThresholdPercent: string;
  ipWhitelist: string;
  allowedOrigins: string;
  ownerUserId: string | null;
  notifyOnExpiry: boolean;
  notifyOnUnusualActivity: boolean;
  expirationMode: "never" | "date";
  expiresAtDate: string;
}

export interface UseApiKeyEditViewModelOptions {
  /** Optional tenant-member options injected by caller until a shared core picker contract exists. */
  ownerOptions?: readonly ApiKeyOwnerOption[];
}

function parseOptionalInt(value: string): number | null {
  const trimmed = value.trim();
  if (!trimmed) return null;
  const parsed = Number(trimmed);
  return Number.isInteger(parsed) ? parsed : null;
}

function parseExpirationDateMs(dateInput: string): number | null {
  const trimmed = dateInput.trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return null;
  const parsedMs = Date.parse(`${trimmed}T23:59:59.000Z`);
  return Number.isFinite(parsedMs) ? parsedMs : null;
}

function buildDraftKey(id: string | undefined, updatedToken: string): string {
  return JSON.stringify([id ?? "", updatedToken]);
}

function draftFromDetail(
  detail: NonNullable<ReturnType<typeof useApiKeyDetailViewModel>["detail"]>,
): ApiKeyEditDraft {
  return {
    name: detail.name,
    description: detail.description ?? "",
    useCase: detail.useCase ?? null,
    iconKey: detail.iconKey ?? null,
    iconColor: detail.iconColor ?? null,
    scopes: [...detail.scopesList],
    rateLimitPerMinute: detail.rateLimitPerMinute != null ? String(detail.rateLimitPerMinute) : "",
    monthlyQuota: detail.monthlyQuota != null ? String(detail.monthlyQuota) : "",
    alertThresholdPercent:
      detail.alertThresholdPercent != null ? String(detail.alertThresholdPercent) : "80",
    ipWhitelist: detail.ipWhitelist ?? "",
    allowedOrigins: detail.allowedOrigins ?? "",
    ownerUserId: detail.ownerUserId ?? null,
    notifyOnExpiry: detail.notifyOnExpiry ?? true,
    notifyOnUnusualActivity: detail.notifyOnUnusualActivity ?? false,
    expirationMode: detail.expiresAt ? "date" : "never",
    expiresAtDate:
      detail.expiresAt && Number.isFinite(Date.parse(detail.expiresAt))
        ? new Date(Date.parse(detail.expiresAt)).toISOString().slice(0, 10)
        : "",
  };
}

function sameDraft(a: ApiKeyEditDraft, b: ApiKeyEditDraft): boolean {
  return (
    a.name === b.name &&
    a.description === b.description &&
    a.useCase === b.useCase &&
    a.iconKey === b.iconKey &&
    a.iconColor === b.iconColor &&
    a.rateLimitPerMinute === b.rateLimitPerMinute &&
    a.monthlyQuota === b.monthlyQuota &&
    a.alertThresholdPercent === b.alertThresholdPercent &&
    normalizeApiKeyAddresses(a.ipWhitelist) === normalizeApiKeyAddresses(b.ipWhitelist) &&
    a.allowedOrigins.trim() === b.allowedOrigins.trim() &&
    a.ownerUserId === b.ownerUserId &&
    a.notifyOnExpiry === b.notifyOnExpiry &&
    a.notifyOnUnusualActivity === b.notifyOnUnusualActivity &&
    a.expirationMode === b.expirationMode &&
    (a.expirationMode === "never" || a.expiresAtDate === b.expiresAtDate) &&
    a.scopes.length === b.scopes.length &&
    a.scopes.every((code, index) => code === b.scopes[index])
  );
}

export function useApiKeyEditViewModel(keyId: string, options: UseApiKeyEditViewModelOptions = {}) {
  const detailVm = useApiKeyDetailViewModel(keyId);
  const insightsVm = useApiKeyInsights(keyId, 7, !!detailVm.detail);
  const restricted = useIsApiKeyFieldRestricted();
  const detail = detailVm.detail;

  const updatedToken = detail
    ? JSON.stringify([
        detail.name,
        detail.description,
        detail.scopes,
        detail.useCase,
        detail.iconKey,
        detail.iconColor,
        detail.rateLimitPerMinute,
        detail.monthlyQuota,
        detail.alertThresholdPercent,
        detail.ipWhitelist,
        detail.allowedOrigins,
        detail.ownerUserId,
        detail.notifyOnExpiry,
        detail.notifyOnUnusualActivity,
        detail.expiresAt,
      ])
    : "";
  const sourceKey = buildDraftKey(detail?.id, updatedToken);

  const [state, setState] = useState<{
    key: string;
    baseline: ApiKeyEditDraft | null;
    draft: ApiKeyEditDraft | null;
  }>(() => {
    const initialized = detail ? draftFromDetail(detail) : null;
    return { key: sourceKey, baseline: initialized, draft: initialized };
  });

  if (state.key !== sourceKey) {
    const initialized = detail ? draftFromDetail(detail) : null;
    setState({ key: sourceKey, baseline: initialized, draft: initialized });
  }

  const baseline = state.key === sourceKey ? state.baseline : null;
  const draft = state.key === sourceKey ? state.draft : null;
  const environment: ApiKeyEnvironment = detail?.environment ?? "Production";
  const isDirty = baseline !== null && draft !== null && !sameDraft(baseline, draft);

  const updateField = <K extends keyof ApiKeyEditDraft>(field: K, value: ApiKeyEditDraft[K]) => {
    setState((current) => {
      if (!current.draft) return current;
      return { ...current, draft: { ...current.draft, [field]: value } };
    });
  };

  const selectUseCase = (useCase: ApiKeyUseCase) => {
    const defaults = API_KEY_USE_CASE_DEFAULTS[useCase];
    setState((current) => {
      if (!current.draft) return current;
      const prevDefaults = current.draft.useCase
        ? API_KEY_USE_CASE_DEFAULTS[current.draft.useCase]
        : null;
      const shouldSyncIcon =
        useCase !== "custom" &&
        (current.draft.iconKey == null ||
          (prevDefaults !== null && current.draft.iconKey === prevDefaults.iconKey));
      const shouldSyncColor =
        useCase !== "custom" &&
        (current.draft.iconColor == null ||
          (prevDefaults !== null && current.draft.iconColor === prevDefaults.iconColor));
      return {
        ...current,
        draft: {
          ...current.draft,
          useCase,
          iconKey: shouldSyncIcon ? defaults.iconKey : current.draft.iconKey,
          iconColor: shouldSyncColor ? defaults.iconColor : current.draft.iconColor,
        },
      };
    });
  };

  const applyRateLimitProfile = (profileId: ApiKeyRateLimitProfileId) => {
    if (profileId === "custom") return;
    if (profileId === "platform_default") {
      // Backend UpdateApiKeyCommandHandler treats null as omit; keep existing caps intact.
      if (!baseline?.rateLimitPerMinute.trim()) updateField("rateLimitPerMinute", "");
      return;
    }
    const preset: Record<"conservative" | "standard" | "high_volume", string> = {
      conservative: "60",
      standard: "300",
      high_volume: "1000",
    };
    updateField("rateLimitPerMinute", preset[profileId]);
  };

  const MAX_INT32 = 2_147_483_647;
  const ipIssue =
    draft && !restricted("ipWhitelist") ? validateApiKeyAddresses(draft.ipWhitelist) : null;
  const originValidation =
    draft && !restricted("allowedOrigins")
      ? normalizeAllowedOrigins(draft.allowedOrigins, environment)
      : { origins: [], serialized: null, errors: [] };
  const nameError =
    draft && !restricted("name") && !draft.name.trim() ? "apikeys.settings.nameRequired" : null;
  const rateLimitNum = draft ? parseOptionalInt(draft.rateLimitPerMinute) : null;
  const rateLimitCleared =
    !restricted("rateLimitPerMinute") &&
    !!baseline?.rateLimitPerMinute.trim() &&
    !draft?.rateLimitPerMinute.trim();
  const rateLimitInvalid =
    !restricted("rateLimitPerMinute") &&
    (rateLimitCleared ||
      (!!draft?.rateLimitPerMinute.trim() &&
        (rateLimitNum === null || rateLimitNum < 1 || rateLimitNum > MAX_INT32)));
  const monthlyQuotaNum = draft ? parseOptionalInt(draft.monthlyQuota) : null;
  const monthlyQuotaCleared =
    !restricted("monthlyQuota") && !!baseline?.monthlyQuota.trim() && !draft?.monthlyQuota.trim();
  const monthlyQuotaInvalid =
    !restricted("monthlyQuota") &&
    (monthlyQuotaCleared ||
      (!!draft?.monthlyQuota.trim() &&
        (monthlyQuotaNum === null || monthlyQuotaNum < 1 || monthlyQuotaNum > MAX_INT32)));
  const alertThresholdNum = draft ? parseOptionalInt(draft.alertThresholdPercent) : null;
  const alertThresholdInvalid =
    !restricted("alertThresholdPercent") &&
    !!draft?.alertThresholdPercent.trim() &&
    (alertThresholdNum === null || alertThresholdNum < 0 || alertThresholdNum > 100);
  const [renderedAtMs] = useState(() => Date.now());
  const expirationDateError = (() => {
    if (!draft || restricted("expiresAt") || draft.expirationMode !== "date") return null;
    if (!draft.expiresAtDate.trim()) return "apikeys.flagship.edit.expirationDateRequired";
    const parsedMs = parseExpirationDateMs(draft.expiresAtDate);
    if (parsedMs === null || parsedMs <= renderedAtMs) {
      return "apikeys.flagship.edit.expirationDatePast";
    }
    return null;
  })();
  const hasValidationErrors =
    !!nameError ||
    !!ipIssue ||
    originValidation.errors.length > 0 ||
    rateLimitInvalid ||
    monthlyQuotaInvalid ||
    alertThresholdInvalid ||
    !!expirationDateError;

  const createdMs = detail?.createdAt ? Date.parse(detail.createdAt) : Number.NaN;
  const ageDays = Number.isFinite(createdMs)
    ? Math.max(0, (renderedAtMs - createdMs) / 86_400_000)
    : 0;
  const previewExpiresAt = (() => {
    if (!draft || restricted("expiresAt")) return detail?.expiresAt ?? null;
    if (draft.expirationMode === "never") return null;
    const parsedMs = parseExpirationDateMs(draft.expiresAtDate);
    return parsedMs !== null ? new Date(parsedMs).toISOString() : (detail?.expiresAt ?? null);
  })();

  const posturePreview = draft
    ? computeApiKeySecurityPosture({
        isCurrentlyActive: detail?.status === "active",
        expiresAt: previewExpiresAt,
        ipWhitelist: normalizeApiKeyAddresses(draft.ipWhitelist) || null,
        scopes: draft.scopes,
        rateLimitPerMinute: parseOptionalInt(draft.rateLimitPerMinute),
        monthlyQuota: parseOptionalInt(draft.monthlyQuota),
        allowedOrigins: originValidation.serialized,
        ageDays,
        useCase: draft.useCase,
        isFieldRestricted: restricted,
      })
    : null;

  const hideEmail = restricted("ownerEmail") || restricted("email");
  const rawOwnerOptions: ApiKeyOwnerOption[] = options.ownerOptions?.length
    ? [...options.ownerOptions]
    : insightsVm.insights?.owner
      ? [insightsVm.insights.owner]
      : detail?.ownerUserId && detail.ownerName
        ? [
            {
              userId: detail.ownerUserId,
              displayName: detail.ownerName,
              email: detail.ownerEmail ?? null,
              initials: detail.ownerInitials ?? "",
            },
          ]
        : [];
  const ownerOptions: ApiKeyOwnerOption[] = rawOwnerOptions.map((option) => ({
    ...option,
    email: hideEmail ? null : (option.email ?? null),
  }));

  const save = async (): Promise<boolean> => {
    if (!detail || !baseline || !draft || !isDirty || hasValidationErrors) return false;
    const patch: UpdateApiKeyDetailRequest = {};
    if (!restricted("name") && draft.name.trim() !== baseline.name.trim()) {
      patch.name = draft.name.trim();
    }
    if (!restricted("description") && draft.description !== baseline.description) {
      patch.description = draft.description;
    }
    if (!restricted("useCase") && draft.useCase !== baseline.useCase) {
      patch.useCase = draft.useCase ?? "";
    }
    if (!restricted("iconKey") && draft.iconKey !== baseline.iconKey) {
      patch.iconKey = draft.iconKey ?? "";
    }
    if (!restricted("iconColor") && draft.iconColor !== baseline.iconColor) {
      patch.iconColor = draft.iconColor ?? "";
    }
    if (
      !restricted("scopes") &&
      (draft.scopes.length !== baseline.scopes.length ||
        draft.scopes.some((code, index) => code !== baseline.scopes[index]))
    ) {
      patch.scopes = draft.scopes.join(",");
    }
    if (
      !restricted("rateLimitPerMinute") &&
      draft.rateLimitPerMinute !== baseline.rateLimitPerMinute
    ) {
      patch.rateLimitPerMinute = parseOptionalInt(draft.rateLimitPerMinute);
    }
    if (!restricted("monthlyQuota") && draft.monthlyQuota !== baseline.monthlyQuota) {
      patch.monthlyQuota = parseOptionalInt(draft.monthlyQuota);
    }
    if (
      !restricted("alertThresholdPercent") &&
      draft.alertThresholdPercent !== baseline.alertThresholdPercent
    ) {
      const nextThreshold = parseOptionalInt(draft.alertThresholdPercent);
      if (nextThreshold !== null) patch.alertThresholdPercent = nextThreshold;
    }
    if (!restricted("ipWhitelist")) {
      const nextIp = normalizeApiKeyAddresses(draft.ipWhitelist) || null;
      const prevIp = normalizeApiKeyAddresses(baseline.ipWhitelist) || null;
      if (nextIp !== prevIp) patch.ipWhitelist = nextIp ?? "";
    }
    if (
      !restricted("allowedOrigins") &&
      draft.allowedOrigins.trim() !== baseline.allowedOrigins.trim()
    ) {
      patch.allowedOrigins = originValidation.serialized ?? "";
    }
    if (!restricted("ownerUserId") && draft.ownerUserId !== baseline.ownerUserId) {
      patch.ownerUserId = draft.ownerUserId ?? "";
    }
    if (!restricted("notifyOnExpiry") && draft.notifyOnExpiry !== baseline.notifyOnExpiry) {
      patch.notifyOnExpiry = draft.notifyOnExpiry;
    }
    if (
      !restricted("notifyOnUnusualActivity") &&
      draft.notifyOnUnusualActivity !== baseline.notifyOnUnusualActivity
    ) {
      patch.notifyOnUnusualActivity = draft.notifyOnUnusualActivity;
    }
    if (!restricted("expiresAt")) {
      if (draft.expirationMode === "never" && baseline.expirationMode !== "never") {
        patch.clearExpiration = true;
      } else if (
        draft.expirationMode === "date" &&
        (draft.expirationMode !== baseline.expirationMode ||
          draft.expiresAtDate !== baseline.expiresAtDate)
      ) {
        const parsedMs = parseExpirationDateMs(draft.expiresAtDate);
        if (parsedMs === null || parsedMs <= Date.now()) return false;
        patch.expiresAt = new Date(parsedMs).toISOString();
      }
    }
    if (Object.keys(patch).length === 0) return false;
    return detailVm.update(patch);
  };

  const reset = () => {
    setState((current) => ({ ...current, draft: current.baseline }));
  };

  return {
    detailVm,
    insightsVm,
    detail,
    /** Environment is strictly immutable after creation (cannot be changed on edit). */
    environment,
    draft,
    isDirty,
    updateField,
    selectUseCase,
    rateLimitProfileId: resolveRateLimitProfileId(
      draft ? parseOptionalInt(draft.rateLimitPerMinute) : null,
    ),
    applyRateLimitProfile,
    canClearRateLimit: !baseline?.rateLimitPerMinute.trim(),
    ownerOptions,
    posturePreview,
    validation: {
      nameError,
      ipIssue,
      originErrors: originValidation.errors,
      rateLimitInvalid,
      monthlyQuotaInvalid,
      alertThresholdInvalid,
      expirationDateError,
      hasValidationErrors,
    },
    save,
    reset,
  };
}
