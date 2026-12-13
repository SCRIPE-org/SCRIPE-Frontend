import { describe, expect, it, vi } from "vitest";
import type { IApiService } from "@core/interfaces/api.interface";
import { AccountingPeriodService } from "./AccountingPeriodService";

describe("AccountingPeriodService", () => {
  it("requests periods using legal-entities and /finance/periods endpoints", async () => {
    const finGet = vi.fn().mockResolvedValue({ items: [], totalCount: 0 });
    const finPost = vi.fn().mockResolvedValue(undefined);
    const orgGet = vi.fn().mockResolvedValue({ items: [], totalCount: 0 });
    const service = new AccountingPeriodService(
      { get: finGet, post: finPost } as unknown as IApiService,
      { get: orgGet } as unknown as IApiService,
    );

    await service.listLegalEntities(1, "egypt");
    expect(orgGet).toHaveBeenCalledWith(expect.stringMatching(/\/legal-entities$/), {
      page: 1,
      pageSize: 50,
      search: "egypt",
    });

    await service.list("le-1", 1, 20, "jan", { fiscalYear: 2026, status: 1 });
    expect(finGet).toHaveBeenCalledWith(expect.stringMatching(/\/finance\/periods$/), {
      legalEntityId: "le-1",
      page: 1,
      pageSize: 20,
      search: "jan",
      fiscalYear: 2026,
      status: 1,
    });

    await service.close("p/1", 2);
    expect(finPost).toHaveBeenCalledWith(expect.stringMatching(/\/finance\/periods\/p%2F1\/close$/), {
      rowVersion: 2,
    });
  });
});
