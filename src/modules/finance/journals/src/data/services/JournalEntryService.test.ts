import { describe, expect, it, vi } from "vitest";
import type { IApiService } from "@core/interfaces/api.interface";
import { JournalEntryService } from "./JournalEntryService";

describe("JournalEntryService", () => {
  it("requests journals, lifecycle endpoints, and organization dimensions accurately", async () => {
    const finGet = vi.fn().mockResolvedValue({ items: [], totalCount: 0 });
    const finPost = vi.fn().mockResolvedValue({ id: "rev-1" });
    const finDel = vi.fn().mockResolvedValue(undefined);
    const orgGet = vi.fn().mockResolvedValue({ items: [], totalCount: 0 });
    const service = new JournalEntryService(
      { get: finGet, post: finPost, delete: finDel } as unknown as IApiService,
      { get: orgGet } as unknown as IApiService,
    );

    await service.listLegalEntities(1, "egypt");
    expect(orgGet).toHaveBeenCalledWith(expect.stringMatching(/\/legal-entities$/), { page: 1, pageSize: 50, search: "egypt" });

    await service.listBranches(1);
    expect(orgGet).toHaveBeenCalledWith(expect.stringMatching(/\/branches$/), { page: 1, pageSize: 100, search: undefined });

    await service.listDepartments(1, "br-1");
    expect(orgGet).toHaveBeenCalledWith(expect.stringMatching(/\/departments$/), { page: 1, pageSize: 100, branchId: "br-1", search: undefined, isActive: true });

    await service.list("le-1", 1, 20, "cash", { accountingPeriodId: "p-1", status: 1 });
    expect(finGet).toHaveBeenCalledWith(expect.stringMatching(/\/finance\/journals$/), {
      legalEntityId: "le-1", page: 1, pageSize: 20, search: "cash", accountingPeriodId: "p-1", status: 1,
    });

    await service.approve("je/1", { rowVersion: 2 });
    expect(finPost).toHaveBeenCalledWith(expect.stringMatching(/\/finance\/journals\/je%2F1\/approve$/), { rowVersion: 2 });

    await service.post("je/1", { rowVersion: 3, idempotencyKey: "k-1" });
    expect(finPost).toHaveBeenCalledWith(expect.stringMatching(/\/finance\/journals\/je%2F1\/post$/), { rowVersion: 3, idempotencyKey: "k-1" });

    await service.reverse("je/1", { reason: "Correction", rowVersion: 4 });
    expect(finPost).toHaveBeenCalledWith(expect.stringMatching(/\/finance\/journals\/je%2F1\/reverse$/), { reason: "Correction", rowVersion: 4 });

    await service.remove("je/1");
    expect(finDel).toHaveBeenCalledWith(expect.stringMatching(/\/finance\/journals\/je%2F1$/));
  });
});
