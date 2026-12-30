import { describe, expect, it, vi } from "vitest";
import { CatalogScopeLookupService } from "./CatalogScopeLookupService";

describe("CatalogScopeLookupService", () => {
  it("queries OrganizationCore branches, sites, departments and Contacts contacts via kebab-case routes", async () => {
    const orgGet = vi
      .fn()
      .mockResolvedValueOnce({ items: [{ id: "br-1", nameEn: "Cairo", code: "CAI" }] })
      .mockResolvedValueOnce({ items: [{ id: "site-1", name: "Nasr City" }] })
      .mockResolvedValueOnce({
        items: [{ id: "dept-1", nameEn: "Training", code: "TRN", branchId: "br-1" }],
      });
    const contactGet = vi.fn().mockResolvedValue({
      items: [{ id: "contact-1", legalNameEn: "Acme Academy", contactKind: "Organization" }],
    });

    const service = new CatalogScopeLookupService(
      { get: orgGet } as never,
      { get: contactGet } as never,
    );

    const branches = await service.listBranches();
    const sites = await service.listSites();
    const departments = await service.listDepartments("br-1");
    const contacts = await service.searchContacts("Acme");

    expect(orgGet).toHaveBeenNthCalledWith(1, "/v1/branches?page=1&pageSize=100");
    expect(orgGet).toHaveBeenNthCalledWith(2, "/v1/sites?page=1&pageSize=100");
    expect(orgGet).toHaveBeenNthCalledWith(
      3,
      "/v1/departments?page=1&pageSize=100&branchId=br-1&isActive=true",
    );
    expect(contactGet).toHaveBeenCalledWith("/v1/contacts?page=1&pageSize=20&search=Acme");
    expect(branches[0].name).toBe("Cairo");
    expect(sites[0].name).toBe("Nasr City");
    expect(departments[0].branchId).toBe("br-1");
    expect(contacts[0].displayName).toBe("Acme Academy");
  });
});
