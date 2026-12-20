"use client";

/**
 * Dependency-free tenant context rejection reset bus.
 *
 * Bridges low-level HTTP interceptors (`ApiService`), the module service factory
 * (`api-factory`), and React state (`TenantContextProvider`) without circular imports.
 */

import { STORAGE_KEYS } from "@core/config/storage-keys";
import { useNavigationStore } from "@core/navigation/store/useNavigationStore";

const TENANT_BREADCRUMBS_STORAGE_KEY = "scr_tenant_breadcrumbs";

type TenantContextBroadcaster = (tenantId: string | null) => void;
type TenantContextRejectionListener = () => void;

let broadcaster: TenantContextBroadcaster | null = null;
const rejectionListeners = new Set<TenantContextRejectionListener>();

/** Registers `api-factory`'s `broadcastTenantContext` so interceptors clear all module instances. */
export function registerTenantContextBroadcaster(fn: TenantContextBroadcaster): void {
  broadcaster = fn;
}

/** Subscribes a UI context provider to clear React state and caches on 403 context rejection. */
export function subscribeTenantContextRejected(
  listener: TenantContextRejectionListener,
): () => void {
  rejectionListeners.add(listener);
  return () => {
    rejectionListeners.delete(listener);
  };
}

/**
 * Broadcasts `null` tenant context across all API clients, purges persisted tenant/nav keys,
 * resets Zustand navigation state, and notifies mounted providers on 403 `TENANT_CONTEXT_*` errors.
 */
export function notifyTenantContextRejected(): void {
  try {
    broadcaster?.(null);
  } catch {
    /* keep clearing storage and store state even if a mocked broadcaster throws */
  }

  if (typeof window !== "undefined") {
    try {
      sessionStorage.removeItem(STORAGE_KEYS.tenant_context);
      sessionStorage.removeItem(TENANT_BREADCRUMBS_STORAGE_KEY);
      sessionStorage.removeItem(STORAGE_KEYS.lastAuthRefresh);
    } catch {
      /* ignore restricted storage environments */
    }
    try {
      localStorage.removeItem(STORAGE_KEYS.NAV_STORE);
    } catch {
      /* ignore restricted storage environments */
    }
  }

  try {
    useNavigationStore.getState().reset();
  } catch {
    /* ignore in stripped non-store test harnesses */
  }

  for (const listener of rejectionListeners) {
    try {
      listener();
    } catch {
      /* isolate individual listener failures */
    }
  }
}

/** Clears registered rejection hooks in unit tests. */
export function resetTenantContextBusForTests(): void {
  broadcaster = null;
  rejectionListeners.clear();
}
