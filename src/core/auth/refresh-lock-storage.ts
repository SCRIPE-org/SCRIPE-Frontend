/**
 * Cross-Tab Refresh Lock & Non-Secret Epoch Storage (`UX-DEC-03` / `REC-011`)
 *
 * Provides exclusive cross-tab serialization via Web Locks (`navigator.locks`) with
 * a bounded `localStorage` lease fallback (`scr_auth_refresh_lease`), plus a non-secret
 * epoch timestamp marker (`scr_auth_refresh_epoch`) to bridge asynchronous
 * `BroadcastChannel` delivery across process boundaries without storing tokens.
 */

import { appLogger } from "@core/common/logger";
import { TransientSessionRefreshError } from "./auth-failure-classifier";

const LEASE_STORAGE_KEY = "scr_auth_refresh_lease";
const EPOCH_STORAGE_KEY = "scr_auth_refresh_epoch";
const DEFAULT_LEASE_TTL_MS = 12_000;
const LEASE_POLL_INTERVAL_MS = 25;

function readJsonRecord(key: string): Record<string, unknown> | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" ? (parsed as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

function readActiveLease(): { owner: string; expiresAt: number } | null {
  const parsed = readJsonRecord(LEASE_STORAGE_KEY);
  if (
    !parsed ||
    typeof parsed.owner !== "string" ||
    typeof parsed.expiresAt !== "number" ||
    parsed.expiresAt <= Date.now()
  ) {
    return null;
  }
  return { owner: parsed.owner, expiresAt: parsed.expiresAt };
}

/** Records a non-secret refresh completion epoch timestamp for the winning tab. */
export function writeRefreshEpoch(ts: number, tabInstanceId: string): void {
  if (typeof window === "undefined") return;
  try {
    // Store non-secret epoch timestamp only (never persist tokens or PII).
    window.localStorage.setItem(EPOCH_STORAGE_KEY, JSON.stringify({ ts, owner: tabInstanceId }));
  } catch {
    // Ignore storage access errors (private browsing / restricted storage)
  }
}

/** Returns true when another tab recorded a refresh epoch inside this caller's wait window. */
export function hasRecentSiblingEpoch(waitStartedAt: number, tabInstanceId: string): boolean {
  const parsed = readJsonRecord(EPOCH_STORAGE_KEY);
  return (
    Boolean(parsed) &&
    typeof parsed?.ts === "number" &&
    parsed.ts >= waitStartedAt &&
    parsed.owner !== tabInstanceId
  );
}

/** Clears lock/epoch storage strictly owned by `ownerTabId` (or all keys when omitted). */
export function clearRefreshLockAndEpochStorage(ownerTabId?: string): void {
  if (typeof window === "undefined") return;
  try {
    if (!ownerTabId) {
      window.localStorage.removeItem(LEASE_STORAGE_KEY);
      window.localStorage.removeItem(EPOCH_STORAGE_KEY);
      return;
    }
    const rawLease = readJsonRecord(LEASE_STORAGE_KEY);
    if (
      rawLease &&
      (typeof rawLease.owner !== "string" ||
        typeof rawLease.expiresAt !== "number" ||
        rawLease.expiresAt <= Date.now() ||
        rawLease.owner.startsWith(`${ownerTabId}:`))
    ) {
      window.localStorage.removeItem(LEASE_STORAGE_KEY);
    }
    const rawEpoch = readJsonRecord(EPOCH_STORAGE_KEY);
    if (rawEpoch && rawEpoch.owner === ownerTabId) {
      window.localStorage.removeItem(EPOCH_STORAGE_KEY);
    }
  } catch {
    // Ignore storage access errors
  }
}

function tryAcquireStorageLease(
  leaseId: string,
  leaseTtlMs: number,
): "acquired" | "busy" | "unavailable" {
  try {
    if (readActiveLease()) {
      return "busy";
    }
    window.localStorage.setItem(
      LEASE_STORAGE_KEY,
      JSON.stringify({ owner: leaseId, expiresAt: Date.now() + leaseTtlMs }),
    );
    return readActiveLease()?.owner === leaseId ? "acquired" : "busy";
  } catch {
    return "unavailable";
  }
}

function renewOwnedStorageLease(leaseId: string, leaseTtlMs: number): void {
  try {
    if (readActiveLease()?.owner === leaseId) {
      window.localStorage.setItem(
        LEASE_STORAGE_KEY,
        JSON.stringify({ owner: leaseId, expiresAt: Date.now() + leaseTtlMs }),
      );
    }
  } catch {
    // Ignore storage errors during lease heartbeat
  }
}

function releaseOwnedStorageLease(leaseId: string): void {
  try {
    if (readActiveLease()?.owner === leaseId) {
      window.localStorage.removeItem(LEASE_STORAGE_KEY);
    }
  } catch {
    // Ignore storage cleanup errors without re-executing the refresh callback
  }
}

async function runWithLocalStorageLease<T>(
  tabInstanceId: string,
  leaseTtlMs: number,
  fn: () => Promise<T>,
): Promise<T> {
  if (typeof window === "undefined") return fn();
  const deadline = Date.now() + leaseTtlMs;
  const leaseId = `${tabInstanceId}:${Date.now()}:${Math.random().toString(36).slice(2, 7)}`;

  while (Date.now() < deadline) {
    const acquired = tryAcquireStorageLease(leaseId, leaseTtlMs);
    if (acquired === "unavailable") {
      return fn();
    }
    if (acquired === "acquired") {
      const heartbeatMs = Math.max(50, Math.floor(leaseTtlMs / 3));
      const heartbeat = setInterval(() => renewOwnedStorageLease(leaseId, leaseTtlMs), heartbeatMs);
      (heartbeat as { unref?: () => void }).unref?.();
      try {
        return await fn();
      } finally {
        clearInterval(heartbeat);
        releaseOwnedStorageLease(leaseId);
      }
    }
    await new Promise<void>((resolve) => setTimeout(resolve, LEASE_POLL_INTERVAL_MS));
  }

  appLogger.warn(
    "[SessionRefreshCoordinator] Lease acquisition timed out without running unlocked",
  );
  throw new TransientSessionRefreshError("Timed out waiting for cross-tab session refresh lock", {
    code: "ECONNABORTED",
  });
}

/** Acquires an exclusive cross-tab Web Lock or falls back to a bounded `localStorage` lease. */
export async function acquireExclusiveRefreshLock<T>(
  lockName: string,
  tabInstanceId: string,
  leaseTtlMs: number = DEFAULT_LEASE_TTL_MS,
  fn: () => Promise<T>,
): Promise<T> {
  const lockManager =
    typeof navigator !== "undefined"
      ? (navigator as Navigator & { locks?: LockManager }).locks
      : undefined;
  if (lockManager && typeof lockManager.request === "function") {
    const controller = new AbortController();
    const timeoutError = new TransientSessionRefreshError(
      "Timed out waiting for Web Lock session refresh",
      { code: "ECONNABORTED" },
    );
    const waitTimer = setTimeout(() => controller.abort(timeoutError), leaseTtlMs);
    (waitTimer as { unref?: () => void }).unref?.();
    try {
      return await lockManager.request(
        lockName,
        { mode: "exclusive", signal: controller.signal },
        async () => {
          clearTimeout(waitTimer);
          return await fn();
        },
      );
    } catch (error) {
      clearTimeout(waitTimer);
      if (controller.signal.aborted) {
        throw error instanceof TransientSessionRefreshError ? error : timeoutError;
      }
      throw error;
    }
  }
  return runWithLocalStorageLease(tabInstanceId, leaseTtlMs, fn);
}
