import React from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderHook, act } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useEmployeeDirectoryViewModel } from "../staff-member/src/presentation/viewmodels/useEmployeeDirectoryViewModel";

const scopeState = { currentTenantId: "tenant-a" as string | null };

vi.mock("@core/routing/navigation", () => ({
  useSearchParams: () => new URLSearchParams(),
}));

vi.mock("@core/providers/tenant-context-provider", () => ({
  useCurrentTenantId: () => scopeState.currentTenantId,
}));

vi.mock("../di", () => ({
  hrmsContainer: {
    staffMemberRepository: {
      getAll: vi.fn().mockResolvedValue({ items: [], totalCount: 0, totalPages: 1 }),
      getBranchOptions: vi.fn().mockResolvedValue([]),
      getDepartmentOptions: vi.fn().mockResolvedValue([]),
      getJobDefinitionOptions: vi.fn().mockResolvedValue([]),
      getJobGradeOptions: vi.fn().mockResolvedValue([]),
      getManagerOptions: vi.fn().mockResolvedValue([]),
      create: vi.fn(),
      delete: vi.fn(),
    },
  },
}));

describe("useEmployeeDirectoryViewModel tenant cache isolation", () => {
  beforeEach(() => {
    scopeState.currentTenantId = "tenant-a";
  });

  it("produces distinct query keys and never leaks cached tenant-a items into tenant-b", () => {
    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });

    queryClient.setQueryData(["employees", "tenant-a", 1, 20, "", "", "", "", "firstName", "asc"], {
      items: [{ id: "emp-a1" }],
      totalCount: 1,
      totalPages: 1,
    });

    const wrapper = ({ children }: { children: React.ReactNode }) => (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    );

    const { result, rerender } = renderHook(() => useEmployeeDirectoryViewModel(), { wrapper });
    expect(result.current.employees.map((e) => e.id)).toEqual(["emp-a1"]);

    act(() => {
      scopeState.currentTenantId = "tenant-b";
    });
    rerender();

    expect(result.current.employees).toEqual([]);
  });
});
