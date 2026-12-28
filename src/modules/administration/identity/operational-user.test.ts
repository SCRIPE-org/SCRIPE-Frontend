import { qk } from "@core/common/query-keys";
import { describe, expect, it, vi } from "vitest";
import { AUTH_CORE_ENDPOINTS } from "../../shared/auth/core/data/services/auth-core.endpoints";
import { IDENTITY_ENDPOINTS } from "@core/config/api-endpoints/identity.endpoints";
import { IDENTITY_PERMISSIONS } from "./permission-constants";
import { PAGE_PERMISSIONS } from "@core/common/types/permissions";
import {
  LEGACY_RELAY_COOKIE_PROD,
  readRelayCookie,
  RELAY_COOKIE_PROD,
} from "@core/services/session-relay-cookies";
import {
  getActivePrincipalKey,
  readPersistedAppPrincipalKey,
  setActivePrincipalKey,
} from "@core/common/active-principal";

describe("operational user contracts", () => {
  it("keeps operational sign-in and rotation separate from customer accounts", () => {
    expect(AUTH_CORE_ENDPOINTS.LOGIN).toBe("/v1/auth/user/login");
    expect(AUTH_CORE_ENDPOINTS.REFRESH).toBe("/v1/auth/user/refresh");
    expect(AUTH_CORE_ENDPOINTS.LOGOUT).toBe("/v1/auth/user/logout");
    expect(AUTH_CORE_ENDPOINTS.TWO_FA.VERIFY).toBe("/v1/auth/user/2fa/verify");
    expect(AUTH_CORE_ENDPOINTS.TWO_FA.CUSTOMER_ACCOUNT_VERIFY).toBe(
      "/v1/auth/customer-account/2fa/verify",
    );
    expect(AUTH_CORE_ENDPOINTS.CUSTOMER_ACCOUNT_REFRESH).toBe("/v1/auth/customer-account/refresh");
  });

  it("isolates operational queries from legacy and current customer caches", () => {
    expect(qk.users.all).toEqual(["operational-users"]);
    expect(qk.users.roles("abc")).toEqual(["operational-users", "roles", "abc"]);
    expect(qk.users.all).not.toEqual(qk.customerAccounts.all);
  });

  it("binds the user page and API to the operational grant", () => {
    expect(IDENTITY_ENDPOINTS.USERS.LIST).toBe("/v1/users");
    expect(IDENTITY_ENDPOINTS.USERS.REMOVE_ROLE("u", "r")).toBe("/v1/users/u/roles/r");
    expect(PAGE_PERMISSIONS["/users"]).toEqual(["users.view"]);
    expect(PAGE_PERMISSIONS["/customer-accounts"]).not.toContain("users.view");
    expect(
      Object.values(IDENTITY_PERMISSIONS)
        .filter((p) => p.startsWith("users."))
        .sort(),
    ).toEqual(
      [
        "view",
        "view_details",
        "create",
        "update",
        "delete",
        "assign_roles",
        "reset_password",
        "bulk_activate",
        "bulk_deactivate",
        "bulk_delete",
        "impersonate",
        "transfer",
        "import",
        "export",
      ]
        .map((p) => "users." + p)
        .sort(),
    );
  });

  it("refuses v1 and unsupported principal cookies and accepts only v2 user/customer_account cookies", () => {
    for (const cookie of [
      `${LEGACY_RELAY_COOKIE_PROD}=user%7Cstale`,
      `${LEGACY_RELAY_COOKIE_PROD}=customer_account%7Cstale`,
      `${RELAY_COOKIE_PROD}=retired%7Cstale`,
    ]) {
      const request = new Request("https://club.example.test/", { headers: { cookie } });
      expect(readRelayCookie(request, true)).toBeNull();
    }
    const valid = new Request("https://club.example.test/", {
      headers: { cookie: `${RELAY_COOKIE_PROD}=user%7Cfresh-token` },
    });
    expect(readRelayCookie(valid, true)).toEqual({
      principalType: "user",
      refreshToken: "fresh-token",
    });
  });

  it("rejects unversioned active-principal keys and v1 app-storage auth state", () => {
    for (const legacyKey of [
      "user:t1:u1",
      "retired:t1:u1",
      "customer_account:t1:u1",
      "v2:retired:t1:u1",
    ]) {
      setActivePrincipalKey(legacyKey);
      expect(getActivePrincipalKey()).toBeNull();
    }
    setActivePrincipalKey("v2:user:t1:u1");
    expect(getActivePrincipalKey()).toBe("v2:user:t1:u1");
    setActivePrincipalKey(null);

    vi.mocked(window.localStorage.getItem).mockReturnValueOnce(
      JSON.stringify({
        version: 1,
        state: { isAuthenticated: true, principalType: "user", user: { id: "u1", tenantId: "t1" } },
      }),
    );
    expect(readPersistedAppPrincipalKey()).toBeNull();

    vi.mocked(window.localStorage.getItem).mockReturnValueOnce(
      JSON.stringify({
        version: 2,
        state: { isAuthenticated: true, principalType: "user", user: { id: "u1", tenantId: "t1" } },
      }),
    );
    expect(readPersistedAppPrincipalKey()).toBe("v2:user:t1:u1");
  });
});
