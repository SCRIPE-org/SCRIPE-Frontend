/**
 * Tenant + Actor Scoped Hub Recents Storage (`SCRIPE-824` / `V05.1 S03`).
 *
 * Security & Isolation Invariants:
 *  - Every recent workspace bucket is strictly keyed by `${tenantId ?? "platform"}::${actorId}`
 *    so switching tenants NEVER wipes another tenant's history for the same actor AND switching
 *    users/actors NEVER leaks another user's recently opened workspaces.
 *  - Every read filters strictly against the caller's live authorized `unlockedByKey` map so
 *    revoked, locked, or tenant-mismatched workspaces can never appear.
 *  - Stores up to 6 entries with UTC timestamps for localized relative-time display.
 */

export const HUB_RECENTS_STORAGE_KEY = "scripe_hub_recents_scoped_v1";
export const MAX_HUB_RECENTS = 6;

export interface ScopedHubRecentEntry {
  workspaceKey: string;
  openedAt: number;
}

type ScopedRecentsMap = Record<string, ScopedHubRecentEntry[]>;

/** Builds the deterministic tenant + actor isolation key. */
export function buildHubRecentsScopeKey(
  tenantId: string | null | undefined,
  actorId: string | null | undefined,
): string | null {
  const cleanActor = (actorId ?? "").trim().toLowerCase();
  if (!cleanActor) return null;
  const cleanTenant = (tenantId ?? "").trim().toLowerCase() || "platform";
  return `${cleanTenant}::${cleanActor}`;
}

function readAllScopedRecents(): ScopedRecentsMap {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(HUB_RECENTS_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return {};
    return parsed as ScopedRecentsMap;
  } catch {
    return {};
  }
}

function writeAllScopedRecents(map: ScopedRecentsMap): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(HUB_RECENTS_STORAGE_KEY, JSON.stringify(map));
  } catch {
    /* ignore storage quota / private mode failures */
  }
}

/** Reads recently opened entries strictly for `(tenantId, actorId)`. */
export function readScopedHubRecents(
  tenantId: string | null | undefined,
  actorId: string | null | undefined,
): ScopedHubRecentEntry[] {
  const scopeKey = buildHubRecentsScopeKey(tenantId, actorId);
  if (!scopeKey) return [];
  const all = readAllScopedRecents();
  const bucket = all[scopeKey];
  if (!Array.isArray(bucket)) return [];
  return bucket
    .filter(
      (entry): entry is ScopedHubRecentEntry =>
        Boolean(entry) &&
        typeof entry.workspaceKey === "string" &&
        entry.workspaceKey.trim().length > 0 &&
        typeof entry.openedAt === "number" &&
        Number.isFinite(entry.openedAt),
    )
    .slice(0, MAX_HUB_RECENTS);
}

/** Records a workspace open event strictly within `(tenantId, actorId)`. */
export function recordScopedHubRecent(
  tenantId: string | null | undefined,
  actorId: string | null | undefined,
  workspaceKey: string,
  openedAt: number = Date.now(),
): ScopedHubRecentEntry[] {
  const scopeKey = buildHubRecentsScopeKey(tenantId, actorId);
  const cleanKey = workspaceKey.trim();
  if (!scopeKey || !cleanKey || cleanKey === "__default__") return [];

  const all = readAllScopedRecents();
  const existing = Array.isArray(all[scopeKey]) ? all[scopeKey] : [];
  const next: ScopedHubRecentEntry[] = [
    { workspaceKey: cleanKey, openedAt },
    ...existing.filter((e) => e.workspaceKey !== cleanKey),
  ].slice(0, MAX_HUB_RECENTS);

  all[scopeKey] = next;
  writeAllScopedRecents(all);
  return next;
}

/** Purges all scoped Hub recents (called on logout or cross-actor session reset). */
export function clearAllScopedHubRecents(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(HUB_RECENTS_STORAGE_KEY);
  } catch {
    /* ignore */
  }
}

/**
 * Merges scoped storage entries (with timestamps) and live store keys (`recentWorkspaceKeysByContext`)
 * into a deduplicated, authorization-filtered list capped at {@link MAX_HUB_RECENTS}.
 */
export function mergeAuthorizedHubRecents<T>(
  scopedEntries: readonly ScopedHubRecentEntry[],
  storeKeys: readonly string[],
  unlockedByKey: ReadonlyMap<string, T>,
): Array<{ workspace: T; workspaceKey: string; openedAt: number | null }> {
  const seen = new Set<string>();
  const merged: Array<{ workspace: T; workspaceKey: string; openedAt: number | null }> = [];

  for (const entry of scopedEntries) {
    if (seen.has(entry.workspaceKey)) continue;
    const workspace = unlockedByKey.get(entry.workspaceKey);
    if (!workspace) continue;
    seen.add(entry.workspaceKey);
    merged.push({
      workspace,
      workspaceKey: entry.workspaceKey,
      openedAt: entry.openedAt,
    });
    if (merged.length >= MAX_HUB_RECENTS) return merged;
  }

  for (const key of storeKeys) {
    if (seen.has(key)) continue;
    const workspace = unlockedByKey.get(key);
    if (!workspace) continue;
    seen.add(key);
    merged.push({
      workspace,
      workspaceKey: key,
      openedAt: null,
    });
    if (merged.length >= MAX_HUB_RECENTS) return merged;
  }

  return merged;
}
