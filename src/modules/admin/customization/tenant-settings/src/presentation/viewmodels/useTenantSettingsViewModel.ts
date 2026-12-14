"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useState, useCallback } from "react";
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

export interface SecurityPolicyConflictState {
  divergedKeys: string[];
  serverRowVersion: string | null;
  serverValues: Record<string, unknown>;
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

function reconcileDraftAfterRecovery(params: {
  currentDraft: TenantSettings | null;
  preSubmitBaseline: TenantSettings;
  committedBaseline: TenantSettings;
  generalSubmittedSnapshot: Partial<TenantSettings> | null;
  baselineSecuritySnapshot: Record<string, unknown>;
  unsavedSecurityValues: Partial<TenantSettings>;
  generalCommitted: boolean;
}): TenantSettings {
  const {
    currentDraft,
    preSubmitBaseline,
    committedBaseline,
    generalSubmittedSnapshot,
    baselineSecuritySnapshot,
    unsavedSecurityValues,
    generalCommitted,
  } = params;
  const preSubmitRecord = preSubmitBaseline as unknown as Record<string, unknown>;
  const latestRecord = committedBaseline as unknown as Record<string, unknown>;
  const currentRecord = (currentDraft ?? {}) as Record<string, unknown>;
  const reconciled: Record<string, unknown> = { ...latestRecord };

  for (const key of Object.keys(currentRecord)) {
    if (TENANT_SECURITY_POLICY_KEYS.has(key) || key === "rowVersion" || key === "settingsVersion") {
      continue;
    }
    const liveVal = currentRecord[key];
    if (liveVal === undefined) continue;
    const wasInSubmitted =
      generalSubmittedSnapshot !== null &&
      Object.prototype.hasOwnProperty.call(generalSubmittedSnapshot, key);
    const submittedVal = wasInSubmitted
      ? (generalSubmittedSnapshot as Record<string, unknown>)[key]
      : undefined;
    const baselineVal = preSubmitRecord[key];
    const editedDuringSave = wasInSubmitted ? liveVal !== submittedVal : liveVal !== baselineVal;

    if (generalCommitted) {
      if (editedDuringSave) {
        reconciled[key] = liveVal;
      }
    } else if (wasInSubmitted || editedDuringSave) {
      reconciled[key] = liveVal;
    }
  }

  for (const secKey of TENANT_SECURITY_POLICY_KEYS) {
    const liveVal = currentRecord[secKey];
    const wasSubmitted = Object.prototype.hasOwnProperty.call(unsavedSecurityValues, secKey);
    const submittedOrBaselineVal = wasSubmitted
      ? (unsavedSecurityValues as Record<string, unknown>)[secKey]
      : baselineSecuritySnapshot[secKey];
    const editedDuringSave =
      currentDraft !== null && liveVal !== undefined && liveVal !== submittedOrBaselineVal;

    if (editedDuringSave) {
      reconciled[secKey] = liveVal;
    } else if (wasSubmitted) {
      reconciled[secKey] = (unsavedSecurityValues as Record<string, unknown>)[secKey];
    } else {
      reconciled[secKey] = latestRecord[secKey];
    }
  }

  return reconciled as unknown as TenantSettings;
}

/**
 * ViewModel for the My Tenant Settings page
 * Handles fetching and updating tenant settings via repository
 */
export function useTenantSettingsViewModel() {
  const { t } = useI18n();
  const { toast } = useEnhancedToast();
  const queryClient = useQueryClient();
  const [formData, setFormData] = useState<TenantSettings | null>(null);
  const [securityConflict, setSecurityConflict] = useState<SecurityPolicyConflictState | null>(
    null,
  );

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

  // Initialize form when data loads
  const baselineSettings = settings ?? DEFAULT_TENANT_SETTINGS;
  const effectiveSettings = formData ?? baselineSettings;

  // Mode is backend-driven: "my" | "system" | "tenant"
  const mode: "my" | "system" | "tenant" =
    settings?.mode === "system" ? "system" : settings?.mode === "tenant" ? "tenant" : "my";

  // Update field helper — refuses security-policy mutations without permission
  const updateField = <K extends keyof TenantSettings>(field: K, value: TenantSettings[K]) => {
    if (!canUpdateSecurityPolicy && TENANT_SECURITY_POLICY_KEYS.has(String(field))) {
      return;
    }
    setFormData((prev) => ({
      ...(prev ?? baselineSettings),
      [field]: value,
    }));
  };

  // Determine dirty fields partitioned across general customization vs security policy
  const dirtyKeys = formData
    ? (Object.keys(formData) as Array<keyof TenantSettings>).filter(
        (key) =>
          key !== "rowVersion" &&
          key !== "settingsVersion" &&
          formData[key] !== baselineSettings[key],
      )
    : [];
  const securityDirtyKeys = dirtyKeys.filter((key) => TENANT_SECURITY_POLICY_KEYS.has(String(key)));
  const generalDirtyKeys = dirtyKeys.filter((key) => !TENANT_SECURITY_POLICY_KEYS.has(String(key)));

  // Save mutation via repository (routes customization vs security policy separately)
  const saveMutation = useMutation({
    mutationFn: async ({
      generalPayload,
      securityPayload,
      preSubmitBaseline,
      baselineSecuritySnapshot,
      unsavedSecurityValues,
    }: {
      generalPayload: Partial<TenantSettings> | null;
      securityPayload: Partial<TenantSettings> | null;
      preSubmitBaseline: TenantSettings;
      baselineSecuritySnapshot: Record<string, unknown>;
      unsavedSecurityValues: Partial<TenantSettings>;
    }) => {
      const conflictMessage = t("tenantSettings.securityPolicyConflict", {
        defaultValue:
          "Security policies changed in another session while saving branding. General settings were saved; please review security settings before retrying.",
      });

      const applyServerBaselineAndReconcile = (
        committedBaseline: TenantSettings,
        generalCommitted: boolean,
        divergedKeys: string[],
      ) => {
        queryClient.setQueryData(tenantSettingsKeys.my(), committedBaseline);
        queryClient.invalidateQueries({ queryKey: ["tenant-branding"] });
        queryClient.invalidateQueries({ queryKey: tenantSettingsKeys.my() });
        setFormData((currentDraft) =>
          reconcileDraftAfterRecovery({
            currentDraft,
            preSubmitBaseline,
            committedBaseline,
            generalSubmittedSnapshot: generalPayload,
            baselineSecuritySnapshot,
            unsavedSecurityValues,
            generalCommitted,
          }),
        );
        if (divergedKeys.length > 0) {
          setSecurityConflict({
            divergedKeys,
            serverRowVersion: committedBaseline.rowVersion ?? null,
            serverValues: pickSecurityPolicySnapshot(committedBaseline),
          });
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
            const divergedKeys = securityPayload
              ? getDivergedSecurityKeys(baselineSecuritySnapshot, verifyResult.value)
              : [];
            applyServerBaselineAndReconcile(verifyResult.value, committedOnServer, divergedKeys);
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
                ? securityDirtyKeys.map(String)
                : divergedKeys,
            );
          }
          throw secError;
        }
      }
    },
    onSuccess: () => {
      toast({
        title: t("tenantSettings.saveSuccess"),
        variant: "default",
      });
      setSecurityConflict(null);
      queryClient.invalidateQueries({ queryKey: tenantSettingsKeys.my() });
      queryClient.invalidateQueries({ queryKey: ["tenant-branding"] });
      setFormData(null); // Reset to server state
    },
    onError: (error: Error) => {
      toast({
        title: t("tenantSettings.saveError"),
        description: error.message,
        variant: "destructive",
      });
    },
  });

  // Check if there are unsaved changes
  const dirtyKeyCount = dirtyKeys.length;
  const hasChanges = dirtyKeyCount > 0;
  const hasSecurityChanges = securityDirtyKeys.length > 0;

  // Save handler — strictly isolates branding/customization saves from security policies
  // and preserves unresolved policy conflicts until the administrator explicitly reconciles.
  const saveSettings = useCallback(() => {
    if (!formData || dirtyKeyCount === 0) return;

    if (securityConflict && securityDirtyKeys.length > 0 && canUpdateSecurityPolicy) {
      toast({
        title: t("tenantSettings.saveError"),
        description: t("tenantSettings.securityPolicyConflict", {
          defaultValue:
            "Security policies changed in another session while saving branding. General settings were saved; please review security settings before retrying.",
        }),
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
        rowVersion: formData.rowVersion ?? settings?.rowVersion,
      };
      for (const key of allowedGeneralKeys) {
        (nextGeneral as Record<string, unknown>)[String(key)] = formData[key];
      }
      generalPayload = nextGeneral;
    }

    let securityPayload: Partial<TenantSettings> | null = null;
    const unsavedSecurityValues: Partial<TenantSettings> = {};
    if (securityDirtyKeys.length > 0 && canUpdateSecurityPolicy) {
      const nextSecurity: Partial<TenantSettings> = {
        rowVersion: formData.rowVersion ?? settings?.rowVersion,
      };
      for (const key of securityDirtyKeys) {
        const value = formData[key];
        (nextSecurity as Record<string, unknown>)[String(key)] = value;
        (unsavedSecurityValues as Record<string, unknown>)[String(key)] = value;
      }
      securityPayload = nextSecurity;
    }

    if (!generalPayload && !securityPayload) return;
    saveMutation.mutate({
      generalPayload,
      securityPayload,
      preSubmitBaseline: baselineSettings,
      baselineSecuritySnapshot: pickSecurityPolicySnapshot(baselineSettings),
      unsavedSecurityValues,
    });
  }, [
    formData,
    dirtyKeyCount,
    securityConflict,
    generalDirtyKeys,
    securityDirtyKeys,
    canUpdateSecurityPolicy,
    mode,
    settings,
    baselineSettings,
    saveMutation,
    toast,
    t,
  ]);

  // Reset form (discards local edits and clears any pending policy conflict)
  const resetForm = useCallback(() => {
    setFormData(null);
    setSecurityConflict(null);
  }, []);

  // Explicitly mark the concurrent policy conflict as reviewed against current server state
  const acknowledgeSecurityConflict = useCallback(() => {
    setSecurityConflict(null);
  }, []);

  return {
    // State
    settings: effectiveSettings,
    isLoading,
    isError,
    error,
    mode,
    canUpdateSecurityPolicy,
    securityConflict,

    // Form state
    hasChanges,
    hasSecurityChanges,
    updateField,
    resetForm,
    acknowledgeSecurityConflict,

    // Actions
    saveSettings,
    isSaving: saveMutation.isPending,

    // Translations
    t,
  };
}
