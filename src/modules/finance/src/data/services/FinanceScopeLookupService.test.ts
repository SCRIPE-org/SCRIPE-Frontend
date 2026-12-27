import { describe, expect, it, vi } from "vitest";
import type { IApiService } from "@core/interfaces/api.interface";
import { FinanceScopeLookupService } from "./FinanceScopeLookupService";

describe("FinanceScopeLookupService", () => {
  it("queries OrganizationCore branches/sites/departments and Contacts contacts using kebab-case routes", async () => {
    const orgGet = vi
      .fn()
      .mockResolvedValueOnce({ items: [{ id: "br-1", name: "Cairo Branch", code: "CAI" }] })
      .mockResolvedValueOnce({ items: [{ id: "site-1", name: "Main Campus" }] })
      .mockResolvedValueOnce({ items: [{ id: "dept-1", departmentName: "Operations" }] });
    const contactGet = vi.fn().mockResolvedValueOnce({
      items: [{ id: "contact-1", displayName: "Acme Member", email: "acme@example.com" }],
    });

    const service = new FinanceScopeLookupService(
      { get: orgGet } as unknown as IApiService,
      { get: contactGet } as unknown as IApiService,
    );

    const branches = await service.listBranches();
    const sites = await service.listSites();
    const departments = await service.listDepartments("br-1");
    const contacts = await service.searchContacts("Acme");

    expect(orgGet).toHaveBeenNthCalledWith(1, "/v1/branches?page=1&pageSize=100");
    expect(orgGet).toHaveBeenNthCalledWith(2, "/v1/sites?page=1&pageSize=100");
    expect(orgGet).toHaveBeenNthCalledWith(3, "/v1/departments?page=1&pageSize=100&branchId=br-1");
    expect(contactGet).toHaveBeenCalledWith("/v1/contacts?page=1&pageSize=20&search=Acme");
    expect(branches).toEqual([{ id: "br-1", name: "Cairo Branch", code: "CAI" }]);
    expect(sites).toEqual([{ id: "site-1", name: "Main Campus", code: null }]);
    expect(departments).toEqual([{ id: "dept-1", name: "Operations", code: null }]);
    expect(contacts).toEqual([
      { id: "contact-1", displayName: "Acme Member", email: "acme@example.com" },
    ]);
  });
});
