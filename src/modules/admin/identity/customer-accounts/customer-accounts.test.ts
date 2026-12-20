import { describe, expect, it } from "vitest";
import { PAGE_PERMISSIONS } from "@core/common/types/permissions";
import { qk } from "@core/common/query-keys";
import { formatActivePrincipalKey } from "@core/common/active-principal";
import { CUSTOMER_ACCOUNTS_ENDPOINTS } from "./src/data/services/customer-accounts.endpoints";
import { en, ar } from "./locales";

describe("Customer account namespace", () => {
  it("uses the customer route and permissions independently of operational administrators", () => {
    expect(PAGE_PERMISSIONS["/customer-accounts"]).toContain("customer-accounts.view");
    expect(PAGE_PERMISSIONS["/admins"]).toContain("admins.view");
    expect(CUSTOMER_ACCOUNTS_ENDPOINTS.LIST).toMatch(/\/customer-accounts$/);
    expect(CUSTOMER_ACCOUNTS_ENDPOINTS.UNLOCK("abc")).toMatch(/\/customer-accounts\/abc\/unlock$/);
    expect(qk.customerAccounts.all).not.toEqual(qk.admins.all);
    expect(Object.keys(ar.customerAccounts).sort()).toEqual(
      Object.keys(en.customerAccounts).sort(),
    );
  });

  it("isolates identical tenant and subject IDs by principal and rejects legacy selectors", () => {
    const scope = { tenantId: "tenant", principalId: "same-id" };
    expect(formatActivePrincipalKey({ ...scope, principalType: "customer_account" })).toBe(
      "customer_account:tenant:same-id",
    );
    expect(formatActivePrincipalKey({ ...scope, principalType: "admin" })).toBe(
      "admin:tenant:same-id",
    );
    expect(formatActivePrincipalKey({ ...scope, principalType: "user" })).toBeNull();
  });
});
