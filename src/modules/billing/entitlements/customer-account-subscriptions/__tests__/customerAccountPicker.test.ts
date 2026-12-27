import { renderHook } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import type { IApiService } from "@core/interfaces/api.interface";
import { CustomerAccountSubscriptionRepository } from "../src/data/repositories/CustomerAccountSubscriptionRepository";
import { CustomerAccountSubscriptionService } from "../src/data/services/CustomerAccountSubscriptionService";
import { useCustomerAccountSubscriptionsViewModel } from "../src/presentation/viewmodels/useCustomerAccountSubscriptionsViewModel";

const { searchCustomerAccounts } = vi.hoisted(() => ({ searchCustomerAccounts: vi.fn() }));

vi.mock("@modules/entitlements/di", () => ({
  entitlementsContainer: { customerAccountSubscriptionRepository: { searchCustomerAccounts } },
}));
vi.mock("@core/crud/hooks/useCrudViewModel", () => ({ useCrudViewModel: () => ({}) }));
vi.mock("@core/hooks/use-enhanced-toast", () => ({ useEnhancedToast: () => ({}) }));
vi.mock("@core/providers/i18n-provider", () => ({ useI18n: () => ({}) }));
vi.mock("@tanstack/react-query", () => ({
  useMutation: () => ({}),
  useQuery: () => ({}),
  useQueryClient: () => ({}),
}));

function picker(items: unknown[]) {
  const get = vi.fn().mockResolvedValue({ items });
  const service = new CustomerAccountSubscriptionService({ get } as unknown as IApiService);
  const repository = new CustomerAccountSubscriptionRepository(service);
  searchCustomerAccounts.mockImplementation((query: string) => repository.searchCustomerAccounts(query));
  const { result } = renderHook(useCustomerAccountSubscriptionsViewModel);
  return { get, search: result.current.searchCustomerAccounts };
}

describe("subscription customer account picker", () => {
  it("distinguishes namesakes without email and preserves their opaque IDs", async () => {
    const name = { firstName: " Amina ", lastName: " Ali ", email: null, isActive: true };
    const { get, search } = picker([
      { ...name, id: "opaque-a", username: "amina01" },
      { ...name, id: "opaque-b", username: "amina02" },
    ]);

    expect(await search("amina")).toEqual([
      { value: "opaque-a", label: "Amina Ali (amina01)" },
      { value: "opaque-b", label: "Amina Ali (amina02)" },
    ]);
    expect(get).toHaveBeenCalledWith("/v1/customer-accounts?search=amina&page=1&pageSize=20");
  });

  it.each([
    [" أمينة ", null, "amina01", " a@example.com ", "أمينة (a@example.com)"],
    [null, " Ali ", " amina01 ", " ", "Ali (amina01)"],
    [null, null, "amina01", "a@example.com", "amina01 (a@example.com)"],
    [" ", null, "amina01", null, "amina01"],
    [null, null, "a@example.com", "a@example.com", "a@example.com"],
  ])(
    "formats %s / %s / %s / %s without empty or repeated details",
    async (firstName, lastName, username, email, label) => {
      const { search } = picker([
        { id: "opaque", firstName, lastName, username, email, isActive: true },
      ]);
      expect(await search("am")).toEqual([{ value: "opaque", label }]);
    },
  );

  it("keeps short searches local and returns no options for empty results", async () => {
    const { get, search } = picker([]);
    expect(await search(" a ")).toEqual([]);
    expect(get).not.toHaveBeenCalled();
    expect(await search("am")).toEqual([]);
  });
});
