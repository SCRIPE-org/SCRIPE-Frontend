"use client";

/**
 * Module-Aware API Service Factory
 *
 * Creates and caches ApiService instances per module.
 *
 * Resolution order for each module:
 *   1. NEXT_PUBLIC_{MODULE}_API_URL  (microservice mode — module-specific URL)
 *   2. NEXT_PUBLIC_API_URL           (monolith mode — shared fallback)
 *   3. "/api"                        (development default)
 *
 * IMPORTANT: Next.js only inlines NEXT_PUBLIC_* env vars when accessed as
 * static string literals (e.g., process.env.NEXT_PUBLIC_FOO). Dynamic access
 * via process.env[varName] returns undefined. That's why we use a static
 * ENV_MAP below — each module's env var must be listed as a literal string.
 *
 * When adding a new module, add its entry to ENV_MAP below.
 */

import { ApiService } from "./api.service";
import { registerTenantContextBroadcaster } from "./tenant-context-reset";
import { STORAGE_KEYS } from "@core/config/storage-keys";
import type { IApiService } from "../interfaces/api.interface";

/**
 * Static env var lookup map.
 *
 * Next.js requires static string literals for process.env.NEXT_PUBLIC_*
 * to be inlined at build time. Add new modules here as they are created.
 */
const ENV_MAP: Record<string, string | undefined> = {
  IDENTITY: process.env.NEXT_PUBLIC_IDENTITY_API_URL,
  // ── Add new modules below this line ──
  ACADEMY: process.env.NEXT_PUBLIC_ACADEMY_API_URL,
  DATATRANSFER: process.env.NEXT_PUBLIC_DATATRANSFER_API_URL,
  CRM: process.env.NEXT_PUBLIC_CRM_API_URL,
  CATALOG: process.env.NEXT_PUBLIC_CATALOG_API_URL,
  LOOKUPFIXTURE: process.env.NEXT_PUBLIC_LOOKUPFIXTURE_API_URL,
  INVENTORY: process.env.NEXT_PUBLIC_INVENTORY_API_URL,
  FINANCE: process.env.NEXT_PUBLIC_FINANCE_API_URL,
  CATALOGPRICING: process.env.NEXT_PUBLIC_CATALOGPRICING_API_URL,
  RESOURCESCHEDULINGBOOKING: process.env.NEXT_PUBLIC_RESOURCESCHEDULINGBOOKING_API_URL,
  FACILITYOPERATIONS: process.env.NEXT_PUBLIC_FACILITYOPERATIONS_API_URL,
  ANALYTICS: process.env.NEXT_PUBLIC_ANALYTICS_API_URL,
  WORKMANAGEMENT: process.env.NEXT_PUBLIC_WORKMANAGEMENT_API_URL,
  CUSTOMFIELDS: process.env.NEXT_PUBLIC_CUSTOMFIELDS_API_URL,
  HRMS: process.env.NEXT_PUBLIC_HRMS_API_URL,
  PARTYKERNEL: process.env.NEXT_PUBLIC_PARTYKERNEL_API_URL,
  ORGANIZATIONCORE: process.env.NEXT_PUBLIC_ORGANIZATIONCORE_API_URL,
  MEDIA: process.env.NEXT_PUBLIC_MEDIA_API_URL,
  INTEGRATIONS: process.env.NEXT_PUBLIC_INTEGRATIONS_API_URL,
  COMMUNICATION: process.env.NEXT_PUBLIC_COMMUNICATION_API_URL,
  MARKETPLACE: process.env.NEXT_PUBLIC_MARKETPLACE_API_URL,
  COMPLIANCE: process.env.NEXT_PUBLIC_COMPLIANCE_API_URL,
  ENTITLEMENTS: process.env.NEXT_PUBLIC_ENTITLEMENTS_API_URL,
  PLUGINS: process.env.NEXT_PUBLIC_PLUGINS_API_URL,
  VENUE: process.env.NEXT_PUBLIC_VENUE_API_URL,
  // ── Add new modules below this line ──
};

/** Cache: moduleKey → ApiService instance */
const instanceCache = new Map<string, IApiService>();

/** Latest tenant context pushed by broadcastTenantContext (applied to newly constructed instances). */
let activeBroadcastTenantId: string | null | undefined;

/** Centralized auth lifecycle handlers applied to all existing and future ApiService instances. */
let activeRefreshHandler: (() => Promise<string | null>) | null = null;
let activeLogoutHandler: (() => void) | null = null;

/** The base fallback URL used when no module-specific env var is set */
const BASE_URL = (process.env.NEXT_PUBLIC_API_URL || "/api").trim();

/** Cache key for the default (non-module) instance */
const BASE_KEY = "__base__";

function applyConfiguredHandlers(service: IApiService): void {
  if (activeBroadcastTenantId !== undefined) {
    service.setTenantContext(activeBroadcastTenantId);
  }
  if (activeRefreshHandler) {
    service.setRefreshHandler(activeRefreshHandler);
  }
  if (activeLogoutHandler) {
    service.setLogoutHandler(activeLogoutHandler);
  }
}

function createApiService(url: string): IApiService {
  registerTenantContextBroadcaster(broadcastTenantContext);
  const service = new ApiService(url);
  applyConfiguredHandlers(service);
  return service;
}

/**
 * Registers shared refresh and logout handlers across every cached base and
 * module ApiService instance (including split microservices such as IDENTITY),
 * and ensures all subsequently constructed instances receive the same handlers.
 */
export function configureApiAuthHandlers(handlers: {
  onRefresh: () => Promise<string | null>;
  onLogout: () => void;
}): void {
  activeRefreshHandler = handlers.onRefresh;
  activeLogoutHandler = handlers.onLogout;

  const seen = new Set<IApiService>();
  for (const service of instanceCache.values()) {
    if (!seen.has(service)) {
      seen.add(service);
      service.setRefreshHandler(handlers.onRefresh);
      service.setLogoutHandler(handlers.onLogout);
    }
  }
}

/**
 * Broadcasts tenant context changes across every cached module and base
 * ApiService instance, and retains the active tenant ID so lazily constructed
 * module services initialize with the matching X-Tenant-Context header.
 */
type TenantContextChangeListener = (
  tenantId: string | null,
  previousTenantId: string | null | undefined,
) => void;

const tenantContextChangeListeners = new Set<TenantContextChangeListener>();

/**
 * Subscribe to synchronous tenant context transitions emitted by {@link broadcastTenantContext}.
 */
export function subscribeTenantContextChange(listener: TenantContextChangeListener): () => void {
  tenantContextChangeListeners.add(listener);
  return () => {
    tenantContextChangeListeners.delete(listener);
  };
}

export function broadcastTenantContext(tenantId: string | null): void {
  registerTenantContextBroadcaster(broadcastTenantContext);
  const previousTenantId = activeBroadcastTenantId;
  activeBroadcastTenantId = tenantId;
  const seen = new Set<IApiService>();
  for (const service of instanceCache.values()) {
    if (!seen.has(service)) {
      seen.add(service);
      service.setTenantContext(tenantId);
    }
  }
  if (previousTenantId !== tenantId) {
    for (const listener of tenantContextChangeListeners) {
      listener(tenantId, previousTenantId);
    }
  }
}

/**
 * Returns the active tenant drilldown context ID for out-of-band keepalive requests.
 */
export function getActiveTenantContextId(): string | null {
  if (activeBroadcastTenantId !== undefined) {
    return activeBroadcastTenantId;
  }
  if (typeof window !== "undefined") {
    try {
      const saved = sessionStorage.getItem(STORAGE_KEYS.tenant_context);
      if (saved) {
        const parsed = JSON.parse(saved) as { id?: unknown };
        if (typeof parsed?.id === "string" && parsed.id) {
          return parsed.id;
        }
      }
    } catch {
      // Ignore parse errors
    }
  }
  return null;
}

/**
 * Reset cached factory instances and broadcast state (for deterministic unit tests).
 */
export function clearApiServiceCache(): void {
  instanceCache.clear();
  activeBroadcastTenantId = undefined;
  activeRefreshHandler = null;
  activeLogoutHandler = null;
}

/**
 * Get an ApiService instance for a specific module.
 *
 * @param moduleKey - Module identifier in UPPER_SNAKE_CASE (e.g., "PRODUCTS").
 *                    Must match a key in ENV_MAP above.
 * @returns Cached IApiService scoped to the correct base URL.
 *
 * @example
 * // Monolith — all resolve to NEXT_PUBLIC_API_URL
 * getModuleApiService()            // base
 * getModuleApiService("PRODUCTS")  // same base (no NEXT_PUBLIC_PRODUCTS_API_URL set)
 *
 * @example
 * // Microservice — NEXT_PUBLIC_PRODUCTS_API_URL=http://localhost:5010/api
 * getModuleApiService("PRODUCTS")  // → http://localhost:5010/api
 */
export function getModuleApiService(moduleKey?: string): IApiService {
  if (!moduleKey) {
    if (!instanceCache.has(BASE_KEY)) {
      instanceCache.set(BASE_KEY, createApiService(BASE_URL));
    }
    return instanceCache.get(BASE_KEY)!;
  }

  if (!instanceCache.has(moduleKey)) {
    // Look up from the static ENV_MAP (Next.js requires static literals)
    const rawUrl = ENV_MAP[moduleKey];
    const moduleUrl = rawUrl?.trim() || BASE_URL;

    // If module URL equals base URL, reuse the base instance to save memory
    if (moduleUrl === BASE_URL) {
      if (!instanceCache.has(BASE_KEY)) {
        instanceCache.set(BASE_KEY, createApiService(BASE_URL));
      }
      instanceCache.set(moduleKey, instanceCache.get(BASE_KEY)!);
    } else {
      instanceCache.set(moduleKey, createApiService(moduleUrl));
    }
  }

  return instanceCache.get(moduleKey)!;
}

/**
 * Get the base (non-module) ApiService instance.
 * Shorthand for getModuleApiService() with no arguments.
 */
export function getBaseApiService(): IApiService {
  return getModuleApiService();
}
