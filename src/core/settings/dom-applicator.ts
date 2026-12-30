/**
 * Settings DOM Applicator
 *
 * Pure function that applies Settings to the document root element.
 * Writes data-attributes and CSS custom properties.
 * Extracted so it can be tested independently from React providers.
 *
 * Wave C contract: every attribute written here has a consumer — a CSS
 * selector in globals.css or a declared downstream reader (data-table-style
 * and the hover-effect pair are consumed by the Wave-D container work).
 * Attribute writes with no CSS and no JS reader were dropped (data-logo-*,
 * data-card-style, data-button/navigation/icon/input/badge/avatar/form/loading/
 * tooltip/modal/tree-style, data-checkbox/radio-design, data-sticky-header,
 * data-font-size) along with the culled fields' writes.
 */

import { STORAGE_KEYS } from "@core/config/storage-keys";
import type { Settings } from "./types";

// ── Setting key → data-attribute mapping ──────────────────

const DATA_ATTR_MAP: Partial<Record<keyof Settings, string>> = {
  lightBackgroundTheme: "data-light-bg-theme",
  darkBackgroundTheme: "data-dark-bg-theme",
  shadowIntensity: "data-shadow",
  // layoutTemplate is intentionally NOT mapped here — data-layout is written
  // unconditionally as "nexus" below (belt-and-suspenders, see applySettingsToDOM).
  // cardStyle is NOT written as data-card-style — Card renders canonically via
  // tokenized utilities, while topbar backdrops still read settings.cardStyle.
  animationLevel: "data-animation",
  borderRadius: "data-radius",
  spacingSize: "data-spacing",
  tableStyle: "data-table-style",
  highContrast: "data-high-contrast",
  reducedMotion: "data-reduced-motion",
  hoverEffectType: "data-hover-effect-type",
  hoverEffectIntensity: "data-hover-effect-intensity",
  secondaryColorTheme: "data-secondary-theme",
  gradientDirection: "data-gradient-dir",
  lightGradientTheme: "data-light-gradient",
  darkGradientTheme: "data-dark-gradient",
};

// ── Computed CSS values ───────────────────────────────────

// The ONE font-size mechanism: html { font-size: var(--font-size-base) } in
// globals.css. All six FontSize values land here; the three former
// :root[data-font-size] px rules that fought this var are deleted.
const FONT_SIZE_MAP: Record<string, string> = {
  xs: "13px",
  small: "14px",
  medium: "16px",
  default: "18px",
  large: "20px",
  xl: "22px",
};

// The ONE --spacing-unit writer. The compact-mode CSS rule that competed
// with it died with the culled flag — "compact" here covers that use.
const SPACING_MAP: Record<string, string> = {
  compact: "0.5rem",
  default: "1rem",
  comfortable: "1.5rem",
  spacious: "2rem",
};

const SHADOW_MAP: Record<string, string> = {
  none: "none",
  subtle: "0 1px 2px 0 rgb(0 0 0 / 0.05)",
  moderate: "0 4px 6px -1px rgb(0 0 0 / 0.1)",
  strong: "0 25px 50px -12px rgb(0 0 0 / 0.25)",
};

const GRADIENT_DIR_MAP: Record<string, string> = {
  "to-t": "0deg",
  "to-tr": "45deg",
  "to-r": "90deg",
  "to-br": "135deg",
  "to-b": "180deg",
  "to-bl": "225deg",
  "to-l": "270deg",
  "to-tl": "315deg",
};

/**
 * Apply all settings to the document root element.
 * Batches DOM mutations into a single rAF for performance.
 */
const LEGACY_COSMETIC_KEYS = new Set<keyof Settings>([
  "lightBackgroundTheme",
  "darkBackgroundTheme",
  "secondaryColorTheme",
  "gradientDirection",
  "lightGradientTheme",
  "darkGradientTheme",
]);

const LEGACY_COSMETIC_ATTRS = [
  "data-theme",
  "data-light-bg-theme",
  "data-dark-bg-theme",
  "data-secondary-theme",
  "data-gradient-dir",
  "data-light-gradient",
  "data-dark-gradient",
  "data-bg-mode",
] as const;

function safeReadReducedMotionMirror(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return window.localStorage.getItem(STORAGE_KEYS.PREF_REDUCED_MOTION) === "true";
  } catch {
    return false;
  }
}

function safeReadHighContrastMirror(): boolean | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEYS.PREF_HIGH_CONTRAST);
    if (raw === "true") return true;
    if (raw === "false") return false;
    return null;
  } catch {
    return null;
  }
}

function safeReadFontSizeMirror(): string | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEYS.PREF_FONT_SIZE);
    return raw && Object.prototype.hasOwnProperty.call(FONT_SIZE_MAP, raw) ? raw : null;
  } catch {
    return null;
  }
}

export function applySettingsToDOM(settings: Settings): void {
  if (typeof document === "undefined") return;

  requestAnimationFrame(() => {
    const root = document.documentElement;
    const isAdaptiveShell = root.getAttribute("data-shell") === "adaptive";

    // 1. Data attributes (string + boolean settings).
    //    Under Adaptive Shell (UX-DEC-07-A/B), suppress legacy cosmetic swatch/
    //    gradient attributes while keeping spacing/radius/a11y/motion active.
    for (const [key, attr] of Object.entries(DATA_ATTR_MAP)) {
      if (isAdaptiveShell && LEGACY_COSMETIC_KEYS.has(key as keyof Settings)) {
        continue;
      }
      if (key === "highContrast") {
        const effectiveHighContrast =
          safeReadHighContrastMirror() ?? Boolean(settings.highContrast);
        if (effectiveHighContrast) {
          root.setAttribute(attr, "true");
        } else {
          root.removeAttribute(attr);
        }
        continue;
      }
      const value =
        key === "reducedMotion"
          ? Boolean(settings.reducedMotion) || safeReadReducedMotionMirror()
          : settings[key as keyof Settings];
      root.setAttribute(attr, typeof value === "boolean" ? value.toString() : String(value));
    }

    // 1b. Layout is now nexus-only. The multi-layout system was retired, so
    //     data-layout is written unconditionally as "nexus" rather than echoing
    //     settings.layoutTemplate — even a corrupt stored value that somehow
    //     bypassed the merge-engine migration lands on the one real shell. The
    //     --nx- tokens are global, so this is defence in depth.
    root.setAttribute("data-layout", "nexus");
    // Strip any stale retired data-card-style attribute from previous sessions.
    root.removeAttribute("data-card-style");

    if (isAdaptiveShell) {
      // Strip stale legacy cosmetic attributes and inline --bg-override so
      // Adaptive Shell renders strictly on canonical neutral surfaces.
      for (const attr of LEGACY_COSMETIC_ATTRS) {
        root.removeAttribute(attr);
      }
      root.style.removeProperty("--bg-override");
    } else {
      // 1c. Personal colour theme — opt-in only (Legacy Nexus).
      if (settings.colorThemeCustomized) {
        root.setAttribute("data-theme", settings.colorTheme);
      } else {
        root.removeAttribute("data-theme");
      }

      // 2. Background mode ("custom" was culled — preset and gradient remain)
      const bgMode = settings.backgroundMode || "preset";
      root.setAttribute("data-bg-mode", bgMode);
      root.style.removeProperty("--bg-override");

      if (bgMode === "gradient") {
        const angle = GRADIENT_DIR_MAP[settings.gradientDirection] || "135deg";
        const start = settings.gradientStartColor || "#3b82f6";
        const end = settings.gradientEndColor || "#8b5cf6";
        root.style.setProperty("--bg-override", `linear-gradient(${angle}, ${start}, ${end})`);
      }
    }

    // 3. Computed CSS values (unknown stored values fall back to the
    //    platform-default value of each map)
    const effectiveFontSize = safeReadFontSizeMirror() ?? settings.fontSize;
    root.style.setProperty("--font-size-base", FONT_SIZE_MAP[effectiveFontSize] || "16px");
    root.style.setProperty("--spacing-unit", SPACING_MAP[settings.spacingSize] || "1rem");
    root.style.setProperty(
      "--shadow-intensity",
      SHADOW_MAP[settings.shadowIntensity] || "0 4px 6px -1px rgb(0 0 0 / 0.1)",
    );
  });
}
