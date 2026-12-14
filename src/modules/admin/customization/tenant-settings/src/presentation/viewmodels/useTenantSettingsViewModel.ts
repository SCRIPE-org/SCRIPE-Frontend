"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useState, useCallback } from "react";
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
  my: () => [...tenantSettingsKeys.all, "my"] as const,
};

/**
 * ViewModel for the My Tenant Settings page
 * Handles fetching and updating tenant settings via repository
 */
export function useTenantSettingsViewModel() {
  const { t } = useI18n();
  const { toast } = useEnhancedToast();
  const queryClient = useQueryClient();
  const [formData, setFormData] = useState<TenantSettings | null>(null);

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
    }: {
      generalPayload: Partial<TenantSettings> | null;
      securityPayload: Partial<TenantSettings> | null;
    }) => {
      if (generalPayload) {
        const result = await tenantSettingsRepository.updateMySettings(generalPayload);
        if (result.kind === "err") {
          throw result.error;
        }
      }

      if (securityPayload) {
        let nextRowVersion = securityPayload.rowVersion;
        if (generalPayload) {
          const refreshed = await tenantSettingsRepository.getMySettings();
          if (refreshed.kind === "ok") {
            nextRowVersion = refreshed.value.rowVersion ?? nextRowVersion;
          }
        }
        const secResult = await tenantSettingsRepository.updateSecurityPolicy({
          ...securityPayload,
          rowVersion: nextRowVersion,
        });
        if (secResult.kind === "err") {
          throw secResult.error;
        }
      }
    },
    onSuccess: () => {
      toast({
        title: t("tenantSettings.saveSuccess"),
        variant: "default",
      });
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

  // Save handler — strictly isolates branding/customization saves from security policies
  // and protects platform-managed quota/audit fields in self-service ("my") mode.
  const saveSettings = useCallback(() => {
    if (!formData || dirtyKeyCount === 0) return;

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
    if (securityDirtyKeys.length > 0 && canUpdateSecurityPolicy) {
      const nextSecurity: Partial<TenantSettings> = {
        rowVersion: formData.rowVersion ?? settings?.rowVersion,
      };
      for (const key of securityDirtyKeys) {
        (nextSecurity as Record<string, unknown>)[String(key)] = formData[key];
      }
      securityPayload = nextSecurity;
    }

    if (!generalPayload && !securityPayload) return;
    saveMutation.mutate({ generalPayload, securityPayload });
  }, [
    formData,
    dirtyKeyCount,
    generalDirtyKeys,
    securityDirtyKeys,
    canUpdateSecurityPolicy,
    mode,
    settings,
    saveMutation,
  ]);

  // Reset form
  const resetForm = () => {
    setFormData(null);
  };

  return {
    // State
    settings: effectiveSettings,
    isLoading,
    isError,
    error,
    mode,
    canUpdateSecurityPolicy,

    // Form state
    hasChanges,
    updateField,
    resetForm,

    // Actions
    saveSettings,
    isSaving: saveMutation.isPending,

    // Translations
    t,
  };
}
