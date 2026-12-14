/**
 * SSR-safe partial-update helpers for merging `DashboardThemeJson` / `PREF_DASHBOARD_SETTINGS`
 * payloads without wiping sibling customization keys (overview layout, typography, cards, etc.).
 */

/**
 * Shared React Query key for the authenticated tenant's own settings record (`GET /tenants/my/settings`).
 * Placed in `@core/common` so both `customization` and `dashboard` can consult the authoritative
 * `dashboardThemeJson` cache without violating cross-module `FE-018` boundaries.
 */
export const TENANT_SETTINGS_MY_QUERY_KEY = ["tenantSettings", "my"] as const;

/**
 * Client-side override/cache metadata injected into `PREF_DASHBOARD_SETTINGS` by
 * `TenantBrandingProvider` for `SettingsProvider` — MUST NEVER be persisted into server `DashboardThemeJson`.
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
 * Persists a clean server `DashboardThemeJson` payload to the browser mirror while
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
 * Merges `patch` into the live server `DashboardThemeJson` document (or `{}` when no
 * server document exists yet), stripping client-only enforcement metadata.
 *
 * Tenant-wide writes MUST NEVER use the browser `localStorage` mirror as a merge base,
 * preventing stale local mirror state from resurrecting deleted or older tenant settings.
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
