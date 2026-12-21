/**
 * Workstation Preferences & Ergonomics Pure Helpers
 *
 * Types, DOM/localStorage persistence helpers, and hydration sync utilities
 * for `useWorkstationPreferencesViewModel`.
 */
import { STORAGE_KEYS } from "@core/config/storage-keys";
import type { SovereignPreferencesSlice } from "../../domain/entities/SovereignAccountWorkstationEntities";

/** Supported workstation UI density presets (3-step canonical ladder). */
export type UiDensity = "compact" | "default" | "comfortable";

/** Supported root font-size scale presets matching backend `UpdateAccountPreferencesCommandValidator`. */
export type FontSizeScale = "xs" | "small" | "medium" | "large" | "xl";

/** Ordered font-size scale options for `/account/preferences`. */
export const FONT_SIZE_SCALES: readonly FontSizeScale[] = [
  "xs",
  "small",
  "medium",
  "large",
  "xl",
] as const;

/** Root font-size CSS mapping aligned with `src/core/settings/dom-applicator.ts`. */
export const FONT_SIZE_SCALE_MAP: Record<FontSizeScale, string> = {
  xs: "13px",
  small: "14px",
  medium: "16px",
  large: "20px",
  xl: "22px",
};

/** Normalizes legacy/stored density values (`"spacious"` → `"comfortable"`). */
export function normalizeUiDensity(value: unknown): UiDensity | null {
  if (value === "compact" || value === "default" || value === "comfortable") {
    return value;
  }
  if (value === "spacious") {
    return "comfortable";
  }
  return null;
}

/** Normalizes backend/stored font-size scale values into the canonical 5-step allowlist. */
export function normalizeFontSizeScale(value: unknown): FontSizeScale | null {
  if (typeof value !== "string") return null;
  const normalized = value.trim().toLowerCase();
  if (
    normalized === "xs" ||
    normalized === "small" ||
    normalized === "medium" ||
    normalized === "large" ||
    normalized === "xl"
  ) {
    return normalized;
  }
  return null;
}

/** Safely reads the stored UI density preference, returning `null` if unset, invalid, or blocked. */
export function readStoredDensity(): UiDensity | null {
  if (typeof window === "undefined") return null;
  try {
    return normalizeUiDensity(window.localStorage.getItem(STORAGE_KEYS.PREF_DENSITY));
  } catch {
    return null;
  }
}

/** Safely reads the stored high-contrast mirror, falling back to `<html data-high-contrast="true">`. */
export function readStoredHighContrast(): boolean {
  if (typeof window === "undefined") return false;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEYS.PREF_HIGH_CONTRAST);
    if (raw === "true") return true;
    if (raw === "false") return false;
  } catch {
    // ignore storage restrictions
  }
  return (
    typeof document !== "undefined" &&
    document.documentElement.getAttribute("data-high-contrast") === "true"
  );
}

/** Safely reads the stored font-size scale preference, defaulting to `"medium"`. */
export function readStoredFontSizeScale(): FontSizeScale {
  if (typeof window === "undefined") return "medium";
  try {
    return (
      normalizeFontSizeScale(window.localStorage.getItem(STORAGE_KEYS.PREF_FONT_SIZE)) ?? "medium"
    );
  } catch {
    return "medium";
  }
}

/** Detects the initial operating timezone from localStorage or the browser Intl API. */
export function detectDefaultTimezone(): string {
  if (typeof window !== "undefined") {
    try {
      const stored = window.localStorage.getItem(STORAGE_KEYS.PREF_TIMEZONE);
      if (stored) return stored;
    } catch {
      // ignore storage restrictions
    }
    try {
      const detected = Intl.DateTimeFormat().resolvedOptions().timeZone;
      if (detected) return detected;
    } catch {
      // ignore fallback
    }
  }
  return "UTC";
}

/** Applies UI density to localStorage and `<html data-density>`. */
export function applyDensityDom(next: UiDensity): void {
  if (typeof document !== "undefined") {
    document.documentElement.setAttribute("data-density", next);
  }
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(STORAGE_KEYS.PREF_DENSITY, next);
    } catch {
      // ignore storage restrictions
    }
  }
}

/** Persists operating timezone to localStorage. */
export function applyTimezoneDom(next: string): void {
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(STORAGE_KEYS.PREF_TIMEZONE, next);
    } catch {
      // ignore storage restrictions
    }
  }
}

/** Applies or clears `<html data-high-contrast="true">` and persists explicit `"true"`/`"false"` mirror. */
export function applyHighContrastDom(checked: boolean): void {
  if (typeof document !== "undefined") {
    if (checked) {
      document.documentElement.setAttribute("data-high-contrast", "true");
    } else {
      document.documentElement.removeAttribute("data-high-contrast");
    }
  }
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(STORAGE_KEYS.PREF_HIGH_CONTRAST, checked ? "true" : "false");
    } catch {
      // ignore storage restrictions
    }
  }
}

/** Applies root `--font-size-base` and persists its pre-paint storage mirror. */
export function applyFontSizeScaleDom(scale: FontSizeScale): void {
  if (typeof document !== "undefined") {
    document.documentElement.style.setProperty("--font-size-base", FONT_SIZE_SCALE_MAP[scale]);
  }
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(STORAGE_KEYS.PREF_FONT_SIZE, scale);
    } catch {
      // ignore storage restrictions
    }
  }
}

/** Applies or clears `<html data-reduced-motion="true">` and its pre-paint storage mirror. */
export function applyReducedMotionDom(checked: boolean): void {
  if (typeof document !== "undefined") {
    if (checked) {
      document.documentElement.setAttribute("data-reduced-motion", "true");
    } else {
      document.documentElement.removeAttribute("data-reduced-motion");
    }
  }
  if (typeof window !== "undefined") {
    try {
      if (checked) {
        localStorage.setItem(STORAGE_KEYS.PREF_REDUCED_MOTION, "true");
      } else {
        localStorage.removeItem(STORAGE_KEYS.PREF_REDUCED_MOTION);
      }
    } catch {
      // ignore storage restrictions
    }
  }
}

/** Callbacks invoked when hydrating ergonomics state from backend preferences. */
export interface ErgonomicsHydrationSetters {
  setDensityState: (value: UiDensity) => void;
  setAppStoreDensity: (value: UiDensity) => void;
  setTimezoneState: (value: string) => void;
  setHighContrastState: (value: boolean) => void;
  setFontSizeScaleState: (value: FontSizeScale) => void;
  setReducedMotionState: (value: boolean) => void;
}

/** Synchronizes loaded database preference fields into React state and DOM attributes. */
export function hydrateErgonomicsFromPreferences(
  preferences: SovereignPreferencesSlice,
  setters: ErgonomicsHydrationSetters,
): void {
  const normalizedDensity = normalizeUiDensity(preferences.density);
  if (normalizedDensity) {
    setters.setDensityState(normalizedDensity);
    setters.setAppStoreDensity(normalizedDensity);
    applyDensityDom(normalizedDensity);
  }
  if (preferences.operatingTimezone) {
    setters.setTimezoneState(preferences.operatingTimezone);
    applyTimezoneDom(preferences.operatingTimezone);
  }
  if (typeof preferences.highContrastEnabled === "boolean") {
    setters.setHighContrastState(preferences.highContrastEnabled);
    applyHighContrastDom(preferences.highContrastEnabled);
  }
  const normalizedScale = normalizeFontSizeScale(preferences.fontSizeScale);
  if (normalizedScale) {
    setters.setFontSizeScaleState(normalizedScale);
    applyFontSizeScaleDom(normalizedScale);
  }
  if (typeof preferences.reducedMotionEnabled === "boolean") {
    setters.setReducedMotionState(preferences.reducedMotionEnabled);
    applyReducedMotionDom(preferences.reducedMotionEnabled);
  }
}

/** Builds the Option-A PUT reset patch preserving `languageCode` and `operatingTimezone`. */
export function buildDefaultPreferencesResetPatch(
  isStartupLocked: boolean,
): Partial<SovereignPreferencesSlice> {
  return {
    themeMode: "system",
    density: "comfortable",
    reducedMotionEnabled: false,
    highContrastEnabled: false,
    fontSizeScale: "medium",
    typographyScale: 100,
    ...(isStartupLocked ? {} : { clearStartupTarget: true, startupTarget: null }),
  };
}
