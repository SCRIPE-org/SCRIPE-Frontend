import { describe, expect, it, vi } from "vitest";
import type { IApiService } from "@core/interfaces/api.interface";
import { AccountingAccountService } from "./AccountingAccountService";

describe("AccountingAccountService", () => {
  it("sends legal entity and pagination filters with the account list request", async () => {
    const get = vi.fn().mockResolvedValue({ items: [], totalCount: 0, page: 1, pageSize: 20 });
    const service = new AccountingAccountService({ get } as unknown as IApiService, {} as IApiService);
    await service.list("entity-token", 1, 20, "cash");
    expect(get).toHaveBeenCalledWith(expect.stringMatching(/\/finance\/accounts$/), {
      legalEntityId: "entity-token", page: 1, pageSize: 20, search: "cash",
    });
  });

  it("escapes account identifiers in detail requests", async () => {
    const get = vi.fn().mockResolvedValue({});
    const service = new AccountingAccountService({ get } as unknown as IApiService, {} as IApiService);
    await service.get("a/b");
    expect(get).toHaveBeenCalledWith(expect.stringMatching(/\/finance\/accounts\/a%2Fb$/));
  });

  it("searches legal entities with bounded pagination through the organization API", async () => {
    const get = vi.fn().mockResolvedValue({ items: [], totalCount: 0 });
    const service = new AccountingAccountService({} as IApiService, { get } as unknown as IApiService);
    await service.listLegalEntities(2, "company");
    expect(get).toHaveBeenCalledWith(expect.stringMatching(/\/legal-entities$/), {
      page: 2, pageSize: 50, search: "company",
    });
  });

  it("sends hierarchy and account status filters with the tenant-scoped legal entity", async () => {
    const get = vi.fn().mockResolvedValue({ items: [], totalCount: 0 });
    const service = new AccountingAccountService({ get } as unknown as IApiService, {} as IApiService);
    await service.list("entity-token", 1, 20, undefined, { parentAccountId: "parent-token", isActive: true, isPostable: false });
    expect(get).toHaveBeenCalledWith(expect.stringMatching(/\/finance\/accounts$/), {
      legalEntityId: "entity-token", page: 1, pageSize: 20, search: undefined,
      parentAccountId: "parent-token", isActive: true, isPostable: false,
    });
  });
});
