"use client";

/** Workstation Preferences & Ergonomics ViewModel (theme, contrast, font scale, density, locale, timezone, motion, startup, reset). */
import { useCallback, useEffect, useRef, useState } from "react";
import {
  ACCOUNT_PREFERENCES_SYNCED_EVENT,
  type AccountPreferencesSyncedEventDetail,
} from "@core/common/personal-preferences-sync";
import { useTheme } from "@core/providers/theme-provider";
import { useQueryClient } from "@tanstack/react-query";
import { STORAGE_KEYS } from "@core/config/storage-keys";
import { useI18n } from "@core/providers/i18n-provider";
import { useAppStore } from "@core/store/useAppStore";
import { toast } from "@core/ui/sileo-toast";
import type { SovereignPreferencesSlice } from "../../domain/entities/SovereignAccountWorkstationEntities";
import {
  sovereignAccountKeys,
  useAccountPreferencesSliceViewModel,
} from "./useSovereignAccountSlicesViewModel";
import {
  usePreferencesMutationQueue,
  type PreferencesSyncStatus,
} from "./usePreferencesMutationQueue";
import {
  invalidateOnConcurrencyConflict,
  isConcurrencyConflictError,
  resolveProfileSaveErrorMessage,
} from "../utils/concurrency";
import {
  applyDensityDom,
  applyFontSizeScaleDom,
  applyHighContrastDom,
  applyReducedMotionDom,
  applyTimezoneDom,
  buildDefaultPreferencesResetPatch,
  detectDefaultTimezone,
  hydrateErgonomicsFromPreferences,
  normalizeUiDensity,
  readStoredDensity,
  readStoredFontSizeScale,
  readStoredHighContrast,
  type FontSizeScale,
  type UiDensity,
} from "../utils/preferences-ergonomics.utils";

/** ViewModel hook coordinating theme, contrast, font scale, density, locale, timezone, motion, and reset. */
export function useWorkstationPreferencesViewModel() {
  const { theme, setTheme: setClientTheme, resolvedTheme } = useTheme();
  const { language, setLanguage: setI18nLanguage, direction, t } = useI18n();
  const queryClient = useQueryClient();
  const setAppStoreDensity = useAppStore((s) => s.setDensity);
  const {
    preferences,
    isLoadingPreferences,
    isPreferencesError,
    preferencesError,
    refetchPreferences,
    updatePreferences,
    patchRecordDisplayPreferences,
    isUpdatingPreferences,
    isPatchingRecordDisplay,
  } = useAccountPreferencesSliceViewModel();

  const [persistError, setPersistError] = useState<string | null>(null);
  const hasHydratedFromDbRef = useRef(false);
  const pendingAccountFieldsRef = useRef<Map<string, number>>(new Map());

  const [density, setDensityState] = useState<UiDensity>(
    () =>
      readStoredDensity() ?? normalizeUiDensity(useAppStore.getState().density) ?? "comfortable",
  );
  const [timezone, setTimezoneState] = useState<string>(detectDefaultTimezone);
  const [highContrast, setHighContrastState] = useState<boolean>(readStoredHighContrast);
  const [fontSizeScale, setFontSizeScaleState] = useState<FontSizeScale>(readStoredFontSizeScale);
  const [reducedMotion, setReducedMotionState] = useState<boolean>(() =>
    typeof window !== "undefined"
      ? document.documentElement.getAttribute("data-reduced-motion") === "true"
      : false,
  );

  const tRef = useRef(t);
  useEffect(() => {
    tRef.current = t;
  }, [t]);

  const {
    enqueue,
    syncStatus,
    pendingCount,
    clearError: clearQueueError,
    syncExternalRowVersion,
  } = usePreferencesMutationQueue({
    initialRowVersion: preferences?.rowVersion,
    mutate: (patch) => updatePreferences(patch),
    onConflict: (error) => {
      invalidateOnConcurrencyConflict(queryClient, sovereignAccountKeys.preferences(), error);
      const message = resolveProfileSaveErrorMessage(error, tRef.current);
      setPersistError(message);
      toast.warning(message);
    },
    onError: (error) => {
      if (isConcurrencyConflictError(error)) return;
      const message = resolveProfileSaveErrorMessage(error, tRef.current);
      setPersistError(message);
      toast.error(message);
    },
  });

  useEffect(() => {
    if (!preferences || hasHydratedFromDbRef.current) return;
    hasHydratedFromDbRef.current = true;
    hydrateErgonomicsFromPreferences(preferences, {
      setDensityState,
      setAppStoreDensity,
      setTimezoneState,
      setHighContrastState,
      setFontSizeScaleState,
      setReducedMotionState,
    });
  }, [preferences, setAppStoreDensity]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const handlePreferencesSynced = (event: Event) => {
      const detail = (event as CustomEvent<AccountPreferencesSyncedEventDetail>).detail;
      if (!detail || detail.source !== "sync-hook" || !detail.preferences) return;
      const incoming = detail.preferences;
      syncExternalRowVersion(incoming.rowVersion ?? undefined);
      const partial: Partial<SovereignPreferencesSlice> = {};
      if (
        !pendingAccountFieldsRef.current.has("highContrastEnabled") &&
        typeof incoming.highContrastEnabled === "boolean"
      ) {
        partial.highContrastEnabled = incoming.highContrastEnabled;
      }
      if (
        !pendingAccountFieldsRef.current.has("reducedMotionEnabled") &&
        typeof incoming.reducedMotionEnabled === "boolean"
      ) {
        partial.reducedMotionEnabled = incoming.reducedMotionEnabled;
      }
      if (
        !pendingAccountFieldsRef.current.has("fontSizeScale") &&
        typeof incoming.fontSizeScale === "string"
      ) {
        partial.fontSizeScale = incoming.fontSizeScale;
      }
      const nextDensity = incoming.interfaceDensity ?? incoming.density;
      if (!pendingAccountFieldsRef.current.has("density") && typeof nextDensity === "string") {
        partial.density = nextDensity as SovereignPreferencesSlice["density"];
      }
      if (
        !pendingAccountFieldsRef.current.has("operatingTimezone") &&
        typeof incoming.operatingTimezone === "string"
      ) {
        partial.operatingTimezone = incoming.operatingTimezone;
      }
      if (Object.keys(partial).length > 0) {
        hydrateErgonomicsFromPreferences(partial as SovereignPreferencesSlice, {
          setDensityState,
          setAppStoreDensity,
          setTimezoneState,
          setHighContrastState,
          setFontSizeScaleState,
          setReducedMotionState,
        });
      }
    };
    window.addEventListener(ACCOUNT_PREFERENCES_SYNCED_EVENT, handlePreferencesSynced);
    return () =>
      window.removeEventListener(ACCOUNT_PREFERENCES_SYNCED_EVENT, handlePreferencesSynced);
  }, [syncExternalRowVersion, setAppStoreDensity]);

  const isImpersonationSession = useCallback(() => {
    if (typeof window === "undefined") return false;
    try {
      return window.sessionStorage.getItem(STORAGE_KEYS.IMPERSONATING) === "true";
    } catch {
      return false;
    }
  }, []);

  const persistSettingsToBackend = useCallback(
    (patch: Partial<SovereignPreferencesSlice>) => {
      if (isImpersonationSession()) return Promise.resolve(null);
      setPersistError(null);
      clearQueueError();

      const trackedKeys = (
        [
          "density",
          "highContrastEnabled",
          "fontSizeScale",
          "reducedMotionEnabled",
          "operatingTimezone",
        ] as const
      ).filter((key) => key in patch && patch[key] !== undefined);

      for (const key of trackedKeys) {
        pendingAccountFieldsRef.current.set(
          key,
          (pendingAccountFieldsRef.current.get(key) ?? 0) + 1,
        );
      }

      return enqueue(patch).finally(() => {
        for (const key of trackedKeys) {
          const nextCount = (pendingAccountFieldsRef.current.get(key) ?? 1) - 1;
          if (nextCount <= 0) {
            pendingAccountFieldsRef.current.delete(key);
          } else {
            pendingAccountFieldsRef.current.set(key, nextCount);
          }
        }
      });
    },
    [isImpersonationSession, enqueue, clearQueueError],
  );

  const setTheme = useCallback(
    (newTheme: string) => {
      if (isImpersonationSession()) return;
      setClientTheme(newTheme);
      const mode =
        newTheme === "light" || newTheme === "dark" || newTheme === "system" ? newTheme : "system";
      void persistSettingsToBackend({ themeMode: mode });
    },
    [isImpersonationSession, setClientTheme, persistSettingsToBackend],
  );

  const setDensity = useCallback(
    (newDensity: UiDensity) => {
      if (isImpersonationSession()) return;
      setDensityState(newDensity);
      setAppStoreDensity(newDensity);
      applyDensityDom(newDensity);
      void persistSettingsToBackend({ density: newDensity });
    },
    [isImpersonationSession, setAppStoreDensity, persistSettingsToBackend],
  );

  const setHighContrast = useCallback(
    (checked: boolean) => {
      if (isImpersonationSession()) return;
      setHighContrastState(checked);
      applyHighContrastDom(checked);
      void persistSettingsToBackend({ highContrastEnabled: checked });
    },
    [isImpersonationSession, persistSettingsToBackend],
  );

  const setFontSizeScale = useCallback(
    (scale: FontSizeScale) => {
      if (isImpersonationSession()) return;
      setFontSizeScaleState(scale);
      applyFontSizeScaleDom(scale);
      void persistSettingsToBackend({ fontSizeScale: scale });
    },
    [isImpersonationSession, persistSettingsToBackend],
  );

  const setLanguage = useCallback(
    (newLang: "en" | "ar") => {
      if (isImpersonationSession()) return;
      setI18nLanguage(newLang);
      void persistSettingsToBackend({ languageCode: newLang });
    },
    [isImpersonationSession, setI18nLanguage, persistSettingsToBackend],
  );

  const setTimezone = useCallback(
    (newTz: string) => {
      if (isImpersonationSession()) return;
      setTimezoneState(newTz);
      applyTimezoneDom(newTz);
      void persistSettingsToBackend({ operatingTimezone: newTz });
    },
    [isImpersonationSession, persistSettingsToBackend],
  );

  const setReducedMotion = useCallback(
    (checked: boolean) => {
      if (isImpersonationSession()) return;
      setReducedMotionState(checked);
      applyReducedMotionDom(checked);
      void persistSettingsToBackend({ reducedMotionEnabled: checked });
    },
    [isImpersonationSession, persistSettingsToBackend],
  );

  const isStartupMutationBlocked = useCallback(
    () => isImpersonationSession() || Boolean(preferences?.isStartupTargetEnforcedByRole),
    [isImpersonationSession, preferences],
  );

  const setStartupTarget = useCallback(
    (rawTarget: string) => {
      if (isStartupMutationBlocked()) return;
      const normalized = rawTarget.trim().toLowerCase();
      if (!normalized || normalized === "default") {
        void persistSettingsToBackend({ clearStartupTarget: true, startupTarget: null });
        return;
      }
      void persistSettingsToBackend({ startupTarget: normalized, clearStartupTarget: false });
    },
    [isStartupMutationBlocked, persistSettingsToBackend],
  );

  const clearStartupTarget = useCallback(() => {
    if (isStartupMutationBlocked()) return;
    void persistSettingsToBackend({ clearStartupTarget: true, startupTarget: null });
  }, [isStartupMutationBlocked, persistSettingsToBackend]);

  /** Resets display/motion/density/startup preferences via PUT while preserving locale & timezone. */
  const resetPreferencesToDefaults = useCallback(async () => {
    if (isImpersonationSession()) return false;
    const isStartupLocked = Boolean(preferences?.isStartupTargetEnforcedByRole);
    const updated = await persistSettingsToBackend(
      buildDefaultPreferencesResetPatch(isStartupLocked),
    );
    if (!updated) return false;
    setClientTheme(updated.themeMode || "system");
    hydrateErgonomicsFromPreferences(updated, {
      setDensityState,
      setAppStoreDensity,
      setTimezoneState,
      setHighContrastState,
      setFontSizeScaleState,
      setReducedMotionState,
    });
    toast.success(tRef.current("profile.preferences.resetDefaultsSuccess"));
    return true;
  }, [
    isImpersonationSession,
    preferences,
    persistSettingsToBackend,
    setClientTheme,
    setAppStoreDensity,
  ]);

  const startupTarget = preferences?.activeStartupTarget || "default";

  return {
    theme: theme || "system",
    setTheme,
    resolvedTheme: resolvedTheme || "dark",
    density,
    setDensity,
    highContrast,
    setHighContrast,
    fontSizeScale,
    setFontSizeScale,
    language,
    setLanguage,
    isRtl: direction === "rtl",
    timezone,
    setTimezone,
    reducedMotion,
    setReducedMotion,
    startupTarget,
    setStartupTarget,
    clearStartupTarget,
    resetPreferencesToDefaults,
    activeContextKey: preferences?.activeContextKey ?? "",
    isStartupTargetEnforcedByRole: Boolean(preferences?.isStartupTargetEnforcedByRole),
    enforcingRoleName: preferences?.enforcingRoleName ?? null,
    startupTargetFallbackActive: Boolean(preferences?.startupTargetFallbackActive),
    startupTargetFallbackReason: preferences?.startupTargetFallbackReason ?? null,
    syncStatus: (isUpdatingPreferences && pendingCount === 0
      ? "saving"
      : syncStatus) as PreferencesSyncStatus,
    pendingCount,
    persistError,
    isLoadingPreferences,
    isPreferencesError,
    preferencesError,
    refetchPreferences,
    preferences,
    patchRecordDisplayPreferences,
    isPatchingRecordDisplay,
  };
}
