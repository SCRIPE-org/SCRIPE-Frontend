import React from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderHook, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { entitlementsContainer } from "@modules/entitlements/di";
import { useTenantConnectViewModel } from "../useTenantConnectViewModel";

let mockTenantId = "tenant-alpha";

vi.mock("@core/providers/tenant-context-provider", () => ({
  useCurrentTenantId: () => mockTenantId,
}));

vi.mock("@core/providers/i18n-provider", () => ({
  useI18n: () => ({ t: (k: string) => k }),
}));

vi.mock("@core/hooks/use-enhanced-toast", () => ({
  useEnhancedToast: () => ({ success: vi.fn(), error: vi.fn() }),
}));

vi.mock("@modules/entitlements/di", () => ({
  entitlementsContainer: {
    connectRepository: {
      getTenantStatus: vi.fn(),
      getMyTransactions: vi.fn(),
      tenantOnboard: vi.fn(),
      refreshTenantLink: vi.fn(),
      getTenantDashboard: vi.fn(),
      syncMyAccount: vi.fn(),
    },
  },
}));

describe("useTenantConnectViewModel 404 normalization and tenant cache isolation", () => {
  beforeEach(() => {
    mockTenantId = "tenant-alpha";
    vi.clearAllMocks();
    vi.mocked(entitlementsContainer.connectRepository.getMyTransactions).mockResolvedValue({
      transactions: { items: [], totalCount: 0, page: 1, pageSize: 10, totalPages: 1 },
    } as never);
  });

  it("treats top-level ApiError { status: 404 } as un-onboarded null state", async () => {
    vi.mocked(entitlementsContainer.connectRepository.getTenantStatus).mockRejectedValueOnce({
      status: 404,
      message: "Connect account not found",
    });

    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });
    const wrapper = ({ children }: { children: React.ReactNode }) => (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    );

    const { result } = renderHook(() => useTenantConnectViewModel(), { wrapper });

    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current.account).toBeNull();
    expect(result.current.isError).toBe(false);
  });

  it("scopes status query cache key by active tenant", async () => {
    vi.mocked(entitlementsContainer.connectRepository.getTenantStatus)
      .mockResolvedValueOnce({ tenantId: "tenant-alpha", isFullyOnboarded: false } as never)
      .mockResolvedValueOnce({ tenantId: "tenant-beta", isFullyOnboarded: true } as never);

    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });
    const wrapper = ({ children }: { children: React.ReactNode }) => (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    );

    const { result, rerender } = renderHook(() => useTenantConnectViewModel(), { wrapper });
    await waitFor(() => expect(result.current.account?.tenantId).toBe("tenant-alpha"));

    mockTenantId = "tenant-beta";
    rerender();

    await waitFor(() => expect(result.current.account?.tenantId).toBe("tenant-beta"));
  });

  it("loads and isolates getMyTransactions caches across onboarded tenants", async () => {
    vi.mocked(entitlementsContainer.connectRepository.getTenantStatus)
      .mockResolvedValueOnce({ tenantId: "tenant-alpha", isFullyOnboarded: true } as never)
      .mockResolvedValueOnce({ tenantId: "tenant-beta", isFullyOnboarded: true } as never);

    vi.mocked(entitlementsContainer.connectRepository.getMyTransactions)
      .mockResolvedValueOnce({
        transactions: {
          items: [{ id: "txn-alpha-1", type: "charge", grossAmount: 100, status: "succeeded" }],
          totalCount: 1,
          page: 1,
          pageSize: 10,
          totalPages: 1,
        },
      } as never)
      .mockResolvedValueOnce({
        transactions: {
          items: [{ id: "txn-beta-1", type: "charge", grossAmount: 250, status: "succeeded" }],
          totalCount: 1,
          page: 1,
          pageSize: 10,
          totalPages: 1,
        },
      } as never);

    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });
    const wrapper = ({ children }: { children: React.ReactNode }) => (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    );

    const { result, rerender } = renderHook(() => useTenantConnectViewModel(), { wrapper });
    await waitFor(() =>
      expect(result.current.transactions?.transactions.items[0]?.id).toBe("txn-alpha-1"),
    );

    mockTenantId = "tenant-beta";
    rerender();

    await waitFor(() =>
      expect(result.current.transactions?.transactions.items[0]?.id).toBe("txn-beta-1"),
    );
    expect(entitlementsContainer.connectRepository.getMyTransactions).toHaveBeenCalledTimes(2);
  });
});
