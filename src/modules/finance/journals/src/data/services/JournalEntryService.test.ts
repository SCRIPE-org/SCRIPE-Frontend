import { describe, expect, it, vi } from "vitest";
import type { IApiService } from "@core/interfaces/api.interface";
import { JournalEntryService } from "./JournalEntryService";

describe("JournalEntryService", () => {
  it("requests journals using /legal-entities and /finance/journals endpoints", async () => {
    const finGet = vi.fn().mockResolvedValue({ items: [], totalCount: 0 });
    const finDel = vi.fn().mockResolvedValue(undefined);
    const orgGet = vi.fn().mockResolvedValue({ items: [], totalCount: 0 });
    const service = new JournalEntryService(
      { get: finGet, delete: finDel } as unknown as IApiService,
      { get: orgGet } as unknown as IApiService,
    );

    await service.listLegalEntities(1, "egypt");
    expect(orgGet).toHaveBeenCalledWith(expect.stringMatching(/\/legal-entities$/), { page: 1, pageSize: 50, search: "egypt" });

    await service.list("le-1", 1, 20, "cash", { accountingPeriodId: "p-1", status: 1 });
    expect(finGet).toHaveBeenCalledWith(expect.stringMatching(/\/finance\/journals$/), {
      legalEntityId: "le-1", page: 1, pageSize: 20, search: "cash", accountingPeriodId: "p-1", status: 1,
    });

    await service.remove("je/1");
    expect(finDel).toHaveBeenCalledWith(expect.stringMatching(/\/finance\/journals\/je%2F1$/));
  });
});
