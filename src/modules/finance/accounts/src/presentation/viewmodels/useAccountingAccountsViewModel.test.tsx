import type { ReactNode } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { useAccountingAccountsViewModel } from "./useAccountingAccountsViewModel";
import type { AccountingAccountInput } from "../../domain/entities/AccountingAccount";

const state = vi.hoisted(() => ({
  tenant: "tenant-a",
  permissions: new Set(["finance.accounts.view", "finance.accounts.create", "finance.accounts.update", "legal-entities.view"]),
  list: vi.fn(), listLegalEntities: vi.fn(), get: vi.fn(), create: vi.fn(), update: vi.fn(),
}));
vi.mock("@core/hooks/use-active-tenant-scope", () => ({ useActiveTenantIdSafe: () => state.tenant }));
vi.mock("@core/hooks/use-permission", () => ({ usePermission: (permission: string) => state.permissions.has(permission) }));
vi.mock("../../../../di", () => ({ getFinanceContainer: () => ({ accountingAccountRepository: state }) }));

function wrapper() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
  return ({ children }: { children: ReactNode }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}

beforeEach(() => {
  state.tenant = "tenant-a";
  state.permissions = new Set(["finance.accounts.view", "finance.accounts.create", "finance.accounts.update", "legal-entities.view"]);
  state.list.mockReset().mockResolvedValue({ items: [{ id: "account-a" }], totalCount: 1, page: 1, pageSize: 20 });
  state.listLegalEntities.mockReset().mockResolvedValue({ items: [{ id: "entity-a", name: "A" }], totalCount: 1 });
  state.get.mockReset().mockResolvedValue({ id: "parent-a", code: "1000", nameEn: "Assets", nameAr: "الأصول" });
  state.create.mockReset().mockResolvedValue("account-a");
  state.update.mockReset().mockResolvedValue(undefined);
});

describe("useAccountingAccountsViewModel", () => {
  it("loads only after selecting a legal entity and clears the selection when the tenant changes", async () => {
    const { result, rerender } = renderHook(() => useAccountingAccountsViewModel(), { wrapper: wrapper() });
    await waitFor(() => expect(state.listLegalEntities).toHaveBeenCalled());
    expect(state.list).not.toHaveBeenCalled();
    act(() => result.current.selectLegalEntity("entity-a"));
    await waitFor(() => expect(state.list).toHaveBeenCalledWith("entity-a", 1, 20, "", { rootsOnly: true }));
    await waitFor(() => expect(result.current.accounts.data?.items[0].id).toBe("account-a"));
    state.tenant = "tenant-b";
    rerender();
    expect(result.current.legalEntityId).toBe("");
    expect(result.current.accounts.data).toBeUndefined();
    expect(state.list).toHaveBeenCalledTimes(1);
  });

  it("does not fetch or mutate when the corresponding permission is absent", async () => {
    state.permissions = new Set();
    const { result } = renderHook(() => useAccountingAccountsViewModel(), { wrapper: wrapper() });
    act(() => result.current.selectLegalEntity("entity-a"));
    expect(state.listLegalEntities).not.toHaveBeenCalled();
    expect(state.list).not.toHaveBeenCalled();
    const input = { legalEntityId: "entity-a" } as AccountingAccountInput;
    await expect(result.current.create.mutateAsync(input)).rejects.toThrow();
    expect(state.create).not.toHaveBeenCalled();
  });

  it("rejects a create request for a different legal entity", async () => {
    const { result } = renderHook(() => useAccountingAccountsViewModel(), { wrapper: wrapper() });
    act(() => result.current.selectLegalEntity("entity-a"));
    await expect(result.current.create.mutateAsync({ legalEntityId: "entity-b" } as AccountingAccountInput)).rejects.toThrow();
    expect(state.create).not.toHaveBeenCalled();
  });

  it("rejects a stale account form after switching tenants", async () => {
    const { result, rerender } = renderHook(() => useAccountingAccountsViewModel(), { wrapper: wrapper() });
    act(() => result.current.selectLegalEntity("entity-a"));
    state.tenant = "tenant-b";
    rerender();
    await expect(result.current.create.mutateAsync({ legalEntityId: "entity-a" } as AccountingAccountInput)).rejects.toThrow();
    expect(state.create).not.toHaveBeenCalled();
  });

  it("resolves the selected parent only after an entity is selected and only while view is allowed", async () => {
    const { result } = renderHook(() => useAccountingAccountsViewModel("parent-a"), { wrapper: wrapper() });
    expect(state.get).not.toHaveBeenCalled();
    act(() => result.current.selectLegalEntity("entity-a"));
    await waitFor(() => expect(state.get).toHaveBeenCalledWith("parent-a"));
    await waitFor(() => expect(result.current.selectedParent.data?.nameEn).toBe("Assets"));
  });
});
