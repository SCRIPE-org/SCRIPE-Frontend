/**
 * Settings Provider — Lean Orchestrator
 *
 * Wires together the merge engine, persistence, DOM applicator, and context.
 * ~150 lines vs the original 1,252-line monolith.
 *
 * Architecture:
 *   types.ts       → Pure type definitions
 *   defaults.ts    → Default values
 *   merge-engine.ts → 4-layer merge logic (pure function)
 *   persistence.ts  → localStorage read/write
 *   dom-applicator.ts → Data attributes + CSS vars
 *   context.ts      → Context type, hook, fallback
 *   THIS FILE       → React provider component (orchestrator only)
 */

"use client";

import type React from "react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { appLogger } from "@core/common/logger";
import { STORAGE_KEYS } from "@core/config/storage-keys";
import { useAppStore } from "@core/store/useAppStore";

import type { Settings } from "./types";
import { defaultSettings } from "./defaults";
import type { OverrideControl } from "./merge-engine";
import { mergeSettings, DEFAULT_OVERRIDE_CONTROL } from "./merge-engine";
import {
  readTenantDefaults,
  readUserOverrides,
  writeUserOverrides,
  reconcileHydratedUserOverridesVersion,
  clearStaleUserOverrides,
} from "./persistence";
import { applySettingsToDOM } from "./dom-applicator";
import type { SettingsContextType } from "./context";
import { SettingsContext, createCompatSetters } from "./context";

/**
 * Settings Provider Component
 *
 * Provides centralized settings management with:
 * - 4-layer merge (defaults → tenant → user)
 * - localStorage persistence with version stamps
 * - DOM attribute application
 * - Override control (user lock system)
 */
export function SettingsProvider({ children }: { children: React.ReactNode }) {
  // Compute initial settings SYNCHRONOUSLY to avoid a hydration flash.
  // mergeSettings reads localStorage (synchronous), so we can do this in the
  // useState initializer and skip the blocking isHydrated=false render entirely.
  // We compute once and extract both settings + overrideControl in one pass.
  const [settings, setSettings] = useState<Settings>(() => {
    if (typeof window === "undefined") return defaultSettings;
    try {
      const tenantRaw = readTenantDefaults();
      const userRaw = reconcileHydratedUserOverridesVersion(tenantRaw, readUserOverrides());
      const result = mergeSettings({ tenantRaw, userRaw });
      if (result.isStale) clearStaleUserOverrides();
      return result.settings;
    } catch {
      return defaultSettings;
    }
  });
  // Start as already hydrated — initial settings are computed synchronously above.
  // This eliminates the 1-frame (or 1-second on first login) pulse animation shimmer.
  const [isHydrated, setIsHydrated] = useState(true);
  const isAuthenticated = useAppStore((s) => s.isAuthenticated);

  // M11: Override control state — initialized synchronously (matches settings init above)
  const [overrideControl, setOverrideControl] = useState<OverrideControl>(() => {
    if (typeof window === "undefined") return DEFAULT_OVERRIDE_CONTROL;
    try {
      const tenantRaw = readTenantDefaults();
      const userRaw = reconcileHydratedUserOverridesVersion(tenantRaw, readUserOverrides());
      const result = mergeSettings({ tenantRaw, userRaw });
      return result.overrideControl;
    } catch {
      return DEFAULT_OVERRIDE_CONTROL;
    }
  });

  // Track explicit user-initiated mutations via monotonic sequence counter.
  // Mount hydration, reload, logout, and external server-sync events NEVER
  // increment this counter, eliminating race conditions where queueMicrotask
  // cleared isMergingRef before React 19 committed effects.
  function isAllowedSettingPath(key: string, allowedPaths: string[] | null | undefined): boolean {
    if (!allowedPaths || allowedPaths.length === 0) return true;
    if (allowedPaths.includes(key)) return true;
    // Mirror merge-engine.ts:290 satellite-field exception so selecting a preset
    // when only colorTheme is whitelisted also permits colorThemeCustomized.
    return key === "colorThemeCustomized" && allowedPaths.includes("colorTheme");
  }

  const [userMutation, setUserMutation] = useState<{
    seq: number;
    entries: Array<{ seq: number; field: string | null; fields: string[] }>;
  }>({ seq: 0, entries: [] });
  const lastPersistedSeqRef = useRef(0);
  const wasAuthenticatedRef = useRef(isAuthenticated);

  // ── Merge function ──────────────────────────────────────

  const mergeAndApplySettings = useCallback(() => {
    try {
      const tenantRaw = readTenantDefaults();
      const userRaw = reconcileHydratedUserOverridesVersion(tenantRaw, readUserOverrides());
      const result = mergeSettings({ tenantRaw, userRaw });

      // If user cache was stale, clear it
      if (result.isStale) {
        clearStaleUserOverrides();
      }

      // Update override control state
      setOverrideControl(result.overrideControl);
      setSettings(result.settings);
    } catch (error) {
      appLogger.error("Failed to load settings:", error);
    } finally {
      setIsHydrated(true);
    }
  }, []);

  // ── Initial merge on mount (read-only hydration; never mutates server) ──

  useEffect(() => {
    queueMicrotask(() => {
      mergeAndApplySettings();
    });
  }, [mergeAndApplySettings]);

  // ── Re-merge on external events (read-only sync; never triggers PUT) ──

  useEffect(() => {
    const handler = () => mergeAndApplySettings();
    window.addEventListener("user-settings-loaded", handler);
    window.addEventListener("tenant-branding-loaded", handler);
    return () => {
      window.removeEventListener("user-settings-loaded", handler);
      window.removeEventListener("tenant-branding-loaded", handler);
    };
  }, [mergeAndApplySettings]);

  // ── Logout reset (Gap #7 — read-only local reset on authenticated->logged-out transition) ──

  useEffect(() => {
    const wasAuth = wasAuthenticatedRef.current;
    wasAuthenticatedRef.current = isAuthenticated;
    if (wasAuth && !isAuthenticated && isHydrated) {
      lastPersistedSeqRef.current = userMutation.seq;
      queueMicrotask(() => {
        setSettings(defaultSettings);
      });
    }
  }, [isAuthenticated, isHydrated, userMutation.seq]);

  // ── Persist & broadcast strictly on genuine user mutations ──────────────

  const autoSave = settings.autoSave;
  useEffect(() => {
    if (userMutation.seq === 0 || userMutation.seq === lastPersistedSeqRef.current) {
      return;
    }
    if (!isHydrated) return;
    const pendingEntries = userMutation.entries.filter((e) => e.seq > lastPersistedSeqRef.current);
    lastPersistedSeqRef.current = userMutation.seq;
    if (!isAuthenticated || !autoSave || pendingEntries.length === 0) return;

    const changedFields = Array.from(new Set(pendingEntries.flatMap((e) => e.fields)));
    const changedField = pendingEntries[pendingEntries.length - 1]?.field ?? null;

    writeUserOverrides(settings);
    // Keep pre-paint ergonomics mirrors aligned with explicit user mutations from
    // /settings so dom-applicator.ts and pre-paint.ts never stay pinned to stale values.
    try {
      if (changedFields.includes("highContrast")) {
        localStorage.setItem(
          STORAGE_KEYS.PREF_HIGH_CONTRAST,
          settings.highContrast ? "true" : "false",
        );
      }
      if (changedFields.includes("reducedMotion")) {
        if (settings.reducedMotion) {
          localStorage.setItem(STORAGE_KEYS.PREF_REDUCED_MOTION, "true");
        } else {
          localStorage.removeItem(STORAGE_KEYS.PREF_REDUCED_MOTION);
        }
      }
      if (changedFields.includes("fontSize")) {
        const rawScale = String(settings.fontSize).trim().toLowerCase();
        const normalizedScale = rawScale === "default" ? "medium" : rawScale;
        if (
          normalizedScale === "xs" ||
          normalizedScale === "small" ||
          normalizedScale === "medium" ||
          normalizedScale === "large" ||
          normalizedScale === "xl"
        ) {
          localStorage.setItem(STORAGE_KEYS.PREF_FONT_SIZE, normalizedScale);
        }
      }
      if (changedFields.includes("spacingSize")) {
        const rawDensity = String(settings.spacingSize).trim().toLowerCase();
        const normalizedDensity =
          rawDensity === "compact" || rawDensity === "default" || rawDensity === "comfortable"
            ? rawDensity
            : rawDensity === "spacious"
              ? "comfortable"
              : null;
        if (normalizedDensity) {
          localStorage.setItem(STORAGE_KEYS.PREF_DENSITY, normalizedDensity);
          if (typeof document !== "undefined") {
            document.documentElement.setAttribute("data-density", normalizedDensity);
          }
          useAppStore.getState().setDensity(normalizedDensity);
        }
      }
    } catch {
      // Ignore storage access errors in restricted contexts.
    }
    // M11: Include which specific field(s) changed — used by useUserSettingsSync for 409 merge
    window.dispatchEvent(
      new CustomEvent("settings-changed", {
        detail: {
          changedField,
          changedFields,
          source: "user",
        },
      }),
    );
  }, [userMutation, settings, isHydrated, isAuthenticated, autoSave]);

  // ── Apply to DOM ────────────────────────────────────────

  useEffect(() => {
    if (!isHydrated) return;
    applySettingsToDOM(settings);
    if (typeof MutationObserver === "undefined") return;
    // Observe html[data-shell] directly so same-tab toggles, cross-tab storage
    // updates, emergency kill-switch fallbacks, and unmount resets all re-apply
    // cosmetic attributes deterministically after data-shell mutates.
    const observer = new MutationObserver(() => {
      applySettingsToDOM(settings);
    });
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-shell"],
    });
    return () => observer.disconnect();
  }, [settings, isHydrated]);

  // ── Generic update function (Gap #9/#14: enforce user override locks) ──

  const updateSetting = useCallback(
    <K extends keyof Settings>(key: K, value: Settings[K]) => {
      const { allowUserOverride, allowedPaths } = overrideControl;
      if (!allowUserOverride) return;
      const fieldKey = String(key);
      if (!isAllowedSettingPath(fieldKey, allowedPaths)) {
        return;
      }
      setSettings((prev) => ({ ...prev, [key]: value }));
      setUserMutation((prev) => {
        const seq = prev.seq + 1;
        return {
          seq,
          entries: [...prev.entries.slice(-63), { seq, field: fieldKey, fields: [fieldKey] }],
        };
      });
    },
    [overrideControl],
  );

  // ── Utilities (Gap #9: respect locks) ───────────────────

  const resetSettings = useCallback(() => {
    const { allowUserOverride, allowedPaths } = overrideControl;
    if (!allowUserOverride) return;
    const resetKeys = Object.keys(defaultSettings).filter((key) =>
      isAllowedSettingPath(key, allowedPaths),
    );
    if (resetKeys.length === 0) return;
    setSettings((prev) => {
      if (allowedPaths && allowedPaths.length > 0) {
        const result = { ...prev };
        for (const path of resetKeys) {
          (result as unknown as Record<string, unknown>)[path] = (
            defaultSettings as unknown as Record<string, unknown>
          )[path];
        }
        return result;
      }
      return { ...defaultSettings };
    });
    setUserMutation((prev) => {
      const seq = prev.seq + 1;
      const field = resetKeys[0] ?? null;
      return {
        seq,
        entries: [...prev.entries.slice(-63), { seq, field, fields: resetKeys }],
      };
    });
  }, [overrideControl]);

  const exportSettings = useCallback(() => {
    return JSON.stringify(settings, null, 2);
  }, [settings]);

  const importSettings = useCallback(
    (settingsString: string): boolean => {
      try {
        const parsed = JSON.parse(settingsString);
        if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return false;
        const { allowUserOverride, allowedPaths } = overrideControl;
        if (!allowUserOverride) return false;
        const permittedDefaultEntries = Object.entries(defaultSettings).filter(([k]) =>
          isAllowedSettingPath(k, allowedPaths),
        );
        const safeEntries = Object.entries(parsed).filter(
          ([k]) => k in defaultSettings && isAllowedSettingPath(k, allowedPaths),
        );
        const filtered = Object.fromEntries(safeEntries);
        const permittedKeys = permittedDefaultEntries.map(([k]) => k);
        setSettings((prev) => ({
          ...prev,
          ...Object.fromEntries(permittedDefaultEntries),
          ...filtered,
        }));
        setUserMutation((prev) => {
          const seq = prev.seq + 1;
          const field = safeEntries[0]?.[0] ?? permittedKeys[0] ?? null;
          return {
            seq,
            entries: [...prev.entries.slice(-63), { seq, field, fields: permittedKeys }],
          };
        });
        return true;
      } catch {
        return false;
      }
    },
    [overrideControl],
  );

  // ── Context value (memoized) ────────────────────────────

  const compatSetters = useMemo(
    () => createCompatSetters((k, v) => updateSetting(k, v)),
    [updateSetting],
  );

  const contextValue = useMemo<SettingsContextType>(
    () => ({
      ...settings,
      updateSetting,
      ...compatSetters,
      resetSettings,
      exportSettings,
      importSettings,
      overrideControl,
    }),
    [
      settings,
      overrideControl,
      resetSettings,
      exportSettings,
      importSettings,
      updateSetting,
      compatSetters,
    ],
  );

  // isHydrated is always true (synchronous init above) — block kept as safety guard
  // only for SSR contexts where window is undefined (server renders defaultSettings).
  if (!isHydrated) {
    return <div className="min-h-screen bg-nx-ground" suppressHydrationWarning />;
  }

  return <SettingsContext.Provider value={contextValue}>{children}</SettingsContext.Provider>;
}
