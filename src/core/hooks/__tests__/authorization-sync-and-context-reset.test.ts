import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { QueryClient } from "@tanstack/react-query";
import type { IApiService } from "@core/interfaces/api.interface";
import {
  invalidateAuthorizationCaches,
  syncCurrentSessionAuthorization,
} from "../use-authorization-sync";
import { useAppStore } from "@core/store/useAppStore";
import { advanceContextCacheEpoch } from "@core/cache/context-epoch-fence";
import { recordRefreshSuccess } from "@core/auth/session-refresh-coordinator";
import type { SessionProfile } from "@core/common/types/session-profile.types";
import {
  getBaseApiService,
  getModuleApiService,
  broadcastTenantContext,
  clearApiServiceCache,
} from "@core/services/api-factory";
import {
  subscribeTenantContextRejected,
  resetTenantContextBusForTests,
} from "@core/services/tenant-context-reset";
import { STORAGE_KEYS } from "@core/config/storage-keys";
import { useNavigationStore } from "@core/navigation/store/useNavigationStore";
import { ERROR_CODES } from "@core/common/error-handler";

describe("principal refresh ownership", () => {
  const account: SessionProfile = {
    id: "operator-1",
    username: "operator",
    firstName: "Test",
    lastName: "User",
    phoneNumber: "",
    userTypeName: "User",
    fullName: "Test User",
    displayName: "Test User",
    principalType: "user",
    isOperationalUser: true,
    tenantId: "A",
    permissions: ["initial"],
  };

  beforeEach(() => {
    useAppStore.getState().setAuth(account, ["initial"], [], false, "user");
  });

  afterEach(() => {
    useAppStore.getState().logout();
    vi.restoreAllMocks();
  });

  function pendingRefresh(targetTenantId = "A") {
    const request = Promise.withResolvers<SessionProfile>();
    const refreshNavigation = vi.fn();
    const settled = syncCurrentSessionAuthorization({
      authRepository: { getCurrentPrincipal: () => request.promise },
      targetTenantId,
      forcePrincipalFetch: true,
      refreshNavigation,
    });
    return { ...request, settled, refreshNavigation };
  }

  it("ignores both earlier requests on A to B to A before the latest A returns", async () => {
    const first = pendingRefresh();
    const middle = pendingRefresh("B");
    const latest = pendingRefresh();
    first.resolve({ ...account, permissions: ["stale"] });
    middle.reject({ status: 401 });
    await Promise.all([first.settled, middle.settled]);
    expect(useAppStore.getState().permissions).toEqual(["initial"]);
    expect(first.refreshNavigation).not.toHaveBeenCalled();
    expect(middle.refreshNavigation).not.toHaveBeenCalled();

    latest.resolve({ ...account, id: "rotated-id", permissions: [] });
    await latest.settled;
    expect(useAppStore.getState().user?.id).toBe("rotated-id");
    expect(useAppStore.getState().permissions).toEqual([]);
    expect(latest.refreshNavigation).toHaveBeenCalledTimes(1);
  });

  it("does not restore a signed-out account or its navigation", async () => {
    const request = pendingRefresh();
    useAppStore.getState().logout();
    request.resolve(account);
    await request.settled;
    expect(useAppStore.getState().isAuthenticated).toBe(false);
    expect(request.refreshNavigation).not.toHaveBeenCalled();
  });

  it("ignores revocation from the previous login even when the actor is unchanged", async () => {
    const request = pendingRefresh();
    recordRefreshSuccess();
    request.reject({ status: 401 });
    await request.settled;
    expect(useAppStore.getState().isAuthenticated).toBe(true);
    expect(request.refreshNavigation).not.toHaveBeenCalled();
  });

  it("drops a stale denial after the context epoch changes", async () => {
    const request = pendingRefresh();
    advanceContextCacheEpoch();
    request.reject({ status: 403 });
    await request.settled;
    expect(useAppStore.getState().isAuthenticated).toBe(true);
    expect(request.refreshNavigation).not.toHaveBeenCalled();
  });

  it("does not replace a customer account holding the same ID", async () => {
    const request = pendingRefresh();
    useAppStore.getState().setAuth(
      {
        ...account,
        principalType: "customer_account",
        isOperationalUser: false,
        permissions: [],
        roles: [],
        tenantId: "tenant-1",
      },
      [],
      [],
      true,
      "customer_account",
    );
    request.resolve(account);
    await request.settled;
    expect(useAppStore.getState()).toMatchObject({
      principalType: "customer_account",
      user: { id: account.id, isOperationalUser: false },
      permissions: [],
      roles: [],
    });
    expect(request.refreshNavigation).not.toHaveBeenCalled();
  });

  it("still applies an active denial after a profile update creates a new user object", async () => {
    const request = pendingRefresh();
    useAppStore.getState().setAuth({ ...account, displayName: "Updated" }, ["initial"], []);
    request.reject({ status: 403 });
    await request.settled;
    expect(useAppStore.getState().isAuthenticated).toBe(false);
    expect(request.refreshNavigation).not.toHaveBeenCalled();
  });

  it("drops a response after another actor takes over in the same workspace", async () => {
    const request = pendingRefresh();
    useAppStore
      .getState()
      .setAuth({ ...account, id: "operator-2", username: "second" }, ["other"], []);
    request.resolve(account);
    await request.settled;
    expect(useAppStore.getState().permissions).toEqual(["other"]);
    expect(request.refreshNavigation).not.toHaveBeenCalled();
  });

  it.each([401, 403])("still revokes the active session on %s", async (status) => {
    const request = pendingRefresh();
    request.reject({ response: { status } });
    await request.settled;
    expect(useAppStore.getState().isAuthenticated).toBe(false);
    expect(request.refreshNavigation).not.toHaveBeenCalled();
  });
});

function readTenantContext(service: IApiService): string | null {
  return (service as unknown as { getTenantContext: () => string | null }).getTenantContext();
}

describe("ORG-NART-14 authorization sync & 403 tenant context reset", () => {
  beforeEach(() => {
    sessionStorage.clear();
    localStorage.clear();
    clearApiServiceCache();
    resetTenantContextBusForTests();
    useNavigationStore.getState().reset();
  });

  afterEach(() => {
    sessionStorage.clear();
    localStorage.clear();
    clearApiServiceCache();
    resetTenantContextBusForTests();
    vi.restoreAllMocks();
  });

  it("invalidates canonical ['sovereign-account'] and ['profile'] caches instead of stale account keys", () => {
    const queryClient = new QueryClient();
    const invalidateSpy = vi.spyOn(queryClient, "invalidateQueries");

    invalidateAuthorizationCaches(queryClient, { tenantId: "enc-tenant-1" });

    const invalidatedKeys = invalidateSpy.mock.calls.map((c) => c[0]?.queryKey);
    expect(invalidatedKeys).toContainEqual(["sovereign-account"]);
    expect(invalidatedKeys).toContainEqual(["profile"]);
    expect(invalidatedKeys).toContainEqual(["tenant", "enc-tenant-1"]);
    expect(invalidatedKeys).not.toContainEqual(["account", "context"]);
    expect(invalidatedKeys).not.toContainEqual(["account", "dossier"]);
  });

  it.each(["TENANT_CONTEXT_FORBIDDEN", "TENANT_CONTEXT_INVALID", "TENANT_CONTEXT_OUT_OF_SCOPE"])(
    "clears all module ApiService instances, storage, nav store, and notifies listeners on 403 %s",
    async (errorCode) => {
      const baseService = getBaseApiService();
      const financeService = getModuleApiService("FINANCE");
      const listener = vi.fn();
      const unsubscribe = subscribeTenantContextRejected(listener);

      broadcastTenantContext("enc-stale-tenant");
      expect(readTenantContext(baseService)).toBe("enc-stale-tenant");
      expect(readTenantContext(financeService)).toBe("enc-stale-tenant");

      const removeItemSpy = vi.spyOn(localStorage, "removeItem");
      sessionStorage.setItem(
        STORAGE_KEYS.tenant_context,
        JSON.stringify({ id: "enc-stale-tenant", name: "Stale" }),
      );
      sessionStorage.setItem(
        "scr_tenant_breadcrumbs",
        JSON.stringify([{ id: "enc-stale-tenant", name: "Stale" }]),
      );
      sessionStorage.setItem(STORAGE_KEYS.lastAuthRefresh, "1700000000");
      useNavigationStore.setState({
        allRoutes: new Set(["/crm/leads"]),
        allRoutesSorted: ["/crm/leads"],
        routesLoaded: true,
        routesContextKey: "tenant:enc-stale-tenant",
      });

      const responseHandlers = (
        financeService as unknown as {
          axiosInstance: {
            interceptors: {
              response: { handlers: Array<{ rejected: (err: unknown) => Promise<never> }> };
            };
          };
        }
      ).axiosInstance.interceptors.response.handlers[0];

      await expect(
        responseHandlers.rejected({
          response: {
            status: 403,
            data: { error: errorCode, message: "Rejected tenant context." },
          },
          config: { url: "/v1/finance/customer-invoices", headers: {} },
        }),
      ).rejects.toThrow("Rejected tenant context.");

      expect(readTenantContext(financeService)).toBeNull();
      expect(readTenantContext(baseService)).toBeNull();
      expect(sessionStorage.getItem(STORAGE_KEYS.tenant_context)).toBeNull();
      expect(sessionStorage.getItem("scr_tenant_breadcrumbs")).toBeNull();
      expect(sessionStorage.getItem(STORAGE_KEYS.lastAuthRefresh)).toBeNull();
      expect(removeItemSpy).toHaveBeenCalledWith(STORAGE_KEYS.NAV_STORE);
      expect(useNavigationStore.getState().routesLoaded).toBe(false);
      expect(useNavigationStore.getState().allRoutesSorted).toEqual([]);
      expect(listener).toHaveBeenCalledTimes(1);

      unsubscribe();
    },
  );

  it("also triggers tenant context reset across instances on 403 TENANT_ISOLATION_VIOLATION", async () => {
    const baseService = getBaseApiService();
    const venueService = getModuleApiService("VENUE");
    const listener = vi.fn();
    const unsubscribe = subscribeTenantContextRejected(listener);

    broadcastTenantContext("enc-foreign-tenant");
    sessionStorage.setItem(
      STORAGE_KEYS.tenant_context,
      JSON.stringify({ id: "enc-foreign-tenant" }),
    );

    const responseHandlers = (
      venueService as unknown as {
        axiosInstance: {
          interceptors: {
            response: { handlers: Array<{ rejected: (err: unknown) => Promise<never> }> };
          };
        };
      }
    ).axiosInstance.interceptors.response.handlers[0];

    await expect(
      responseHandlers.rejected({
        response: {
          status: 403,
          data: { statusCode: 403, errorCode: ERROR_CODES.TENANT_ISOLATION_VIOLATION },
        },
        config: { url: "/v1/venue/facilities", headers: {} },
      }),
    ).rejects.toThrow();

    expect(readTenantContext(venueService)).toBeNull();
    expect(readTenantContext(baseService)).toBeNull();
    expect(sessionStorage.getItem(STORAGE_KEYS.tenant_context)).toBeNull();
    expect(listener).toHaveBeenCalledTimes(1);

    unsubscribe();
  });
});
