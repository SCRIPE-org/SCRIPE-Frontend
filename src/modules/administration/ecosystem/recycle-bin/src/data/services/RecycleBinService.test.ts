import { describe, expect, it, vi } from "vitest";
import type { IApiService } from "@core/interfaces/api.interface";
import { RecycleBinService } from "./RecycleBinService";
import { RECYCLE_BIN_ENDPOINTS } from "./recycle-bin.endpoints";

describe("RecycleBinService wire contract", () => {
  it("maps users group from GET /v1/recycle-bin and preserves User entityType", async () => {
    const api = {
      get: vi.fn().mockResolvedValue({
        tenants: [],
        users: [
          {
            id: "usr-1",
            entityType: "User",
            name: "Tariq Ops",
            email: "tariq@club.test",
            daysUntilPermanent: 29,
          },
        ],
        customerAccounts: [],
        roles: [],
        userGroups: [],
        totalCount: 1,
      }),
      post: vi.fn(),
    } as unknown as IApiService;

    const service = new RecycleBinService(api);
    const result = await service.getAll();

    expect(api.get).toHaveBeenCalledWith(RECYCLE_BIN_ENDPOINTS.LIST);
    expect(result.users).toHaveLength(1);
    expect(result.users[0]?.id).toBe("usr-1");
    expect(result.users[0]?.entityType).toBe("User");
  });

  it("sends restoreUsers query param on single restore and restoreUsers body key on bulk-restore", async () => {
    const api = {
      get: vi.fn(),
      post: vi.fn().mockResolvedValue({ restoredCount: 2 }),
    } as unknown as IApiService;

    const service = new RecycleBinService(api);
    await service.restore("user", "usr-1", true);

    expect(api.post).toHaveBeenCalledWith(
      `${RECYCLE_BIN_ENDPOINTS.RESTORE("user", "usr-1")}?restoreUsers=true`,
      {},
    );

    const count = await service.bulkRestore([
      { entityType: "user", id: "usr-1", restoreUsers: false },
      { entityType: "usergroup", id: "grp-1", restoreUsers: true },
    ]);

    expect(count).toBe(2);
    expect(api.post).toHaveBeenCalledWith(RECYCLE_BIN_ENDPOINTS.BULK_RESTORE, [
      { entityType: "user", id: "usr-1", restoreUsers: false },
      { entityType: "usergroup", id: "grp-1", restoreUsers: true },
    ]);
  });
});
