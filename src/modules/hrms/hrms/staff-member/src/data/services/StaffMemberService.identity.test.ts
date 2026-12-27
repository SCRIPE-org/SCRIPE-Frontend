import { describe, expect, it, vi } from "vitest";
import type { IApiService } from "@core/interfaces/api.interface";
import { StaffMemberService } from "./StaffMemberService";

describe("staff identity directory", () => {
  it("keeps account families distinct when two records share a display name", async () => {
    const person = { firstName: "Amina", lastName: "Ali", username: "amina" };
    const get = vi.fn().mockImplementation(async (url: string) => ({
      items: [{ ...person, id: url.startsWith("/v1/users?") ? "operator-id" : "customer-id" }],
    }));
    const service = new StaffMemberService({ get } as unknown as IApiService);
    expect(await service.searchIdentityAccounts("amina")).toEqual([
      { name: "Amina Ali", id: "operator-id", kind: "user", email: "" },
      { name: "Amina Ali", id: "customer-id", kind: "customer_account", email: "" },
    ]);
    expect(get.mock.calls).toEqual([
      ["/v1/users?search=amina&page=1&pageSize=10"],
      ["/v1/customer-accounts?search=amina&page=1&pageSize=10"],
    ]);
  });

  it("does not convert a customer into a user when operational lookup fails", async () => {
    const get = vi.fn().mockRejectedValueOnce(new Error("Denied")).mockResolvedValueOnce({
      items: [{ id: "customer-id", username: "amina" }],
    });
    const service = new StaffMemberService({ get } as unknown as IApiService);
    expect(await service.searchIdentityAccounts("a")).toEqual([]);
    expect(get).not.toHaveBeenCalled();
    expect(await service.searchIdentityAccounts("amina")).toEqual([
      { name: "amina", id: "customer-id", kind: "customer_account", email: "" },
    ]);
  });
});
