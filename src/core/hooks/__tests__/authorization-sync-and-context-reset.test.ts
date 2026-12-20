import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { QueryClient } from "@tanstack/react-query";
import type { IApiService } from "@core/interfaces/api.interface";
import { invalidateAuthorizationCaches } from "../use-authorization-sync";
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
