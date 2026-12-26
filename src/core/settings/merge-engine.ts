/**
 * Settings Merge Engine
 *
 * Pure function implementing the 4-layer settings merge:
 *   Layer 1: Platform defaults (defaultSettings)
 *   Layer 3: Tenant defaults (from typed tenant display defaults & policy)
 *   Layer 4: Personal overrides (from `/api/v1/account/preferences`, filtered by allowed paths)
 *
 * Gap #10: Includes version-based stale cache detection.
 *
 * Wave C: every raw layer now passes through migrateStoredSettings before it
 * merges — culled/unknown fields are dropped and retired variant values map
 * to their survivors, so a stale persisted blob can never crash the merge or
 * leak a dead field into runtime Settings.
 */

import type { Settings } from "./types";
import { defaultSettings, SETTINGS_KEYS } from "./defaults";

// ── Types ─────────────────────────────────────────────────

export interface OverrideControl {
  allowAdminOverride: boolean;
  allowedPaths: string[] | null;
  /** Check if a specific setting key is locked (admin cannot override) */
  isSettingLocked: (key: string) => boolean;
}

export interface MergeInput {
  /** Parsed tenant defaults from PREF_DASHBOARD_SETTINGS */
  tenantRaw: Record<string, unknown> | null;
  /** Parsed admin overrides from DASHBOARD_SETTINGS */
  adminRaw: Record<string, unknown> | null;
}

export interface MergeResult {
  settings: Settings;
  overrideControl: OverrideControl;
  /** True if admin cache was discarded due to version mismatch */
  isStale: boolean;
}

export const DEFAULT_OVERRIDE_CONTROL: OverrideControl = {
  allowAdminOverride: true,
  allowedPaths: null,
  isSettingLocked: () => false,
};

// ── Legacy Stored-Value Migration ─────────────────────────
//
// Persisted settings blobs (tenant PREF_DASHBOARD_SETTINGS, cached admin
// DASHBOARD_SETTINGS, user-imported exports) can predate the Wave A–C
// collapses. Two normalisations keep them loading cleanly:
//
//   1. DROP unknown fields — anything not in SETTINGS_KEYS is discarded.
//      This covers the Wave C culls (headerStyle, sidebarStyle,
//      sidebarPosition, customPrimaryColor, customSecondaryColor,
//      customLightBgColor, customDarkBgColor, showToastIcons, toastDuration,
//      compactMode) and the 16 retired component skin fields
//      (buttonStyle, navigationStyle, iconStyle, inputStyle, badgeStyle,
//      avatarStyle, formStyle, loadingStyle, tooltipStyle, modalStyle,
//      treeStyle, datePickerStyle, calendarStyle, switchStyle, checkboxStyle,
//      radioStyle).
//   2. MAP retired variant values to their survivors — toastStyle and
//      backgroundMode "custom".

/**
 * The 26 retired select skins.
 *
 * `SelectStyle` collapsed to the single member "default" when the ~460-line
 * skin switch in generic-select-base.tsx was deleted. The union is checked
 * against PERSISTED values, so a tenant blob holding "cyberpunk" would hit a
 * value the type no longer contains — which is exactly the class of change
 * that breaks a live user rather than a build.
 *
 * These are enumerated rather than left to the field-default fallthrough
 * (the shortcut layoutTemplate takes) because the list IS the audit trail of
 * what was removed, and it lets the round-trip be asserted name by name.
 */
const RETIRED_SELECT_STYLES = [
  "modern",
  "glass",
  "outlined",
  "filled",
  "minimal",
  "elegant",
  "professional",
  "neon",
  "gradient",
  "neumorphism",
  "cyberpunk",
  "luxury",
  "aurora",
  "matrix",
  "diamond",
  "holographic",
  "cosmic",
  "liquid",
  "crystal",
  "plasma",
  "quantum",
  "nebula",
  "prism",
  "stellar",
  "vortex",
  "phoenix",
] as const;

/** Per-field nearest-survivor maps for retired variant values. */
const LEGACY_VALUE_MAP: Partial<Record<keyof Settings, Record<string, string>>> = {
  // Wave B1 — 10 toast designs collapsed to classic/minimal/modern
  toastStyle: {
    neon: "modern",
    glassmorphism: "modern",
    aurora: "modern",
    cosmic: "modern",
    gradient: "modern",
    neumorphism: "classic",
    outlined: "minimal",
  },
  // Wave C — the "custom" background mode died with its colour fields
  backgroundMode: { custom: "preset" },
  // 26 select skins collapsed to the one token surface. There is no "nearest"
  // survivor to pick between: every retired skin was the same control wearing
  // different wallpaper, so they all read to "default".
  selectStyle: Object.fromEntries(RETIRED_SELECT_STYLES.map((style) => [style, "default"])),
};

/**
 * Fields whose value must be one of the listed survivors; anything else maps
 * through LEGACY_VALUE_MAP first and then falls back to the field's default.
 */
const SURVIVOR_VALUES: Partial<Record<keyof Settings, readonly string[]>> = {
  toastStyle: ["classic", "minimal", "modern"],
  backgroundMode: ["preset", "gradient"],
  // Wave G — the multi-layout system was retired; nexus is the only shell.
  // No per-value LEGACY_VALUE_MAP entry is needed: every retired layout name
  // ("modern", "scripe", "classic", … ~50 in all) falls through to the field
  // default below, which is "nexus", so a user with any stored layoutTemplate
  // resolves to nexus with no error.
  layoutTemplate: ["nexus"],
  // The select's union is a single member now; anything else is legacy.
  selectStyle: ["default"],
};

const KNOWN_KEYS = new Set<string>(SETTINGS_KEYS);

/**
 * Normalise one raw persisted settings blob. Pure — safe to unit-test with
 * any JSON shape. Unknown fields are dropped; retired variant values resolve
 * to survivors; everything else passes through untouched.
 */
export function migrateStoredSettings(raw: Record<string, unknown>): Partial<Settings> {
  const migrated: Record<string, unknown> = {};

  for (const [key, value] of Object.entries(raw)) {
    if (!KNOWN_KEYS.has(key)) continue; // culled or foreign field — drop

    // `showNotifications` shipped defaulting to FALSE while nothing in the
    // product read it, so that inert `false` got persisted into a great many
    // stored blobs. The moment the nexus rail started honouring the flag, those
    // stale copies silently hid the notification bell — and because a stored
    // value outranks the platform default, fixing defaults.ts alone only helps
    // users with no stored settings at all.
    //
    // A persisted `false` therefore cannot represent a real decision: the
    // control had no observable effect when it was written. Drop it so the
    // (now correct) default applies. A user who genuinely wants the bell hidden
    // toggles it off after this migration and that `false` is written against a
    // flag the shell actually reads — it survives, because by then it is a real
    // choice rather than an artefact.
    if (key === "showNotifications" && value === false) continue;

    const survivors = SURVIVOR_VALUES[key as keyof Settings];
    if (survivors && typeof value === "string" && !survivors.includes(value)) {
      const mapped = LEGACY_VALUE_MAP[key as keyof Settings]?.[value];
      migrated[key] = mapped ?? defaultSettings[key as keyof Settings];
      continue;
    }

    migrated[key] = value;
  }

  // Backfill: a raw blob with a stored `colorTheme` but no `colorThemeCustomized`
  // predates the flag's introduction. Without this, a returning user's picked
  // swatch loads but `colorThemeCustomized` defaults to false, so anything that
  // gates on "has the user customized their theme" silently stops applying it.
  if ("colorTheme" in raw && migrated.colorThemeCustomized === undefined) {
    migrated.colorThemeCustomized = true;
  }

  return migrated as Partial<Settings>;
}

// ── Merge Function ────────────────────────────────────────

/**
 * Merge settings from all layers. Returns the final settings + override control state.
 * This is a pure function — no side effects, no localStorage, no DOM.
 */
export function mergeSettings(input: MergeInput): MergeResult {
  let tenantDefaults: Partial<Settings> = {};
  let allowAdminOverride = true;
  let allowedPaths: string[] | null = null;
  let tenantVersion = 0;

  // Layer 3: Tenant defaults (meta keys read from the raw blob, settings
  // fields normalised through the migration)
  if (input.tenantRaw) {
    const { _allowAdminOverride, _allowedAdminPaths, _settingsVersion } = input.tenantRaw;
    tenantDefaults = migrateStoredSettings(input.tenantRaw);
    tenantVersion = (_settingsVersion as number) ?? 0;
    if (_allowAdminOverride !== undefined) allowAdminOverride = _allowAdminOverride as boolean;
    if (_allowedAdminPaths) allowedPaths = _allowedAdminPaths as string[];
  }

  // Layer 4: Admin overrides (filtered by override control + version check)
  let adminOverrides: Partial<Settings> = {};
  let isStale = false;

  if (allowAdminOverride && input.adminRaw) {
    const adminBasedOnVersion = (input.adminRaw._basedOnVersion as number) ?? 0;
    const adminMigrated = migrateStoredSettings(input.adminRaw) as Record<string, unknown>;

    if (tenantVersion > adminBasedOnVersion) {
      // Gap #10: Tenant settings are newer — admin cache is stale
      isStale = true;
    } else if (allowedPaths && allowedPaths.length > 0) {
      // FILTERED: only whitelisted paths can override
      for (const path of allowedPaths) {
        if (path in adminMigrated) {
          (adminOverrides as Record<string, unknown>)[path] = adminMigrated[path];
        }
        // colorTheme's satellite flag isn't a path an admin whitelist would ever
        // name explicitly, but dropping it here silently un-customizes the
        // color theme on every re-merge. Carry it along whenever colorTheme
        // itself is allowed and present.
        if (path === "colorTheme" && "colorThemeCustomized" in adminMigrated) {
          (adminOverrides as Record<string, unknown>).colorThemeCustomized =
            adminMigrated.colorThemeCustomized;
        }
      }
    } else {
      // No path filter = all overrides allowed
      adminOverrides = adminMigrated as Partial<Settings>;
    }
  }

  // Build override control with isSettingLocked helper
  const overrideControl: OverrideControl = {
    allowAdminOverride,
    allowedPaths,
    isSettingLocked: (key: string) => {
      if (!allowAdminOverride) return true;
      if (allowedPaths && allowedPaths.length > 0) {
        return !allowedPaths.includes(key);
      }
      return false;
    },
  };

  // Final merge: Layer 1 → Layer 3 → Layer 4
  const settings: Settings = { ...defaultSettings, ...tenantDefaults, ...adminOverrides };

  return { settings, overrideControl, isStale };
}
