import { qk } from "@core/common/query-keys";
import { describe, expect, it } from "vitest";
import { AUTH_CORE_ENDPOINTS } from "../../shared/auth/core/data/services/auth-core.endpoints";
import { IDENTITY_ENDPOINTS } from "@core/config/api-endpoints/identity.endpoints";
import { IDENTITY_PERMISSIONS } from "./permission-constants";
import { PAGE_PERMISSIONS } from "@core/common/types/permissions";
import { readRelayCookie, RELAY_COOKIE_PROD } from "@core/services/session-relay-cookies";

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
    expect(IDENTITY_ENDPOINTS.ADMINS.LIST).toBe("/v1/users");
    expect(IDENTITY_ENDPOINTS.ADMINS.REMOVE_ROLE("u", "r")).toBe("/v1/users/u/roles/r");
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

  it("refuses the pre-cutover customer cookie before dispatching to the operational endpoint", () => {
    const request = new Request("https://club.example.test/", {
      headers: { cookie: RELAY_COOKIE_PROD + "=user%7Cstale" },
    });
    expect(readRelayCookie(request, true)).toBeNull();
  });
});
