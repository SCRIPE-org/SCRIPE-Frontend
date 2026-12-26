/**
 * SSR-safe helpers for resolving typed tenant display defaults & override policies
 * (with read-only fallback to legacy `DashboardThemeJson` / `AllowAdminThemeOverride` /
 * `AllowedAdminSettingsJson` when an older backend omits the typed fields).
 */

/**
 * Shared React Query key for the authenticated tenant's own settings record (`GET /customization/settings`).
 * Placed in `@core/common` so both `customization` and `dashboard` can consult the authoritative
 * settings cache without violating cross-module `FE-018` boundaries.
 */
export const TENANT_SETTINGS_MY_QUERY_KEY = ["tenantSettings", "my"] as const;

export type TenantDefaultThemeMode = "light" | "dark" | "system";
export type TenantDefaultLanguage = "en" | "ar";

export interface TenantDisplayDefaultsInput {
  defaultThemeMode?: string | null;
  defaultLanguage?: string | null;
  defaultSidebarCollapsed?: boolean | null;
  governedThemeMode?: string | null;
  /** Legacy fallback read only (never written by FE). */
  dashboardThemeJson?: string | null;
}

export interface ResolvedTenantDisplayDefaults {
  theme: TenantDefaultThemeMode | null;
  language: TenantDefaultLanguage | null;
  sidebarCollapsed: boolean | undefined;
  /** Legacy extra appearance keys read from `dashboardThemeJson` when present (read-only). */
  legacyAppearance: Record<string, unknown>;
  /** True when either typed fields or legacy `dashboardThemeJson` carried values. */
  hasAnySource: boolean;
}

export interface TenantOverridePolicyInput {
  allowUserPreferenceOverride?: boolean | null;
  allowedUserPreferencePathsJson?: string | null;
  /** Legacy fallback read only (never written by FE). */
  allowAdminThemeOverride?: boolean | null;
  /** Legacy fallback read only (never written by FE). */
  allowedAdminSettingsJson?: string | null;
}

export interface ResolvedTenantOverridePolicy {
  allowUserPreferenceOverride: boolean;
  allowedUserPreferencePathsJson: string | null;
  allowedPaths: string[] | null;
}

function normalizeThemeMode(value: unknown): TenantDefaultThemeMode | null {
  if (typeof value !== "string") return null;
  const normalized = value.trim().toLowerCase();
  if (normalized === "light" || normalized === "dark" || normalized === "system") {
    return normalized;
  }
  return null;
}

function normalizeLanguage(value: unknown): TenantDefaultLanguage | null {
  if (typeof value !== "string") return null;
  const normalized = value.trim().toLowerCase();
  if (normalized === "en" || normalized === "ar") {
    return normalized;
  }
  return null;
}

type ParsedAllowedPathsPolicy =
  | { kind: "absent" }
  | { kind: "valid"; paths: string[] }
  | { kind: "invalid" };

function parseAllowedPathsPolicy(raw: string | null | undefined): ParsedAllowedPathsPolicy {
  if (raw === null || raw === undefined) return { kind: "absent" };
  if (typeof raw !== "string") return { kind: "invalid" };
  if (raw.trim().length === 0) return { kind: "absent" };

  try {
    const parsed: unknown = JSON.parse(raw);
    let candidateArray: unknown;
    if (Array.isArray(parsed)) {
      candidateArray = parsed;
    } else if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
      const obj = parsed as Record<string, unknown>;
      const keys = Object.keys(obj);
      if (keys.length === 1 && keys[0] === "allowedPaths" && Array.isArray(obj.allowedPaths)) {
        candidateArray = obj.allowedPaths;
      } else {
        return { kind: "invalid" };
      }
    } else {
      return { kind: "invalid" };
    }

    const paths: string[] = [];
    for (const item of candidateArray as unknown[]) {
      if (typeof item !== "string" || item.trim().length === 0) {
        return { kind: "invalid" };
      }
      paths.push(item);
    }
    return { kind: "valid", paths };
  } catch {
    return { kind: "invalid" };
  }
}

/**
 * Safely parses a JSON array (or documented `{ allowedPaths: string[] }` object) of allowed
 * preference path strings, failing closed to `null` when absent or malformed.
 */
export function parseAllowedUserPreferencePaths(raw: string | null | undefined): string[] | null {
  const result = parseAllowedPathsPolicy(raw);
  return result.kind === "valid" ? result.paths : null;
}

/**
 * Resolves tenant display defaults preferring typed `defaultThemeMode`, `defaultLanguage`,
 * and `defaultSidebarCollapsed` over legacy `dashboardThemeJson` (read-only fallback).
 */
export function resolveTenantDisplayDefaults(
  input: TenantDisplayDefaultsInput | null | undefined,
): ResolvedTenantDisplayDefaults {
  if (!input) {
    return {
      theme: null,
      language: null,
      sidebarCollapsed: undefined,
      legacyAppearance: {},
      hasAnySource: false,
    };
  }

  const parsedLegacy = parsePlainJsonObjectOrNull(input.dashboardThemeJson);
  const cleanLegacy = parsedLegacy ? stripDashboardThemeClientMetadata(parsedLegacy) : {};

  const typedTheme = normalizeThemeMode(input.defaultThemeMode);
  const legacyTheme = normalizeThemeMode(cleanLegacy.theme);
  const governedTheme = normalizeThemeMode(input.governedThemeMode);
  const theme =
    typedTheme ??
    legacyTheme ??
    (governedTheme === "light" || governedTheme === "dark" ? governedTheme : null);

  const typedLanguage = normalizeLanguage(input.defaultLanguage);
  const legacyLanguage = normalizeLanguage(cleanLegacy.language);
  const language = typedLanguage ?? legacyLanguage ?? null;

  const sidebarCollapsed =
    typeof input.defaultSidebarCollapsed === "boolean"
      ? input.defaultSidebarCollapsed
      : typeof cleanLegacy.sidebarCollapsed === "boolean"
        ? cleanLegacy.sidebarCollapsed
        : undefined;

  const hasAnySource = Boolean(
    typedTheme !== null ||
    typedLanguage !== null ||
    typeof input.defaultSidebarCollapsed === "boolean" ||
    parsedLegacy !== null,
  );

  return {
    theme,
    language,
    sidebarCollapsed,
    legacyAppearance: cleanLegacy,
    hasAnySource,
  };
}

/**
 * Resolves tenant preference override policy preferring typed `allowUserPreferenceOverride`
 * and `allowedUserPreferencePathsJson` over legacy `allowAdminThemeOverride` / `allowedAdminSettingsJson`.
 */
export function resolveTenantOverridePolicy(
  input: TenantOverridePolicyInput | null | undefined,
): ResolvedTenantOverridePolicy {
  if (!input) {
    return {
      allowUserPreferenceOverride: true,
      allowedUserPreferencePathsJson: null,
      allowedPaths: null,
    };
  }

  const allowUserPreferenceOverride =
    typeof input.allowUserPreferenceOverride === "boolean"
      ? input.allowUserPreferenceOverride
      : typeof input.allowAdminThemeOverride === "boolean"
        ? input.allowAdminThemeOverride
        : true;

  const allowedUserPreferencePathsJson =
    input.allowedUserPreferencePathsJson !== undefined &&
    input.allowedUserPreferencePathsJson !== null
      ? input.allowedUserPreferencePathsJson
      : input.allowedAdminSettingsJson !== undefined && input.allowedAdminSettingsJson !== null
        ? input.allowedAdminSettingsJson
        : null;

  const parsedPolicy = parseAllowedPathsPolicy(allowedUserPreferencePathsJson);
  if (parsedPolicy.kind === "invalid") {
    // Fail closed: malformed JSON or invalid shape must disable user overrides rather than
    // collapsing to `null` / `[]` (which mergeSettings treats as unrestricted).
    return {
      allowUserPreferenceOverride: false,
      allowedUserPreferencePathsJson,
      allowedPaths: null,
    };
  }

  return {
    allowUserPreferenceOverride,
    allowedUserPreferencePathsJson,
    allowedPaths: parsedPolicy.kind === "valid" ? parsedPolicy.paths : null,
  };
}

/**
 * Client-side override/cache metadata injected into `PREF_DASHBOARD_SETTINGS` by
 * `TenantBrandingProvider` for `SettingsProvider` — MUST NEVER be persisted to the server.
 */
const CLIENT_ENFORCEMENT_METADATA_KEYS = [
  "_allowAdminOverride",
  "_allowedAdminPaths",
  "_settingsVersion",
] as const;

const CLIENT_ENFORCEMENT_METADATA_SET = new Set<string>(CLIENT_ENFORCEMENT_METADATA_KEYS);

function parsePlainJsonObjectOrNull(
  raw: string | null | undefined,
): Record<string, unknown> | null {
  if (!raw || typeof raw !== "string") return null;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
      return parsed as Record<string, unknown>;
    }
  } catch {
    /* ignore malformed JSON */
  }
  return null;
}

function parsePlainJsonObject(raw: string | null | undefined): Record<string, unknown> {
  return parsePlainJsonObjectOrNull(raw) ?? {};
}

export function stripDashboardThemeClientMetadata(
  record: Record<string, unknown>,
): Record<string, unknown> {
  const cleaned: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(record)) {
    if (!CLIENT_ENFORCEMENT_METADATA_SET.has(key)) {
      cleaned[key] = value;
    }
  }
  return cleaned;
}

export function readSafeStorageItem(key: string): string | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

export function writeSafeStorageItem(key: string, value: string): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(key, value);
  } catch {
    /* ignore storage quota / sandboxed errors */
  }
}

/**
 * Persists a clean server tenant-defaults payload to the browser mirror while
 * keeping any existing local client-enforcement flags intact for `SettingsProvider`.
 */
export function writeDashboardThemeStorageMirror(storageKey: string, cleanJson: string): void {
  const existing = parsePlainJsonObject(readSafeStorageItem(storageKey));
  const next = parsePlainJsonObject(cleanJson);
  for (const metaKey of CLIENT_ENFORCEMENT_METADATA_KEYS) {
    if (metaKey in existing) {
      next[metaKey] = existing[metaKey];
    }
  }
  writeSafeStorageItem(storageKey, JSON.stringify(next));
}

/**
 * Merges `patch` into an existing JSON object (or `{}` when absent), stripping client-only
 * enforcement metadata. Retained for backwards-compatible callers during transition.
 */
export function mergeDashboardThemePrefsJson(
  serverExistingRaw: string | null | undefined,
  patch: Record<string, unknown>,
): { json: string; merged: Record<string, unknown> } {
  const parsedServer = parsePlainJsonObjectOrNull(serverExistingRaw);
  const cleanServer = parsedServer ? stripDashboardThemeClientMetadata(parsedServer) : {};
  const cleanPatch = stripDashboardThemeClientMetadata(patch);
  const merged = {
    ...cleanServer,
    ...cleanPatch,
  };
  return {
    json: JSON.stringify(merged),
    merged,
  };
}
