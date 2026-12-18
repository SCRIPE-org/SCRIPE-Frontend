"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useState, useCallback, useRef, useMemo, useEffect } from "react";
import { TENANT_SETTINGS_MY_QUERY_KEY } from "@core/common/dashboard-theme-prefs";
import { TENANT_SECURITY_POLICY_KEYS } from "@core/common/types/tenant-settings.types";
import { IDENTITY_PERMISSIONS } from "@core/common/types/permissions";
import { usePermission } from "@core/hooks/use-permission";
import { useEnhancedToast } from "@core/hooks/use-enhanced-toast";
import { useI18n } from "@core/providers/i18n-provider";
import { customizationContainer } from "@modules/customization/di";
import type { TenantSettings } from "../../domain/entities/TenantSettings";
import { DEFAULT_TENANT_SETTINGS } from "../../domain/entities/TenantSettings";

// Query keys factory
/**
 * Exported constant defining parameters and fields for tenant settings keys configurations.
 */
export const tenantSettingsKeys = {
  all: ["tenantSettings"] as const,
  my: () => TENANT_SETTINGS_MY_QUERY_KEY,
};

export interface SecurityPolicyConflictDiff {
  field: string;
  previousValue: unknown;
  serverValue: unknown;
  draftValue: unknown;
}

export interface SecurityPolicyConflictState {
  divergedKeys: string[];
  diffs: SecurityPolicyConflictDiff[];
  serverRowVersion: string | null;
  serverValues: Record<string, unknown>;
  serverBaseline: TenantSettings;
}

function pickSecurityPolicySnapshot(source: TenantSettings): Record<string, unknown> {
  const snapshot: Record<string, unknown> = {};
  const record = source as unknown as Record<string, unknown>;
  for (const key of TENANT_SECURITY_POLICY_KEYS) {
    snapshot[key] = record[key];
  }
  return snapshot;
}

function getDivergedSecurityKeys(
  baselineSnapshot: Record<string, unknown>,
  serverSettings: TenantSettings,
): string[] {
  const record = serverSettings as unknown as Record<string, unknown>;
  const diverged: string[] = [];
  for (const key of TENANT_SECURITY_POLICY_KEYS) {
    if (baselineSnapshot[key] !== record[key]) {
      diverged.push(key);
    }
  }
  return diverged;
}

function buildSecurityConflictState(
  divergedKeys: string[],
  baselineSecuritySnapshot: Record<string, unknown>,
  committedBaseline: TenantSettings,
  currentSecurityEdits: Partial<TenantSettings>,
): SecurityPolicyConflictState {
  const serverRecord = committedBaseline as unknown as Record<string, unknown>;
  const editsRecord = currentSecurityEdits as Record<string, unknown>;
  const fields = Array.from(new Set([...divergedKeys, ...Object.keys(editsRecord)]));
  const diffs: SecurityPolicyConflictDiff[] = fields.map((field) => ({
    field,
    previousValue: baselineSecuritySnapshot[field],
    serverValue: serverRecord[field],
    draftValue: Object.prototype.hasOwnProperty.call(editsRecord, field)
      ? editsRecord[field]
      : serverRecord[field],
  }));

  return {
    divergedKeys,
    diffs,
    serverRowVersion: committedBaseline.rowVersion ?? null,
    serverValues: pickSecurityPolicySnapshot(committedBaseline),
    serverBaseline: committedBaseline,
  };
}

function didGeneralPayloadCommit(
  generalPayload: Partial<TenantSettings>,
  serverSettings: TenantSettings,
): boolean {
  const entries = Object.entries(generalPayload).filter(([key]) => key !== "rowVersion");
  if (entries.length === 0) return false;
  const serverRecord = serverSettings as unknown as Record<string, unknown>;
  return entries.every(([key, value]) => serverRecord[key] === value);
}

function isConflictError(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;
  const status = (error as { status?: number }).status;
  if (status === 409) return true;
  const message = (error as { message?: string }).message ?? "";
  return message.includes("409") || /conflict/i.test(message);
}

function reconcileSparseEditsAfterRecovery(params: {
  currentEdits: Partial<TenantSettings>;
  generalSubmittedSnapshot: Partial<TenantSettings> | null;
  generalCommitted: boolean;
  committedBaseline: TenantSettings;
}): Partial<TenantSettings> {
  const { currentEdits, generalSubmittedSnapshot, generalCommitted, committedBaseline } = params;
  const next: Record<string, unknown> = {};
  const committedRecord = committedBaseline as unknown as Record<string, unknown>;

  for (const [key, value] of Object.entries(currentEdits as Record<string, unknown>)) {
    if (key === "rowVersion" || key === "settingsVersion") continue;
    if (TENANT_SECURITY_POLICY_KEYS.has(key)) {
      if (value !== committedRecord[key]) {
        next[key] = value;
      }
      continue;
    }

    const wasInSubmitted =
      generalSubmittedSnapshot !== null &&
      Object.prototype.hasOwnProperty.call(generalSubmittedSnapshot, key);
    const submittedVal = wasInSubmitted
      ? (generalSubmittedSnapshot as Record<string, unknown>)[key]
      : undefined;
    const editedDuringSave = wasInSubmitted ? value !== submittedVal : true;

    if (generalCommitted) {
      if (editedDuringSave && value !== committedRecord[key]) {
        next[key] = value;
      }
    } else if (value !== committedRecord[key]) {
      next[key] = value;
    }
  }

  return next as Partial<TenantSettings>;
}

function notifyTenantBrandingRefresh(): void {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent("tenant-branding-refresh"));
  }
}

function pickCommittedSettingsPatch(
  payload: Partial<TenantSettings> | null | undefined,
): Partial<TenantSettings> {
  if (!payload) return {};
  const next: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(payload as Record<string, unknown>)) {
    if (key === "rowVersion" || key === "settingsVersion") continue;
    next[key] = value;
  }
  return next as Partial<TenantSettings>;
}

/**
 * ViewModel for the My Tenant Settings page
 * Handles fetching and updating tenant settings via repository
 */
export function useTenantSettingsViewModel() {
  const { t } = useI18n();
  const { toast } = useEnhancedToast();
  const queryClient = useQueryClient();
  // Track ONLY explicit user edits plus the pinned baseline snapshot the open form started from,
  // preventing background cache refreshes from converting untouched policy fields into fake edits.
  const [draftEdits, setDraftEdits] = useState<Partial<TenantSettings>>({});
  const [draftBaseSettings, setDraftBaseSettings] = useState<TenantSettings | null>(null);
  const [securityConflict, setSecurityConflict] = useState<SecurityPolicyConflictState | null>(
    null,
  );
  const [unverifiedGeneralSave, setUnverifiedGeneralSave] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);
  const draftGenerationRef = useRef(0);
  const draftEditsRef = useRef<Partial<TenantSettings>>({});
  const uncertainWriteEpochRef = useRef(0);
  const verifyRequestIdRef = useRef(0);
  const isVerifyingRef = useRef(false);

  useEffect(() => {
    draftEditsRef.current = draftEdits;
  }, [draftEdits]);

  // Get repository from system DI container
  const tenantSettingsRepository = customizationContainer.tenantSettingsRepository;

  // Fetch settings via repository
  const {
    data: settings,
    isLoading,
    error,
    isError,
  } = useQuery<TenantSettings, Error>({
    queryKey: tenantSettingsKeys.my(),
    queryFn: async () => {
      const result = await tenantSettingsRepository.getMySettings();
      if (result.kind === "err") {
        throw result.error;
      }
      return result.value;
    },
    staleTime: 5 * 60 * 1000, // 5 minutes
  });

  const canUpdateSecurityPolicy = usePermission(IDENTITY_PERMISSIONS.TENANT_SECURITY_POLICY_UPDATE);

  // Live server settings for rendering unedited fields; pinned baseline for dirty diff & preflight version
  const baselineSettings = settings ?? DEFAULT_TENANT_SETTINGS;
  const comparisonBaseline = draftBaseSettings ?? baselineSettings;
  const hasExplicitEdits = Object.keys(draftEdits).length > 0;
  const effectiveSettings: TenantSettings = hasExplicitEdits
    ? { ...baselineSettings, ...draftEdits }
    : baselineSettings;

  // Mode is backend-driven: "my" | "system" | "tenant"
  const mode: "my" | "system" | "tenant" =
    settings?.mode === "system" ? "system" : settings?.mode === "tenant" ? "tenant" : "my";

  // Determine dirty fields strictly from explicit user edits vs the pinned form baseline
  const dirtyKeys = (Object.keys(draftEdits) as Array<keyof TenantSettings>).filter(
    (key) =>
      key !== "rowVersion" &&
      key !== "settingsVersion" &&
      draftEdits[key] !== comparisonBaseline[key],
  );
  const securityDirtyKeys = dirtyKeys.filter((key) => TENANT_SECURITY_POLICY_KEYS.has(String(key)));
  const generalDirtyKeys = dirtyKeys.filter((key) => !TENANT_SECURITY_POLICY_KEYS.has(String(key)));

  const conflictMessage = t("tenantSettings.securityPolicyConflict", {
    defaultValue:
      "Security policies changed in another session while saving branding. General settings were saved; please review security settings before retrying.",
  });

  // Save mutation via repository (routes customization vs security policy separately)
  const saveMutation = useMutation({
    mutationFn: async ({
      generalPayload,
      securityPayload,
      preSubmitBaseline,
      baselineSecuritySnapshot,
      unsavedSecurityValues,
      submitGeneration,
    }: {
      generalPayload: Partial<TenantSettings> | null;
      securityPayload: Partial<TenantSettings> | null;
      preSubmitBaseline: TenantSettings;
      baselineSecuritySnapshot: Record<string, unknown>;
      unsavedSecurityValues: Partial<TenantSettings>;
      submitGeneration: number;
    }) => {
      const applyServerBaselineAndReconcile = (
        committedBaseline: TenantSettings,
        generalCommitted: boolean,
        divergedKeys: string[],
      ) => {
        queryClient.setQueryData(tenantSettingsKeys.my(), committedBaseline);
        queryClient.invalidateQueries({ queryKey: ["tenant-branding"] });
        queryClient.invalidateQueries({ queryKey: tenantSettingsKeys.my() });
        notifyTenantBrandingRefresh();

        // Do not resurrect canceled edits if the user reset/canceled while requests were in-flight
        if (draftGenerationRef.current !== submitGeneration) {
          return;
        }

        const reconciledNow = reconcileSparseEditsAfterRecovery({
          currentEdits: draftEditsRef.current,
          generalSubmittedSnapshot: generalPayload,
          generalCommitted,
          committedBaseline,
        });
        const nextSecurityEdits: Partial<TenantSettings> = {};
        for (const key of TENANT_SECURITY_POLICY_KEYS) {
          const k = key as keyof TenantSettings;
          if (Object.prototype.hasOwnProperty.call(reconciledNow, k)) {
            (nextSecurityEdits as Record<string, unknown>)[key] = reconciledNow[k];
          }
        }

        draftEditsRef.current = reconciledNow;
        setDraftEdits((currentEdits) => {
          if (draftGenerationRef.current !== submitGeneration) {
            return currentEdits;
          }
          const reconciled = reconcileSparseEditsAfterRecovery({
            currentEdits,
            generalSubmittedSnapshot: generalPayload,
            generalCommitted,
            committedBaseline,
          });
          draftEditsRef.current = reconciled;
          return reconciled;
        });

        setDraftBaseSettings((prev) =>
          draftGenerationRef.current !== submitGeneration
            ? prev
            : Object.keys(reconciledNow).length > 0
              ? committedBaseline
              : null,
        );

        if (
          divergedKeys.length > 0 &&
          Object.keys(nextSecurityEdits).length > 0 &&
          draftGenerationRef.current === submitGeneration
        ) {
          setSecurityConflict(
            buildSecurityConflictState(
              divergedKeys,
              baselineSecuritySnapshot,
              committedBaseline,
              nextSecurityEdits,
            ),
          );
        }
      };

      let generalCommitted = false;
      if (generalPayload) {
        let generalError: unknown = null;
        try {
          const result = await tenantSettingsRepository.updateMySettings(generalPayload);
          if (result.kind === "err") {
            generalError = result.error;
          } else {
            generalCommitted = true;
          }
        } catch (err) {
          generalError = err;
        }

        if (generalError !== null) {
          // Verify whether the general PUT committed server-side despite a dropped response/network failure.
          const verifyResult = await tenantSettingsRepository.getMySettings().catch(() => null);
          if (verifyResult?.kind === "ok") {
            const committedOnServer = didGeneralPayloadCommit(generalPayload, verifyResult.value);
            // Always check policy divergence even for branding-only saves in case a policy edit was added mid-flight.
            const divergedKeys = getDivergedSecurityKeys(
              baselineSecuritySnapshot,
              verifyResult.value,
            );
            applyServerBaselineAndReconcile(verifyResult.value, committedOnServer, divergedKeys);
          } else {
            // Keep the unverified-write warning independent of Cancel/draftGenerationRef so a newer draft cannot skip verification.
            uncertainWriteEpochRef.current += 1;
            setUnverifiedGeneralSave(true);
          }
          throw generalError;
        }
      }

      if (securityPayload) {
        let cachedRefreshed: TenantSettings | null = null;
        try {
          let nextRowVersion = securityPayload.rowVersion;
          const refreshed = await tenantSettingsRepository.getMySettings();
          if (refreshed?.kind === "ok") {
            cachedRefreshed = refreshed.value;
            const divergedKeys = getDivergedSecurityKeys(baselineSecuritySnapshot, refreshed.value);
            if (divergedKeys.length > 0) {
              throw new Error(conflictMessage);
            }
            nextRowVersion = refreshed.value.rowVersion ?? nextRowVersion;
          }
          const secResult = await tenantSettingsRepository.updateSecurityPolicy({
            ...securityPayload,
            rowVersion: nextRowVersion,
          });
          if (secResult.kind === "err") {
            throw secResult.error;
          }
        } catch (secError) {
          const latestResult =
            cachedRefreshed && secError instanceof Error && secError.message === conflictMessage
              ? { kind: "ok" as const, value: cachedRefreshed }
              : await tenantSettingsRepository.getMySettings().catch(() => null);
          const committedBaseline: TenantSettings =
            latestResult?.kind === "ok"
              ? latestResult.value
              : { ...preSubmitBaseline, ...(generalCommitted ? generalPayload : undefined) };
          const divergedKeys =
            latestResult?.kind === "ok"
              ? getDivergedSecurityKeys(baselineSecuritySnapshot, committedBaseline)
              : [];
          const conflictDetected = divergedKeys.length > 0 || isConflictError(secError);
          if (generalCommitted || conflictDetected) {
            applyServerBaselineAndReconcile(
              committedBaseline,
              generalCommitted,
              conflictDetected && divergedKeys.length === 0 && latestResult?.kind === "ok"
                ? Object.keys(unsavedSecurityValues)
                : divergedKeys,
            );
          }
          throw secError;
        }
      }
    },
    onSuccess: (_data, variables) => {
      toast({
        title: t("tenantSettings.saveSuccess"),
        variant: "default",
      });
      setUnverifiedGeneralSave(false);
      setSecurityConflict(null);
      queryClient.invalidateQueries({ queryKey: tenantSettingsKeys.my() });
      queryClient.invalidateQueries({ queryKey: ["tenant-branding"] });
      notifyTenantBrandingRefresh();

      if (draftGenerationRef.current !== variables.submitGeneration) {
        return;
      }

      const computeRemainingAfterSuccess = (currentEdits: Partial<TenantSettings>) => {
        const remaining: Record<string, unknown> = {};
        const genSubmitted = (variables.generalPayload ?? {}) as Record<string, unknown>;
        const secSubmitted = (variables.unsavedSecurityValues ?? {}) as Record<string, unknown>;
        for (const [key, val] of Object.entries(currentEdits as Record<string, unknown>)) {
          const submittedVal = TENANT_SECURITY_POLICY_KEYS.has(key)
            ? Object.prototype.hasOwnProperty.call(secSubmitted, key)
              ? secSubmitted[key]
              : undefined
            : Object.prototype.hasOwnProperty.call(genSubmitted, key)
              ? genSubmitted[key]
              : undefined;
          const hadSubmitted = TENANT_SECURITY_POLICY_KEYS.has(key)
            ? Object.prototype.hasOwnProperty.call(secSubmitted, key)
            : Object.prototype.hasOwnProperty.call(genSubmitted, key);
          if (!hadSubmitted || val !== submittedVal) {
            remaining[key] = val;
          }
        }
        return remaining as Partial<TenantSettings>;
      };

      const remainingNow = computeRemainingAfterSuccess(draftEditsRef.current);
      const hasRemainingInFlightEdits = Object.keys(remainingNow).length > 0;
      draftEditsRef.current = remainingNow;
      setDraftEdits((currentEdits) => {
        const next = computeRemainingAfterSuccess(currentEdits);
        draftEditsRef.current = next;
        return next;
      });
      if (!hasRemainingInFlightEdits) {
        setDraftBaseSettings(null);
      } else {
        // Advance only the committed fields on the pinned baseline so mid-save reversions
        // back to the pre-save value remain dirty and actionable while keeping untouched policy baselines intact.
        const committedPatch: Partial<TenantSettings> = {
          ...pickCommittedSettingsPatch(variables.generalPayload),
          ...pickCommittedSettingsPatch(variables.unsavedSecurityValues),
        };
        setDraftBaseSettings((prev) => ({
          ...(prev ?? variables.preSubmitBaseline),
          ...committedPatch,
        }));
      }
    },
    onError: (error: Error) => {
      toast({
        title: t("tenantSettings.saveError"),
        description: error.message,
        variant: "destructive",
      });
    },
  });

  // Update field helper — refuses security-policy mutations without permission,
  // retains explicit reversions while a save/verify is in-flight, and releases the pinned baseline when empty.
  const updateField = useCallback(
    <K extends keyof TenantSettings>(field: K, value: TenantSettings[K]) => {
      if (!canUpdateSecurityPolicy && TENANT_SECURITY_POLICY_KEYS.has(String(field))) {
        return;
      }
      const pinnedBase = draftBaseSettings ?? baselineSettings;
      const isInFlight = saveMutation.isPending || isVerifyingRef.current;
      const computeNext = (prev: Partial<TenantSettings>): Partial<TenantSettings> => {
        if (value === pinnedBase[field] && !isInFlight) {
          const next = { ...prev };
          delete next[field];
          return next;
        }
        return { ...prev, [field]: value };
      };
      const nextDraft = computeNext(draftEditsRef.current);
      draftEditsRef.current = nextDraft;
      setDraftEdits((prev) => {
        const next = computeNext(prev);
        draftEditsRef.current = next;
        return next;
      });
      if (Object.keys(nextDraft).length === 0 && !isInFlight && !securityConflict) {
        setDraftBaseSettings(null);
      } else {
        setDraftBaseSettings((prevBase) => prevBase ?? baselineSettings);
      }
    },
    [
      canUpdateSecurityPolicy,
      baselineSettings,
      draftBaseSettings,
      saveMutation.isPending,
      securityConflict,
    ],
  );

  // Check if there are unsaved changes
  const dirtyKeyCount = dirtyKeys.length;
  const hasChanges = dirtyKeyCount > 0;
  const hasSecurityChanges = securityDirtyKeys.length > 0;

  // Save handler — strictly isolates branding/customization saves from security policies
  // and preserves unresolved policy conflicts until the administrator explicitly reconciles.
  const saveSettings = useCallback(() => {
    if (dirtyKeyCount === 0) return;

    if (unverifiedGeneralSave) {
      toast({
        title: t("tenantSettings.unverifiedGeneralSaveTitle"),
        description: t("tenantSettings.unverifiedGeneralSaveDesc"),
        variant: "destructive",
      });
      return;
    }

    if (securityConflict && securityDirtyKeys.length > 0 && canUpdateSecurityPolicy) {
      toast({
        title: t("tenantSettings.saveError"),
        description: conflictMessage,
        variant: "destructive",
      });
      return;
    }

    const platformManagedFields = new Set<string>([
      "maxAdmins",
      "maxRoles",
      "maxSubTenants",
      "auditEnabled",
      "auditRetentionDays",
    ]);

    let generalPayload: Partial<TenantSettings> | null = null;
    const allowedGeneralKeys =
      mode === "my"
        ? generalDirtyKeys.filter((key) => !platformManagedFields.has(String(key)))
        : generalDirtyKeys;

    if (allowedGeneralKeys.length > 0) {
      const nextGeneral: Partial<TenantSettings> = {
        rowVersion: comparisonBaseline.rowVersion ?? settings?.rowVersion,
      };
      for (const key of allowedGeneralKeys) {
        (nextGeneral as Record<string, unknown>)[String(key)] = draftEdits[key];
      }
      generalPayload = nextGeneral;
    }

    let securityPayload: Partial<TenantSettings> | null = null;
    const unsavedSecurityValues: Partial<TenantSettings> = {};
    if (securityDirtyKeys.length > 0 && canUpdateSecurityPolicy) {
      const nextSecurity: Partial<TenantSettings> = {
        rowVersion: comparisonBaseline.rowVersion ?? settings?.rowVersion,
      };
      for (const key of securityDirtyKeys) {
        const value = draftEdits[key];
        (nextSecurity as Record<string, unknown>)[String(key)] = value;
        (unsavedSecurityValues as Record<string, unknown>)[String(key)] = value;
      }
      securityPayload = nextSecurity;
    }

    if (!generalPayload && !securityPayload) return;
    saveMutation.mutate({
      generalPayload,
      securityPayload,
      preSubmitBaseline: comparisonBaseline,
      baselineSecuritySnapshot: pickSecurityPolicySnapshot(comparisonBaseline),
      unsavedSecurityValues,
      submitGeneration: draftGenerationRef.current,
    });
  }, [
    dirtyKeyCount,
    unverifiedGeneralSave,
    securityConflict,
    generalDirtyKeys,
    securityDirtyKeys,
    canUpdateSecurityPolicy,
    mode,
    comparisonBaseline,
    settings,
    draftEdits,
    saveMutation,
    toast,
    t,
    conflictMessage,
  ]);

  // Verify current server settings after an interrupted save whose verification read also failed.
  // Bound to the active uncertain-write epoch and verify request sequence so stale Verify reads cannot clear newer warnings.
  const verifyAndReconcileSettings = useCallback(async (): Promise<boolean> => {
    const requestId = ++verifyRequestIdRef.current;
    const targetWriteEpoch = uncertainWriteEpochRef.current;
    const verifyGeneration = draftGenerationRef.current;
    const pinnedBaseline = comparisonBaseline;
    const pinnedPolicySnapshot = pickSecurityPolicySnapshot(pinnedBaseline);
    isVerifyingRef.current = true;
    setIsVerifying(true);
    try {
      const result = await tenantSettingsRepository.getMySettings().catch(() => null);
      if (result?.kind !== "ok") {
        return false;
      }
      // Reject stale/superseded Verify reads if a newer uncertain write or newer verify/reload occurred in-flight.
      if (
        uncertainWriteEpochRef.current !== targetWriteEpoch ||
        verifyRequestIdRef.current !== requestId
      ) {
        return false;
      }

      const serverLatest = result.value;
      queryClient.setQueryData(tenantSettingsKeys.my(), serverLatest);
      queryClient.invalidateQueries({ queryKey: ["tenant-branding"] });
      queryClient.invalidateQueries({ queryKey: tenantSettingsKeys.my() });
      notifyTenantBrandingRefresh();

      // Leave draft and conflict state untouched if Cancel or Reload changed the draft generation during the GET.
      if (draftGenerationRef.current !== verifyGeneration) {
        setUnverifiedGeneralSave(false);
        return true;
      }

      const serverRecord = serverLatest as unknown as Record<string, unknown>;
      const computeRemaining = (edits: Partial<TenantSettings>) => {
        const remainingEdits: Record<string, unknown> = {};
        const remainingSecurityEdits: Partial<TenantSettings> = {};
        for (const [k, v] of Object.entries(edits as Record<string, unknown>)) {
          if (v !== serverRecord[k]) {
            remainingEdits[k] = v;
            if (TENANT_SECURITY_POLICY_KEYS.has(k)) {
              (remainingSecurityEdits as Record<string, unknown>)[k] = v;
            }
          }
        }
        return {
          remainingEdits: remainingEdits as Partial<TenantSettings>,
          remainingSecurityEdits,
        };
      };

      const { remainingEdits: currentRemaining, remainingSecurityEdits } = computeRemaining(
        draftEditsRef.current,
      );
      const divergedKeys = getDivergedSecurityKeys(pinnedPolicySnapshot, serverLatest);
      const hasPendingSecurityEdits = Object.keys(remainingSecurityEdits).length > 0;

      draftEditsRef.current = currentRemaining;
      setDraftEdits((currentEdits) => {
        if (draftGenerationRef.current !== verifyGeneration) {
          return currentEdits;
        }
        const { remainingEdits } = computeRemaining(currentEdits);
        draftEditsRef.current = remainingEdits;
        return remainingEdits;
      });
      setDraftBaseSettings((prev) => {
        if (draftGenerationRef.current !== verifyGeneration) {
          return prev;
        }
        return Object.keys(currentRemaining).length > 0 ? serverLatest : null;
      });
      setUnverifiedGeneralSave(false);

      if (divergedKeys.length > 0 && hasPendingSecurityEdits) {
        setSecurityConflict(
          buildSecurityConflictState(
            divergedKeys,
            pinnedPolicySnapshot,
            serverLatest,
            remainingSecurityEdits,
          ),
        );
      }
      return true;
    } finally {
      if (verifyRequestIdRef.current === requestId) {
        isVerifyingRef.current = false;
        setIsVerifying(false);
      }
    }
  }, [comparisonBaseline, tenantSettingsRepository, queryClient]);

  // Fetch authoritative server settings before discarding edits and clearing unverified-save warning
  const reloadFromServer = useCallback(async (): Promise<boolean> => {
    const requestId = ++verifyRequestIdRef.current;
    const targetWriteEpoch = uncertainWriteEpochRef.current;
    draftGenerationRef.current += 1;
    const result = await tenantSettingsRepository.getMySettings().catch(() => null);
    if (result?.kind !== "ok") {
      return false;
    }
    if (
      uncertainWriteEpochRef.current !== targetWriteEpoch ||
      verifyRequestIdRef.current !== requestId
    ) {
      return false;
    }
    queryClient.setQueryData(tenantSettingsKeys.my(), result.value);
    queryClient.invalidateQueries({ queryKey: ["tenant-branding"] });
    queryClient.invalidateQueries({ queryKey: tenantSettingsKeys.my() });
    notifyTenantBrandingRefresh();
    draftEditsRef.current = {};
    setDraftEdits({});
    setDraftBaseSettings(null);
    setSecurityConflict(null);
    setUnverifiedGeneralSave(false);
    return true;
  }, [tenantSettingsRepository, queryClient]);

  // Reset form (discards local edits and clears conflicts; never drops an unverified-save warning without server verification)
  const resetForm = useCallback(() => {
    draftGenerationRef.current += 1;
    draftEditsRef.current = {};
    setDraftEdits({});
    setDraftBaseSettings(null);
    setSecurityConflict(null);
  }, []);

  // Derive displayed conflict draft values dynamically from live draftEdits while keeping previous/server fixed
  const liveSecurityConflict = useMemo<SecurityPolicyConflictState | null>(() => {
    if (!securityConflict) return null;
    const editsRecord = draftEdits as Record<string, unknown>;
    const existingFields = new Set(securityConflict.diffs.map((d) => d.field));
    const updatedDiffs: SecurityPolicyConflictDiff[] = securityConflict.diffs.map((diff) => ({
      ...diff,
      draftValue: Object.prototype.hasOwnProperty.call(editsRecord, diff.field)
        ? editsRecord[diff.field]
        : diff.serverValue,
    }));
    for (const [field, value] of Object.entries(editsRecord)) {
      if (TENANT_SECURITY_POLICY_KEYS.has(field) && !existingFields.has(field)) {
        updatedDiffs.push({
          field,
          previousValue: (comparisonBaseline as unknown as Record<string, unknown>)[field],
          serverValue: securityConflict.serverValues[field],
          draftValue: value,
        });
      }
    }
    return {
      ...securityConflict,
      diffs: updatedDiffs,
    };
  }, [securityConflict, draftEdits, comparisonBaseline]);

  // Adopt the server's intervening value for a single security field during conflict reconciliation
  const useServerSecurityField = useCallback((field: string) => {
    const nextSnapshot = { ...draftEditsRef.current };
    delete nextSnapshot[field as keyof TenantSettings];
    draftEditsRef.current = nextSnapshot;
    setDraftEdits((prev) => {
      const next = { ...prev };
      delete next[field as keyof TenantSettings];
      draftEditsRef.current = next;
      return next;
    });
    setSecurityConflict((prev) => {
      if (!prev) return null;
      const remainingDiverged = prev.divergedKeys.filter((k) => k !== field);
      const remainingDiffs = prev.diffs.filter((d) => d.field !== field);
      if (remainingDiffs.length === 0 && remainingDiverged.length === 0) {
        setDraftBaseSettings(prev.serverBaseline);
        return null;
      }
      return {
        ...prev,
        divergedKeys: remainingDiverged,
        diffs: remainingDiffs,
      };
    });
  }, []);

  // Explicitly mark the concurrent policy conflict as reviewed against current server state
  const acknowledgeSecurityConflict = useCallback(() => {
    if (securityConflict?.serverBaseline) {
      setDraftBaseSettings(securityConflict.serverBaseline);
    }
    setSecurityConflict(null);
  }, [securityConflict]);

  return {
    // State
    settings: effectiveSettings,
    isLoading,
    isError,
    error,
    mode,
    canUpdateSecurityPolicy,
    securityConflict: liveSecurityConflict,
    unverifiedGeneralSave,

    // Form state
    hasChanges,
    hasSecurityChanges,
    updateField,
    resetForm,
    reloadFromServer,
    acknowledgeSecurityConflict,
    useServerSecurityField,
    verifyAndReconcileSettings,

    // Actions
    saveSettings,
    isSaving: saveMutation.isPending,
    isVerifying,

    // Translations
    t,
  };
}
