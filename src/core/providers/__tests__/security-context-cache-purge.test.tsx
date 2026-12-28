import { QueryClient } from "@tanstack/react-query";
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import {
  ensureContextCacheIsolation,
  getContextCacheEpoch,
  performUnifiedContextPurge,
} from "@core/cache";
import { secureTokenService } from "@core/common/secure-token-service";
import { CONTEXT_PREFERENCE_STORAGE_KEYS, STORAGE_KEYS } from "@core/config/storage-keys";
import { useAppStore } from "@core/store/useAppStore";
import { useCurrencyPreference } from "@core/store/useCurrencyPreference";
import { useNavigationStore } from "@core/navigation/store/useNavigationStore";
import { useCrmWorkflowsStore } from "@modules/crm/workflows/src/presentation/stores/useCrmWorkflowsStore";
import { SessionPrincipal } from "@modules/auth/core/domain/entities/SessionPrincipal";

function makeJwtWithTenant(tenantId?: string | null): string {
  const header = btoa(JSON.stringify({ alg: "HS256", typ: "JWT" }))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/g, "");
  const payload = btoa(JSON.stringify(tenantId ? { sub: "u-1", tenantId } : { sub: "u-1" }))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/g, "");
  return `${header}.${payload}.sig`;
}

function createStorageShim(): Storage {
  const map = new Map<string, string>();
  return {
    get length() {
      return map.size;
    },
    clear: () => map.clear(),
    getItem: (k: string) => (map.has(k) ? map.get(k)! : null),
    key: (i: number) => Array.from(map.keys())[i] ?? null,
    removeItem: (k: string) => {
      map.delete(k);
    },
    setItem: (k: string, v: string) => {
      map.set(k, String(v));
    },
  };
}

const origLS = Object.getOwnPropertyDescriptor(window, "localStorage");
const origSS = Object.getOwnPropertyDescriptor(window, "sessionStorage");

describe("SEC-FE-05 unified context purge, Zustand store reset & F-SEC-006 storage sweep", () => {
  beforeEach(() => {
    Object.defineProperty(window, "localStorage", {
      value: createStorageShim(),
      configurable: true,
    });
    Object.defineProperty(window, "sessionStorage", {
      value: createStorageShim(),
      configurable: true,
    });
    useAppStore.setState({
      user: new SessionPrincipal({
        principalType: "user",
        id: "u-1",
        username: "alice",
        firstName: "Alice",
        lastName: "User",
        phoneNumber: "+1000000000",
        userTypeName: "User",
        tenantId: "tenant-alpha",
      }),
      isAuthenticated: true,
      permissions: ["System.Audit.Read", "CRM.Deals.Export"],
      roles: [
        {
          roleId: "r-user",
          roleName: "Tenant User",
          roleCode: "TENANT_USER",
          inheritedPermissions: [],
        },
      ],
      restrictedFields: {},
      _hasHydrated: true,
    });
  });

  afterAll(() => {
    if (origLS) Object.defineProperty(window, "localStorage", origLS);
    if (origSS) Object.defineProperty(window, "sessionStorage", origSS);
  });

  it.each([
    ["user", "customer_account"],
    ["customer_account", "user"],
  ] as const)("isolates the same ID from %s to %s when only the family changes", (from, to) => {
    useAppStore.setState({ principalType: from });
    const client = new QueryClient();
    const cleanup = ensureContextCacheIsolation(client);
    try {
      const epoch = getContextCacheEpoch();
      client.setQueryData(["private"], "prior record");
      client.setQueryData(["public", "catalog"], "shared");
      useAppStore.setState({
        user: new SessionPrincipal({ ...useAppStore.getState().user!, id: "refreshed-ciphertext" }),
      });
      expect(getContextCacheEpoch()).toBe(epoch);
      expect(client.getQueryData(["private"])).toBe("prior record");
      useAppStore.setState({ principalType: to });
      expect(getContextCacheEpoch()).toBeGreaterThan(epoch);
      expect(client.getQueryData(["private"])).toBeUndefined();
      expect(client.getQueryData(["public", "catalog"])).toBe("shared");
    } finally {
      cleanup();
      client.clear();
    }
  });

  it("purges React Query, Zustand stores, and all F-SEC-006 preference keys while keeping pre-auth signup state", () => {
    const queryClient = new QueryClient();
    queryClient.setQueryData(["crm", "leads", "t:tenant-alpha"], { items: ["secret-a"] });
    useCurrencyPreference.getState().setDisplayCurrency("SAR", "always");
    useCurrencyPreference.getState().setRates({ SAR: 3.75 }, "USD");
    useNavigationStore.setState({ routesLoaded: true, allRoutes: new Set(["/crm/leads"]) });

    for (const key of CONTEXT_PREFERENCE_STORAGE_KEYS) {
      window.localStorage.setItem(key, "stale-tenant-pref");
      window.sessionStorage.setItem(key, "stale-session-pref");
    }
    window.localStorage.setItem("scr_pref_custom_layout", "stale");
    window.localStorage.setItem("scr_dash_widget_pos", "stale");
    window.sessionStorage.setItem(STORAGE_KEYS.SIGNUP_WIZARD, '{"step":3}');
    window.sessionStorage.setItem(STORAGE_KEYS.SIGNUP_REF, "ref-123");
    window.sessionStorage.setItem(STORAGE_KEYS.SIGNUP_CHECKOUT_SESSION, "cs_live_123");
    window.localStorage.setItem(STORAGE_KEYS.PENDING_SETTINGS_FLUSH, '{"envelope":"bound"}');

    const logoutEvents: Event[] = [];
    const onLogout = (e: Event) => logoutEvents.push(e);
    window.addEventListener("scripe:auth-logout", onLogout);

    const epochBefore = getContextCacheEpoch();
    performUnifiedContextPurge(queryClient, "tenant-switch", {
      clearStoresAndPreferences: true,
      preservePublicQueries: false,
    });

    expect(getContextCacheEpoch()).toBeGreaterThan(epochBefore);
    expect(queryClient.getQueryCache().getAll()).toHaveLength(0);
    expect(useCurrencyPreference.getState().displayCurrency).toBe("USD");
    expect(useCurrencyPreference.getState().displayMode).toBe("native");
    expect(useCurrencyPreference.getState().exchangeRates).toBeNull();
    expect(useNavigationStore.getState().routesLoaded).toBe(false);
    expect(useNavigationStore.getState().allRoutes.size).toBe(0);

    for (const key of CONTEXT_PREFERENCE_STORAGE_KEYS) {
      expect(window.localStorage.getItem(key)).toBeNull();
      expect(window.sessionStorage.getItem(key)).toBeNull();
    }
    expect(window.localStorage.getItem("scr_pref_custom_layout")).toBeNull();
    expect(window.localStorage.getItem("scr_dash_widget_pos")).toBeNull();
    expect(window.sessionStorage.getItem(STORAGE_KEYS.SIGNUP_WIZARD)).toBe('{"step":3}');
    expect(window.sessionStorage.getItem(STORAGE_KEYS.SIGNUP_REF)).toBe("ref-123");
    expect(window.sessionStorage.getItem(STORAGE_KEYS.SIGNUP_CHECKOUT_SESSION)).toBe("cs_live_123");
    expect(window.localStorage.getItem(STORAGE_KEYS.PENDING_SETTINGS_FLUSH)).toBe(
      '{"envelope":"bound"}',
    );
    expect(logoutEvents).toHaveLength(0);

    useAppStore.getState().logout();
    expect(logoutEvents).toHaveLength(1);
    window.removeEventListener("scripe:auth-logout", onLogout);
  });

  it("ignores rotating encrypted user.tenantId ciphertexts on same-tenant refresh while purging real tenant switches", () => {
    const queryClient = new QueryClient();
    const tenantGuidA = "11111111-1111-1111-1111-111111111111";
    const tenantGuidB = "22222222-2222-2222-2222-222222222222";
    secureTokenService.setAccessToken(makeJwtWithTenant(tenantGuidA));
    useAppStore.setState({
      tenantCode: "AHLY",
      user: new SessionPrincipal({
        principalType: "user",
        id: "enc-user-1",
        username: "alice",
        firstName: "Alice",
        lastName: "User",
        phoneNumber: "+1000000000",
        userTypeName: "User",
        tenantId: "enc-tenant-ciphertext-v1",
      }),
    });

    const cleanup = ensureContextCacheIsolation(queryClient);
    try {
      queryClient.setQueryData(["crm", "leads", "t:a"], { items: ["keep"] });
      window.localStorage.setItem("scr_pref_layout", "compact");
      const epochBefore = getContextCacheEpoch();

      // Periodic /auth/user/principal refresh rotates AES-GCM ciphertext for the SAME tenant
      useAppStore.setState({
        user: new SessionPrincipal({
          principalType: "user",
          id: "enc-user-2",
          username: "alice",
          firstName: "Alice",
          lastName: "User",
          phoneNumber: "+1000000000",
          userTypeName: "User",
          tenantId: "enc-tenant-ciphertext-v2",
        }),
      });

      expect(getContextCacheEpoch()).toBe(epochBefore);
      expect(queryClient.getQueryData(["crm", "leads", "t:a"])).toEqual({ items: ["keep"] });
      expect(window.localStorage.getItem("scr_pref_layout")).toBe("compact");

      // Genuine tenant change reflected in the new JWT triggers a full tenant-switch purge
      secureTokenService.setAccessToken(makeJwtWithTenant(tenantGuidB));
      useAppStore.setState({
        tenantCode: "ZAMALEK",
        user: new SessionPrincipal({
          principalType: "user",
          id: "enc-user-3",
          username: "alice",
          firstName: "Alice",
          lastName: "User",
          phoneNumber: "+1000000000",
          userTypeName: "User",
          tenantId: "enc-tenant-ciphertext-b",
        }),
      });

      expect(getContextCacheEpoch()).toBeGreaterThan(epochBefore);
      expect(queryClient.getQueryData(["crm", "leads", "t:a"])).toBeUndefined();
      expect(window.localStorage.getItem("scr_pref_layout")).toBeNull();
    } finally {
      cleanup();
      secureTokenService.clearTokens();
    }
  });

  it("resets registered transition stores (e.g., CRM workflows) on role downgrade while keeping user preferences", () => {
    const queryClient = new QueryClient();
    secureTokenService.clearTokens();
    const cleanup = ensureContextCacheIsolation(queryClient);
    try {
      useCrmWorkflowsStore.setState({ activeDealWorkflowId: "wf-hydrated-tenant-custom" });
      window.localStorage.setItem("scr_pref_density", "compact");

      // Additive permission refresh (not a downgrade) keeps both workflow definitions and preferences
      useAppStore.setState({
        permissions: ["System.Audit.Read", "CRM.Deals.Export", "CRM.Deals.Write"],
      });
      expect(useCrmWorkflowsStore.getState().activeDealWorkflowId).toBe(
        "wf-hydrated-tenant-custom",
      );
      expect(window.localStorage.getItem("scr_pref_density")).toBe("compact");

      // Role / permission downgrade runs transition store resets WITHOUT sweeping preferences
      useAppStore.setState({
        permissions: ["System.Audit.Read"],
      });
      expect(useCrmWorkflowsStore.getState().activeDealWorkflowId).toBe("wf-deal-default");
      expect(window.localStorage.getItem("scr_pref_density")).toBe("compact");
    } finally {
      cleanup();
      useCrmWorkflowsStore.getState().resetWorkflows();
    }
  });
});
