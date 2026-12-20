import React, { type ReactNode } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderHook, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useAppStore } from "@core/store/useAppStore";
import { useFinanceTenantScope } from "./useFinanceScopeOptions";
import { useFinanceOverviewViewModel } from "../viewmodels/useFinanceOverviewViewModel";

const mockContextTenantId: { current: string | null } = { current: null };

const mockFinanceRepo = {
  getSummary: vi.fn(),
  getTrend: vi.fn(),
  getPaymentMethods: vi.fn(),
  getByResource: vi.fn(),
  getByTimeOfDay: vi.fn(),
  getInvoices: vi.fn(),
  getPayments: vi.fn(),
};

const mockScopeRepo = {
  listBranches: vi.fn().mockResolvedValue([]),
  listSites: vi.fn().mockResolvedValue([]),
  listDepartments: vi.fn().mockResolvedValue([]),
  searchParties: vi.fn().mockResolvedValue([]),
};

vi.mock("@core/providers/tenant-context-provider", () => ({
  useCurrentTenantId: () => mockContextTenantId.current,
}));

vi.mock("@core/hooks/use-permission", () => ({
  usePermission: () => true,
}));

vi.mock("@core/navigation", () => ({
  useNavigationFeatureEnabled: () => false,
}));

vi.mock("../../../di", () => ({
  getFinanceContainer: () => ({
    financeRepository: mockFinanceRepo,
    scopeLookupRepository: mockScopeRepo,
  }),
}));

function wrapper({ children }: { children: ReactNode }) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}

describe("useFinanceTenantScope", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockContextTenantId.current = null;
    mockFinanceRepo.getSummary.mockResolvedValue({ items: [], primary: null });
    mockFinanceRepo.getTrend.mockResolvedValue({ buckets: [] });
    mockFinanceRepo.getPaymentMethods.mockResolvedValue({ methods: [] });
    mockFinanceRepo.getInvoices.mockResolvedValue({
      items: [],
      totalCount: 0,
      page: 1,
      pageSize: 6,
    });
    mockFinanceRepo.getPayments.mockResolvedValue({
      items: [],
      totalCount: 0,
      page: 1,
      pageSize: 6,
    });
  });

  afterEach(() => {
    useAppStore.setState({ isAuthenticated: false, user: null, tenantCode: null });
    mockContextTenantId.current = null;
  });

  it("enables Finance overview queries for direct tenant-admin login with user.tenantId and null TenantContext", async () => {
    useAppStore.setState({
      isAuthenticated: true,
      user: { id: "user-ahly", tenantId: "t-ahly" } as never,
    });

    const { result } = renderHook(() => useFinanceTenantScope(), { wrapper });
    expect(result.current).toBe("t-ahly");

    renderHook(() => useFinanceOverviewViewModel(), { wrapper });

    await waitFor(() => {
      expect(mockFinanceRepo.getSummary).toHaveBeenCalledTimes(1);
      expect(mockFinanceRepo.getTrend).toHaveBeenCalledTimes(1);
      expect(mockFinanceRepo.getPaymentMethods).toHaveBeenCalledTimes(1);
      expect(mockFinanceRepo.getInvoices).toHaveBeenCalledTimes(1);
      expect(mockFinanceRepo.getPayments).toHaveBeenCalledTimes(1);
    });
  });

  it("keeps Finance queries disabled when authenticated platform admin has neither currentTenant nor user.tenantId", async () => {
    useAppStore.setState({
      isAuthenticated: true,
      user: { id: "plat-admin", tenantId: null } as never,
    });

    const { result } = renderHook(() => useFinanceTenantScope(), { wrapper });
    expect(result.current).toBeNull();

    renderHook(() => useFinanceOverviewViewModel(), { wrapper });
    await Promise.resolve();

    expect(mockFinanceRepo.getSummary).not.toHaveBeenCalled();
    expect(mockFinanceRepo.getInvoices).not.toHaveBeenCalled();
    expect(mockFinanceRepo.getPayments).not.toHaveBeenCalled();
  });

  it("prefers TenantContext drill-down tenantId over user.tenantId and falls back to standalone when unauthenticated", () => {
    useAppStore.setState({
      isAuthenticated: true,
      user: { id: "plat-admin", tenantId: null } as never,
    });
    mockContextTenantId.current = "t-drilldown";

    const { result: drillResult } = renderHook(() => useFinanceTenantScope(), { wrapper });
    expect(drillResult.current).toBe("t-drilldown");

    mockContextTenantId.current = null;
    useAppStore.setState({ isAuthenticated: false, user: null });
    const { result: unauthResult } = renderHook(() => useFinanceTenantScope(), { wrapper });
    expect(unauthResult.current).toBe("standalone");
  });
});
