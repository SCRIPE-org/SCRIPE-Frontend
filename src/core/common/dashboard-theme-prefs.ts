/**
 * SSR-safe partial-update helpers for merging `DashboardThemeJson` / `PREF_DASHBOARD_SETTINGS`
 * payloads without wiping sibling customization keys (overview layout, typography, cards, etc.).
 */

function parsePlainJsonObject(raw: string | null | undefined): Record<string, unknown> {
  if (!raw || typeof raw !== "string") return {};
  try {
    const parsed: unknown = JSON.parse(raw);
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
      return parsed as Record<string, unknown>;
    }
  } catch {
    /* ignore malformed JSON */
  }
  return {};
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
 * Merges `patch` into existing dashboard theme JSON (combining persisted fallback
 * + current storage state) so updating 3 display prefs or Studio theme settings never
 * destroys unrelated keys stored in `DashboardThemeJson`.
 */
export function mergeDashboardThemePrefsJson(
  storageKey: string,
  patch: Record<string, unknown>,
  serverExistingRaw?: string | null,
): { json: string; merged: Record<string, unknown> } {
  const fromServer = parsePlainJsonObject(serverExistingRaw);
  const fromStorage = parsePlainJsonObject(readSafeStorageItem(storageKey));
  const merged = {
    ...fromServer,
    ...fromStorage,
    ...patch,
  };
  return {
    json: JSON.stringify(merged),
    merged,
  };
}
