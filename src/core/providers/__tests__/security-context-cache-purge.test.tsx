import { QueryClient } from "@tanstack/react-query";
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { getContextCacheEpoch, performUnifiedContextPurge } from "@core/cache";
import { CONTEXT_PREFERENCE_STORAGE_KEYS, STORAGE_KEYS } from "@core/config/storage-keys";
import { useAppStore } from "@core/store/useAppStore";
import { useCurrencyPreference } from "@core/store/useCurrencyPreference";
import { useNavigationStore } from "@core/navigation/store/useNavigationStore";
import { useDashboardBuilderStore } from "@/modules/analytics/monitoring/dashboard/src/presentation/viewmodels/useDashboardBuilderStore";
import { useDashboardThemeStore } from "@/modules/analytics/monitoring/dashboard/src/presentation/hooks/useDashboardThemeStore";
import { User } from "@modules/auth/core/domain/entities/User";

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
      user: new User({
        id: "u-1",
        username: "alice",
        firstName: "Alice",
        lastName: "Admin",
        phoneNumber: "+1000000000",
        adminTypeName: "Admin",
        tenantId: "tenant-alpha",
      }),
      isAuthenticated: true,
      permissions: ["System.Audit.Read", "CRM.Deals.Export"],
      roles: [
        {
          roleId: "r-admin",
          roleName: "Tenant Admin",
          roleCode: "TENANT_ADMIN",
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

  it("purges React Query, Zustand stores, and all F-SEC-006 preference keys while keeping pre-auth signup state", () => {
    const queryClient = new QueryClient();
    queryClient.setQueryData(["crm", "leads", "t:tenant-alpha"], { items: ["secret-a"] });
    useCurrencyPreference.getState().setDisplayCurrency("SAR", "always");
    useCurrencyPreference.getState().setRates({ SAR: 3.75 }, "USD");
    useDashboardBuilderStore.getState().addWidget("statsCard");
    useDashboardThemeStore.getState().setIsStudioOpen(true);
    useDashboardThemeStore.getState().updateDraft("theme", "dark");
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
    expect(useDashboardBuilderStore.getState()._past).toHaveLength(0);
    expect(useDashboardBuilderStore.getState()._future).toHaveLength(0);
    expect(useDashboardBuilderStore.getState().canUndo).toBe(false);
    expect(useDashboardThemeStore.getState().isStudioOpen).toBe(false);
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
});
