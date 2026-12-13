import { describe, expect, it, vi } from "vitest";
import type { IApiService } from "@core/interfaces/api.interface";
import { TrialBalanceService } from "./TrialBalanceService";

describe("TrialBalanceService", () => {
  it("requests /finance/trial-balance with fiscal year and period parameters", async () => {
    const get = vi.fn().mockResolvedValue({ rows: [] });
    const service = new TrialBalanceService({ get } as unknown as IApiService);

    await service.getTrialBalance({
      legalEntityId: "le-1",
      fiscalYear: 2026,
      accountingPeriodId: "p-1",
      includeZeroBalances: false,
      includeHierarchy: true,
    });

    expect(get).toHaveBeenCalledWith(expect.stringMatching(/\/finance\/trial-balance$/), {
      legalEntityId: "le-1",
      fiscalYear: 2026,
      accountingPeriodId: "p-1",
      fromDate: undefined,
      toDate: undefined,
      branchId: undefined,
      departmentId: undefined,
      includeZeroBalances: false,
      includeHierarchy: true,
    });
  });
});
