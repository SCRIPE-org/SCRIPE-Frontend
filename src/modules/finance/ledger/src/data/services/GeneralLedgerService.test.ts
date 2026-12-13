import { describe, expect, it, vi } from "vitest";
import type { IApiService } from "@core/interfaces/api.interface";
import { GeneralLedgerService } from "./GeneralLedgerService";

describe("GeneralLedgerService", () => {
  it("queries /finance/ledger and /finance/ledger/entries/{id}", async () => {
    const get = vi.fn().mockResolvedValue({ items: [] });
    const service = new GeneralLedgerService({ get } as unknown as IApiService);

    await service.getLedger({
      legalEntityId: "le-1",
      accountingAccountId: "acc-1",
      accountingPeriodId: "p-1",
      page: 2,
      pageSize: 25,
    });
    expect(get).toHaveBeenCalledWith(expect.stringMatching(/\/finance\/ledger$/), {
      legalEntityId: "le-1",
      accountingAccountId: "acc-1",
      accountingPeriodId: "p-1",
      fromDate: undefined,
      toDate: undefined,
      branchId: undefined,
      departmentId: undefined,
      search: undefined,
      page: 2,
      pageSize: 25,
    });

    await service.getPostedEntryDetail("le-1", "je/1");
    expect(get).toHaveBeenCalledWith(expect.stringMatching(/\/finance\/ledger\/entries\/je%2F1$/), {
      legalEntityId: "le-1",
    });
  });
});
