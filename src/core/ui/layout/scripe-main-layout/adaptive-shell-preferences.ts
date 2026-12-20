/**
 * Scoped Adaptive Shell Preference Helpers (`SCRIPE-836`).
 *
 * Persists recent Command Palette pages (`scr_pref_recent_pages`) and workspace-scoped
 * sidebar pinned pages (`scr_pref_sidebar_pins`) under `${base}:${tenant}:${user}` keys.
 * Because every key starts with `scr_pref_`, `sweepScopedPreferenceStorage()` clears them
 * automatically on logout and tenant/context transitions. Zero hardcoded defaults exist.
 */

import { STORAGE_KEYS } from "@core/config/storage-keys";
import { resolveTenantScopedStorageKey } from "@core/common/session-cleanup-registry";
import { normalizeAdaptivePath } from "./adaptive-nav-model";

export const MAX_RECENT_PAGES = 5;
export const MAX_SIDEBAR_PINS_PER_WORKSPACE = 4;

export interface AdaptiveRecentPageRecord {
  href: string;
  label: string;
  workspaceKey: string;
  visitedAt: number;
}

type SidebarPinsByWorkspace = Record<string, string[]>;

function normalizeScopePart(value: string | null | undefined, fallback: string): string {
  if (typeof value !== "string") return fallback;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : fallback;
}

/** Builds a tenant+user scoped `localStorage` key carrying the `scr_pref_` logout-purge prefix. */
export function resolveAdaptivePrefStorageKey(
  baseKey: string,
  tenantId?: string | null,
  userId?: string | null,
): string {
  const baseTenantKey = resolveTenantScopedStorageKey(baseKey, tenantId);
  return `${baseTenantKey}:${normalizeScopePart(userId, "anon")}`;
}

function readJsonRecord(key: string): unknown {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return null;
    return JSON.parse(raw) as unknown;
  } catch {
    return null;
  }
}

export const ADAPTIVE_PREFS_CHANGE_EVENT = "scripe:adaptive-prefs-change";

function writeJsonRecord(key: string, value: unknown): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
    window.dispatchEvent(new Event(ADAPTIVE_PREFS_CHANGE_EVENT));
  } catch {
    // Ignore storage quota or restricted-mode errors safely
  }
}

/** Subscribes a React store observer to scoped preference mutations, cross-tab storage, and logout sweeps. */
export function subscribeAdaptivePrefs(callback: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  window.addEventListener("storage", callback);
  window.addEventListener("scripe:auth-logout", callback);
  window.addEventListener(ADAPTIVE_PREFS_CHANGE_EVENT, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener("scripe:auth-logout", callback);
    window.removeEventListener(ADAPTIVE_PREFS_CHANGE_EVENT, callback);
  };
}

/** Returns the raw JSON snapshot for `useSyncExternalStore` safely. */
export function readAdaptivePrefSnapshot(storageKey: string): string {
  if (typeof window === "undefined") return "";
  try {
    return window.localStorage.getItem(storageKey) ?? "";
  } catch {
    return "";
  }
}

function isRecordableRouteHref(href: string | null | undefined): href is string {
  if (!href || typeof href !== "string") return false;
  const trimmed = href.trim();
  if (!trimmed.startsWith("/") || trimmed.startsWith("//")) return false;
  if (trimmed.includes("[") || trimmed.includes("]")) return false;
  const normalized = normalizeAdaptivePath(trimmed);
  return normalized !== "/" && normalized !== "/hub" && normalized !== "/login";
}

/** Reads tenant+user scoped recent pages cleanly with defensive schema validation. */
export function readRecentPages(
  tenantId?: string | null,
  userId?: string | null,
): AdaptiveRecentPageRecord[] {
  const storageKey = resolveAdaptivePrefStorageKey(
    STORAGE_KEYS.PREF_RECENT_PAGES,
    tenantId,
    userId,
  );
  const parsed = readJsonRecord(storageKey);
  if (!Array.isArray(parsed)) return [];

  const result: AdaptiveRecentPageRecord[] = [];
  const seen = new Set<string>();
  for (const item of parsed) {
    if (!item || typeof item !== "object") continue;
    const candidate = item as Partial<AdaptiveRecentPageRecord>;
    if (!isRecordableRouteHref(candidate.href)) continue;
    const normalizedHref = normalizeAdaptivePath(candidate.href);
    if (seen.has(normalizedHref)) continue;
    seen.add(normalizedHref);
    result.push({
      href: candidate.href.trim(),
      label: typeof candidate.label === "string" ? candidate.label : normalizedHref,
      workspaceKey: typeof candidate.workspaceKey === "string" ? candidate.workspaceKey : "",
      visitedAt: typeof candidate.visitedAt === "number" ? candidate.visitedAt : 0,
    });
    if (result.length >= MAX_RECENT_PAGES + 1) break;
  }
  return result;
}

/** Records a visited page into scoped `scr_pref_recent_pages` storage (capped + deduplicated). */
export function recordRecentPage(params: {
  tenantId?: string | null;
  userId?: string | null;
  href: string | null | undefined;
  label?: string;
  workspaceKey?: string;
}): AdaptiveRecentPageRecord[] {
  if (!isRecordableRouteHref(params.href)) {
    return readRecentPages(params.tenantId, params.userId);
  }
  const normalizedHref = normalizeAdaptivePath(params.href);
  const existing = readRecentPages(params.tenantId, params.userId).filter(
    (entry) => normalizeAdaptivePath(entry.href) !== normalizedHref,
  );
  const nextEntry: AdaptiveRecentPageRecord = {
    href: params.href.trim(),
    label: params.label?.trim() || normalizedHref,
    workspaceKey: params.workspaceKey?.trim() || "",
    visitedAt: Date.now(),
  };
  const next = [nextEntry, ...existing].slice(0, MAX_RECENT_PAGES + 1);
  const storageKey = resolveAdaptivePrefStorageKey(
    STORAGE_KEYS.PREF_RECENT_PAGES,
    params.tenantId,
    params.userId,
  );
  writeJsonRecord(storageKey, next);
  return next;
}

function readAllSidebarPinsMap(
  tenantId?: string | null,
  userId?: string | null,
): SidebarPinsByWorkspace {
  const storageKey = resolveAdaptivePrefStorageKey(
    STORAGE_KEYS.PREF_SIDEBAR_PINS,
    tenantId,
    userId,
  );
  const parsed = readJsonRecord(storageKey);
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    return Object.create(null) as SidebarPinsByWorkspace;
  }
  const map = Object.create(null) as SidebarPinsByWorkspace;
  for (const [wsKey, rawList] of Object.entries(parsed as Record<string, unknown>)) {
    if (!Array.isArray(rawList)) continue;
    const seen = new Set<string>();
    const clean: string[] = [];
    for (const rawHref of rawList) {
      if (typeof rawHref !== "string" || !isRecordableRouteHref(rawHref)) continue;
      const norm = normalizeAdaptivePath(rawHref);
      if (seen.has(norm)) continue;
      seen.add(norm);
      clean.push(norm);
      if (clean.length >= MAX_SIDEBAR_PINS_PER_WORKSPACE) break;
    }
    if (clean.length > 0) {
      map[wsKey.trim().toLowerCase()] = clean;
    }
  }
  return map;
}

/** Reads user-pinned page hrefs for a single workspace (defaults to `[]`, zero hardcoded pins). */
export function readWorkspaceSidebarPins(
  workspaceKey: string | null | undefined,
  tenantId?: string | null,
  userId?: string | null,
): string[] {
  const normalizedWs = typeof workspaceKey === "string" ? workspaceKey.trim().toLowerCase() : "";
  if (!normalizedWs) return [];
  const map = readAllSidebarPinsMap(tenantId, userId);
  return Object.prototype.hasOwnProperty.call(map, normalizedWs) ? (map[normalizedWs] ?? []) : [];
}

/** Toggles a page pin inside a workspace (enforces max 4 pinned pages per workspace). */
export function toggleWorkspaceSidebarPin(params: {
  workspaceKey: string | null | undefined;
  href: string | null | undefined;
  tenantId?: string | null;
  userId?: string | null;
}): string[] {
  const normalizedWs =
    typeof params.workspaceKey === "string" ? params.workspaceKey.trim().toLowerCase() : "";
  if (!normalizedWs || !isRecordableRouteHref(params.href)) {
    return [];
  }
  const normalizedHref = normalizeAdaptivePath(params.href);
  const map = readAllSidebarPinsMap(params.tenantId, params.userId);
  const current = Object.prototype.hasOwnProperty.call(map, normalizedWs)
    ? (map[normalizedWs] ?? [])
    : [];
  const exists = current.includes(normalizedHref);

  const next = exists
    ? current.filter((item) => item !== normalizedHref)
    : [...current, normalizedHref].slice(-MAX_SIDEBAR_PINS_PER_WORKSPACE);

  if (next.length > 0) {
    map[normalizedWs] = next;
  } else {
    delete map[normalizedWs];
  }

  const storageKey = resolveAdaptivePrefStorageKey(
    STORAGE_KEYS.PREF_SIDEBAR_PINS,
    params.tenantId,
    params.userId,
  );
  writeJsonRecord(storageKey, map);
  return next;
}
