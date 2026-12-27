import { describe, expect, it, vi } from "vitest";
import type { IApiService } from "@core/interfaces/api.interface";
import { CustomerAccountSubscriptionRepository } from "../src/data/repositories/CustomerAccountSubscriptionRepository";
import { CustomerAccountSubscriptionService } from "../src/data/services/CustomerAccountSubscriptionService";

const account = {
  customerAccountId: "opaque-account",
  customerAccountEmail: "subscriber@example.test",
  customerAccountName: "Amina Ali",
};
const row = {
  ...account,
  id: "opaque-subscription",
  tenantPlanId: "opaque-plan",
  tenantId: "opaque-tenant",
  planName: "Monthly",
  status: "Active",
};
const base = "/v1/customer-account-subscriptions";

function client() {
  const get = vi.fn().mockResolvedValue(row);
  const post = vi.fn().mockResolvedValue({ id: row.id });
  const service = new CustomerAccountSubscriptionService({ get, post } as unknown as IApiService);
  return { get, post, repository: new CustomerAccountSubscriptionRepository(service) };
}

describe("Customer account subscription wire contract", () => {
  it("maps the account separately from the subscription and tenant for all three reads", async () => {
    const { get, repository } = client();
    get.mockResolvedValueOnce({ items: [row], pageNumber: 1, pageSize: 20, totalCount: 1 });
    const { items } = await repository.getAll({ page: 1, pageSize: 20 });
    const detail = await repository.getById(row.id);
    const current = await repository.getCurrentSubscription();
    expect(get.mock.calls).toEqual([
      [base + "?page=1&pageSize=20"],
      [base + "/" + row.id],
      [base + "/current"],
    ]);
    for (const item of [items[0], detail, current]) {
      expect(item).toMatchObject({ id: row.id, ...account });
      expect(item?.customerAccountDisplayName).toBe("Amina Ali (subscriber@example.test)");
    }
    expect(detail.tenantId).toBe(row.tenantId);
  });

  it("sends the customer key on creation and routes lifecycle commands by subscription", async () => {
    const { post, repository } = client();
    const create = { customerAccountId: account.customerAccountId, tenantPlanId: row.tenantPlanId };
    const change = { newTenantPlanId: "replacement-plan", billingCycle: "Monthly" };
    expect(await repository.create(create)).toBe(row.id);
    await repository.cancel(row.id);
    await repository.renew(row.id);
    await repository.cancelCurrent();
    expect(await repository.changePlan(row.id, change)).toBe(row.id);
    expect(post.mock.calls).toEqual([
      [base, create],
      [base + "/" + row.id + "/cancel", {}],
      [base + "/" + row.id + "/renew", {}],
      [base + "/current/cancel", {}],
      [base + "/" + row.id + "/change-plan", change],
    ]);
  });
});
