import { describe, expect, it, vi } from "vitest";
import type { IApiService } from "@core/interfaces/api.interface";
import { CustomerAccountsService } from "./src/data/services/CustomerAccountsService";
import { PAGE_PERMISSIONS } from "@core/common/types/permissions";
import { qk } from "@core/common/query-keys";
import { formatActivePrincipalKey } from "@core/common/active-principal";
import { CUSTOMER_ACCOUNTS_ENDPOINTS } from "./src/data/services/customer-accounts.endpoints";
import { en, ar } from "./locales";

describe("Customer account namespace", () => {
  it("uses the customer route and permissions independently of operational administrators", () => {
    expect(PAGE_PERMISSIONS["/customer-accounts"]).toContain("customer-accounts.view");
    expect(PAGE_PERMISSIONS["/users"]).toContain("users.view");
    expect(CUSTOMER_ACCOUNTS_ENDPOINTS.LIST).toMatch(/\/customer-accounts$/);
    expect(CUSTOMER_ACCOUNTS_ENDPOINTS.UNLOCK("abc")).toMatch(/\/customer-accounts\/abc\/unlock$/);
    expect(qk.customerAccounts.all).not.toEqual(qk.users.all);
    expect(Object.keys(ar.customerAccounts).sort()).toEqual(
      Object.keys(en.customerAccounts).sort(),
    );
  });

  it("sends customer management requests to the customer account controller", async () => {
    const api = { get: vi.fn(), put: vi.fn(), delete: vi.fn(), patch: vi.fn(), post: vi.fn() };
    const service = new CustomerAccountsService(api as unknown as IApiService);
    const root = "/v1/customer-accounts";
    const changes = { firstName: "Mina" };
    const ids = ["a", "b"];

    await service.getAll({ page: 2 });
    await service.getById("a");
    await service.update("a", changes);
    await service.delete("a");
    await service.setActive("a", false);
    await service.unlock("a");
    await service.bulkActivate(ids);
    await service.bulkDeactivate(ids);
    await service.bulkDelete(ids);

    expect(api.get.mock.calls).toEqual([[`${root}?page=2`], [`${root}/a`]]);
    expect(api.put.mock.calls).toEqual([[`${root}/a`, changes]]);
    expect(api.delete.mock.calls).toEqual([[`${root}/a`]]);
    expect(api.patch.mock.calls).toEqual([[`${root}/a/active`, false]]);
    expect(api.post.mock.calls).toEqual([
      [`${root}/a/unlock`, {}],
      [`${root}/bulk/activate`, ids],
      [`${root}/bulk/deactivate`, ids],
      [`${root}/bulk/delete`, ids],
    ]);
  });

  it("isolates identical tenant and subject IDs by versioned principal and rejects legacy selectors", () => {
    const scope = { tenantId: "tenant", principalId: "same-id" };
    expect(formatActivePrincipalKey({ ...scope, principalType: "customer_account" })).toBe(
      "v2:customer_account:tenant:same-id",
    );
    expect(formatActivePrincipalKey({ ...scope, principalType: "user" })).toBe(
      "v2:user:tenant:same-id",
    );
    expect(formatActivePrincipalKey({ ...scope, principalType: "admin" })).toBeNull();
  });
});
