import { describe, expect, it, vi } from "vitest";
import { AccountingAccountRepository } from "./AccountingAccountRepository";
import type { AccountingAccountService } from "../services/AccountingAccountService";

describe("AccountingAccountRepository", () => {
  it("preserves legal entity scope and maps server pagination", async () => {
    const list = vi.fn().mockResolvedValue({ items: [{ id: "account" }], totalCount: 42, pageNumber: 2, pageSize: 20 });
    const repository = new AccountingAccountRepository({ list } as unknown as AccountingAccountService);

    const result = await repository.list("entity-token", 2, 20, "cash");

    expect(list).toHaveBeenCalledWith("entity-token", 2, 20, "cash", undefined);
    expect(result).toEqual({ items: [{ id: "account" }], totalCount: 42, page: 2, pageSize: 20 });
  });
});
