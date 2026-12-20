/* eslint-disable unused-imports/no-unused-vars */
"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useState, useRef, useEffect } from "react";
import { useAdminContext } from "@core/hooks/useAdminContext";
import { useEnhancedToast } from "@core/hooks/use-enhanced-toast";
import { usePermission } from "@core/hooks/use-permission";
import { SYSTEM_PERMISSIONS } from "@core/common/types/permissions";
import { useI18n } from "@core/providers/i18n-provider";
import { useTheme } from "@core/providers/theme-provider";
import { useCurrentTenantId } from "@core/providers/tenant-context-provider";
import { useAppStore } from "@core/store/useAppStore";
import { STORAGE_KEYS } from "@core/config/storage-keys";
import {
  mergeDashboardThemePrefsJson,
  readSafeStorageItem,
  writeDashboardThemeStorageMirror,
  writeSafeStorageItem,
} from "@core/common/dashboard-theme-prefs";
import { customizationContainer } from "@modules/customization/di";
import { tenantSettingsKeys } from "./useTenantSettingsViewModel";
import type { AuditLogPagedResultJson as AuditLogPagedResult } from "@core/domain/entities";
import type { SystemSettingsJson as SystemSettingsResponse } from "@core/domain/entities";

// Query keys
/**
 * Exported constant defining parameters and fields for customization keys configurations.
 */
export const customizationKeys = {
  all: ["customization"] as const,
  auditLog: (page: number, tenantId?: string | null) =>
    [...customizationKeys.all, "audit-log", tenantId ?? null, page] as const,
  systemSettings: (tenantId?: string | null) =>
    [...customizationKeys.all, "system-settings", tenantId ?? null] as const,
};

// Structured preferences (user-friendly form)
interface PrefsForm {
  theme: string;
  sidebarCollapsed: boolean;
  language: string;
}

const DEFAULT_PREFS: PrefsForm = {
  theme: "system",
  sidebarCollapsed: false,
  language: "en",
};

/**
 * PREFS ARCHITECTURE (final — correct)
 *
 * Source of truth: TenantSettings.DashboardThemeJson (tenant-level)
 * Returned by: GET /tenants/my/branding (post-auth), GET /tenants/resolve (pre-auth)
 * Read globally: TenantBrandingProvider → writes scr_pref_* localStorage keys
 * Applied by: theme-provider (preseed), i18n-provider (fallback), useAppStore (rehydrate)
 *
 * This viewmodel:
 *   - Reads current DashboardThemeJson from TenantBranding context (already fetched globally)
 *   - Shows form to edit prefs
 *   - Saves to DashboardThemeJson on TenantSettings via PUT /tenants/my/settings
 *   - On save: also applies immediately + writes scr_pref_* keys
 */
export function useCustomizationViewModel() {
  const { t, setLanguage } = useI18n();
  const { success: toastSuccess, error: toastError } = useEnhancedToast();
  const queryClient = useQueryClient();
  const tenantId = useCurrentTenantId();
  const { isImpersonating } = useAdminContext();
  const canViewSystemSettings = usePermission(SYSTEM_PERMISSIONS.SYSTEM_SETTINGS_VIEW);
  const canUpdateSettingsPermission = usePermission(SYSTEM_PERMISSIONS.TENANT_SETTINGS_UPDATE);
  const canUpdateSettings = canUpdateSettingsPermission && !isImpersonating;
  const { setTheme } = useTheme();
  const setSidebarOpen = useAppStore((s) => s.setSidebarOpen);
  const customizationService = customizationContainer.customizationService;

  const [auditPage, setAuditPage] = useState(1);
  const [prefsForm, setPrefsForm] = useState<PrefsForm>(DEFAULT_PREFS);
  const [isSaveSuccess, setIsSaveSuccess] = useState(false);
  const successTimerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  // ─── Audit Log Query ──────────────────────────────
  const auditLogQuery = useQuery<AuditLogPagedResult>({
    queryKey: customizationKeys.auditLog(auditPage, tenantId),
    queryFn: () => customizationService.getAuditLog(auditPage, 10),
    staleTime: 30 * 1000,
  });

  // ─── System Settings Query ──────────────────────────
  const systemSettingsQuery = useQuery<SystemSettingsResponse>({
    queryKey: customizationKeys.systemSettings(tenantId),
    queryFn: () => customizationService.getSystemSettings(),
    enabled: canViewSystemSettings,
    staleTime: 5 * 60 * 1000,
    retry: false,
  });

  // ─── Read current DashboardThemeJson preferences safely post-mount ──
  useEffect(() => {
    let cancelled = false;
    const theme = readSafeStorageItem(STORAGE_KEYS.PREF_THEME);
    const lang = readSafeStorageItem(STORAGE_KEYS.PREF_LANG);
    const sidebar = readSafeStorageItem(STORAGE_KEYS.PREF_SIDEBAR_COLLAPSED);

    if (theme || lang || sidebar) {
      queueMicrotask(() => {
        if (cancelled) return;
        setPrefsForm({
          theme: theme || DEFAULT_PREFS.theme,
          language: lang || DEFAULT_PREFS.language,
          sidebarCollapsed: sidebar === "true",
        });
      });
    }
    return () => {
      cancelled = true;
    };
  }, []);

  // Update single preference field
  const updatePrefsField = <K extends keyof PrefsForm>(field: K, value: PrefsForm[K]) => {
    setPrefsForm((prev) => ({ ...prev, [field]: value }));
  };

  // Check if preferences have changed from current tenant settings (SSR-safe)
  const savedPrefs: PrefsForm = {
    theme: readSafeStorageItem(STORAGE_KEYS.PREF_THEME) || DEFAULT_PREFS.theme,
    language: readSafeStorageItem(STORAGE_KEYS.PREF_LANG) || DEFAULT_PREFS.language,
    sidebarCollapsed: readSafeStorageItem(STORAGE_KEYS.PREF_SIDEBAR_COLLAPSED) === "true",
  };
  const isPrefsChanged =
    prefsForm.theme !== savedPrefs.theme ||
    prefsForm.sidebarCollapsed !== savedPrefs.sidebarCollapsed ||
    prefsForm.language !== savedPrefs.language;

  // ─── Publish Mutation ──────────────────────────────
  const publishMutation = useMutation({
    mutationFn: (expectedVersion: number) =>
      customizationService.publishBranding({ expectedVersion }),
    onSuccess: () => {
      toastSuccess({
        title: t("tenantSettings.customization.publishSuccess"),
      });
      queryClient.removeQueries({ queryKey: ["tenantSettings"], type: "inactive" });
      queryClient.invalidateQueries({ queryKey: ["tenantSettings"] });
      queryClient.invalidateQueries({ queryKey: customizationKeys.all });
      if (typeof window !== "undefined") {
        window.dispatchEvent(new Event("tenant-branding-refresh"));
      }
    },
    onError: (error: Error) => {
      toastError({
        title: t("tenantSettings.customization.publishFailed"),
        description: error.message,
      });
    },
  });

  // ─── Discard Draft Mutation ────────────────────────
  const discardMutation = useMutation({
    mutationFn: () => customizationService.discardDraft(),
    onSuccess: () => {
      toastSuccess({
        title: t("tenantSettings.customization.discardSuccess"),
      });
      queryClient.removeQueries({ queryKey: ["tenantSettings"], type: "inactive" });
      queryClient.invalidateQueries({ queryKey: ["tenantSettings"] });
      queryClient.invalidateQueries({ queryKey: customizationKeys.all });
      if (typeof window !== "undefined") {
        window.dispatchEvent(new Event("tenant-branding-refresh"));
      }
    },
    onError: (error: Error) => {
      toastError({
        title: t("tenantSettings.customization.discardFailed"),
        description: error.message,
      });
    },
  });

  // ─── Rollback Mutation ─────────────────────────────
  const rollbackMutation = useMutation({
    mutationFn: (targetVersion: number) => customizationService.rollback(targetVersion),
    onSuccess: () => {
      toastSuccess({
        title: t("tenantSettings.customization.rollbackSuccess"),
      });
      queryClient.removeQueries({ queryKey: ["tenantSettings"], type: "inactive" });
      queryClient.invalidateQueries({ queryKey: ["tenantSettings"] });
      queryClient.invalidateQueries({ queryKey: customizationKeys.all });
      if (typeof window !== "undefined") {
        window.dispatchEvent(new Event("tenant-branding-refresh"));
      }
    },
    onError: (error: Error) => {
      toastError({
        title: t("tenantSettings.customization.rollbackFailed"),
        description: error.message,
      });
    },
  });

  // ─── Save Tenant Display Prefs (Partial-Update Merge into Live Server DashboardThemeJson) ──
  const saveDisplayPrefsMutation = useMutation({
    mutationFn: async (prefs: PrefsForm) => {
      const liveResult = await customizationContainer.tenantSettingsRepository.getMySettings();
      if (liveResult.kind === "err") {
        throw liveResult.error;
      }
      const liveSettings = liveResult.value;
      queryClient.setQueryData(tenantSettingsKeys.my(), liveSettings);

      const { json } = mergeDashboardThemePrefsJson(liveSettings.dashboardThemeJson, {
        theme: prefs.theme,
        language: prefs.language,
        sidebarCollapsed: prefs.sidebarCollapsed,
      });
      await customizationService.saveTenantDisplayPrefs(json, liveSettings.rowVersion);
      return json;
    },
    onSuccess: (mergedJson, savedPrefs) => {
      toastSuccess({ title: t("tenantSettings.customization.prefsSaved") });

      // 1. Write scr_pref_* keys (tenant fallback defaults) without wiping DashboardThemeJson
      writeSafeStorageItem(STORAGE_KEYS.PREF_THEME, savedPrefs.theme);
      writeSafeStorageItem(STORAGE_KEYS.PREF_LANG, savedPrefs.language);
      writeSafeStorageItem(
        STORAGE_KEYS.PREF_SIDEBAR_COLLAPSED,
        String(savedPrefs.sidebarCollapsed),
      );
      writeDashboardThemeStorageMirror(STORAGE_KEYS.PREF_DASHBOARD_SETTINGS, mergedJson);
      queryClient.setQueryData<Record<string, unknown> | undefined>(
        tenantSettingsKeys.my(),
        (prev) => (prev ? { ...prev, dashboardThemeJson: mergedJson } : prev),
      );

      // 2. Apply immediately to UI
      setTheme(savedPrefs.theme);
      setSidebarOpen(!savedPrefs.sidebarCollapsed);
      setLanguage(savedPrefs.language as "en" | "ar");

      // 3. Invalidate branding/settings caches and refresh TenantBrandingProvider
      queryClient.invalidateQueries({ queryKey: tenantSettingsKeys.all });
      queryClient.invalidateQueries({ queryKey: ["tenant-branding"] });
      if (typeof window !== "undefined") {
        window.dispatchEvent(new Event("tenant-branding-refresh"));
      }

      // 4. Show success animation
      setIsSaveSuccess(true);
      if (successTimerRef.current) clearTimeout(successTimerRef.current);
      successTimerRef.current = setTimeout(() => setIsSaveSuccess(false), 2500);
    },
    onError: (error: Error) => {
      toastError({
        title: t("tenantSettings.customization.prefsFailed"),
        description: error.message,
      });
    },
  });

  return {
    t,
    // Audit Log
    auditLog: auditLogQuery.data,
    isAuditLogLoading: auditLogQuery.isLoading,
    auditPage,
    setAuditPage,
    // System Settings
    canViewSystemSettings,
    systemSettings: systemSettingsQuery.data,
    isSystemSettingsLoading:
      canViewSystemSettings && systemSettingsQuery.isPending && systemSettingsQuery.isFetching,
    systemSettingsError: systemSettingsQuery.error,
    // Authorization
    canUpdateSettings,
    // Tenant Display Preferences (DashboardThemeJson form)
    prefsForm,
    updatePrefsField,
    isPrefsChanged,
    // Actions (fail-closed when lacking `tenant_settings.update` or while impersonating)
    publishBranding: (expectedVersion: number) =>
      canUpdateSettings && publishMutation.mutate(expectedVersion),
    isPublishing: publishMutation.isPending,
    discardDraft: () => canUpdateSettings && discardMutation.mutate(),
    isDiscarding: discardMutation.isPending,
    rollback: (targetVersion: number) =>
      canUpdateSettings && rollbackMutation.mutate(targetVersion),
    isRollingBack: rollbackMutation.isPending,
    saveAdminPrefs: () => canUpdateSettings && saveDisplayPrefsMutation.mutate(prefsForm),
    isSavingAdminPrefs: saveDisplayPrefsMutation.isPending,
    isSaveSuccess,
  };
}
