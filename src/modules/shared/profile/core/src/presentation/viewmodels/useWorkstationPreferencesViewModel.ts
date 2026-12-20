"use client";

/** Workstation Preferences & Ergonomics ViewModel (theme, contrast, font scale, density, locale, timezone, motion, startup, reset). */
import { useCallback, useEffect, useRef, useState } from "react";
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
  applyDefaultErgonomicsDom,
  applyDensityDom,
  applyFontSizeScaleDom,
  applyHighContrastDom,
  applyReducedMotionDom,
  applyTimezoneDom,
  buildDefaultPreferencesResetPatch,
  detectDefaultTimezone,
  hydrateErgonomicsFromPreferences,
  normalizeUiDensity,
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

  const [density, setDensityState] = useState<UiDensity>(() => {
    if (typeof window !== "undefined") {
      const normalized = normalizeUiDensity(localStorage.getItem(STORAGE_KEYS.PREF_DENSITY));
      if (normalized) return normalized;
    }
    return normalizeUiDensity(useAppStore.getState().density) ?? "comfortable";
  });
  const [timezone, setTimezoneState] = useState<string>(detectDefaultTimezone);
  const [highContrast, setHighContrastState] = useState<boolean>(() =>
    typeof window !== "undefined"
      ? document.documentElement.getAttribute("data-high-contrast") === "true"
      : false,
  );
  const [fontSizeScale, setFontSizeScaleState] = useState<FontSizeScale>("medium");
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

  const persistSettingsToBackend = useCallback(
    (patch: Partial<SovereignPreferencesSlice>) => {
      setPersistError(null);
      clearQueueError();
      return enqueue(patch);
    },
    [enqueue, clearQueueError],
  );

  const isImpersonationSession = useCallback(
    () =>
      typeof window !== "undefined" &&
      sessionStorage.getItem(STORAGE_KEYS.IMPERSONATING) === "true",
    [],
  );

  const setTheme = useCallback(
    (newTheme: string) => {
      setClientTheme(newTheme);
      const mode =
        newTheme === "light" || newTheme === "dark" || newTheme === "system" ? newTheme : "system";
      void persistSettingsToBackend({ themeMode: mode });
    },
    [setClientTheme, persistSettingsToBackend],
  );

  const setDensity = useCallback(
    (newDensity: UiDensity) => {
      setDensityState(newDensity);
      setAppStoreDensity(newDensity);
      applyDensityDom(newDensity);
      void persistSettingsToBackend({ density: newDensity });
    },
    [setAppStoreDensity, persistSettingsToBackend],
  );

  const setHighContrast = useCallback(
    (checked: boolean) => {
      setHighContrastState(checked);
      applyHighContrastDom(checked);
      void persistSettingsToBackend({ highContrastEnabled: checked });
    },
    [persistSettingsToBackend],
  );

  const setFontSizeScale = useCallback(
    (scale: FontSizeScale) => {
      setFontSizeScaleState(scale);
      applyFontSizeScaleDom(scale);
      void persistSettingsToBackend({ fontSizeScale: scale });
    },
    [persistSettingsToBackend],
  );

  const setLanguage = useCallback(
    (newLang: "en" | "ar") => {
      setI18nLanguage(newLang);
      void persistSettingsToBackend({ languageCode: newLang });
    },
    [setI18nLanguage, persistSettingsToBackend],
  );

  const setTimezone = useCallback(
    (newTz: string) => {
      setTimezoneState(newTz);
      applyTimezoneDom(newTz);
      void persistSettingsToBackend({ operatingTimezone: newTz });
    },
    [persistSettingsToBackend],
  );

  const setReducedMotion = useCallback(
    (checked: boolean) => {
      setReducedMotionState(checked);
      applyReducedMotionDom(checked);
      void persistSettingsToBackend({ reducedMotionEnabled: checked });
    },
    [persistSettingsToBackend],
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
    applyDefaultErgonomicsDom({
      setClientTheme,
      setDensityState,
      setAppStoreDensity,
      setReducedMotionState,
      setHighContrastState,
      setFontSizeScaleState,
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
