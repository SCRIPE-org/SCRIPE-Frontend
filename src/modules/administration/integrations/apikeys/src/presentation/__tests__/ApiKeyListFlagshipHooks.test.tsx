import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ApiKey } from "../../domain/entities/ApiKey";

const {
  listRepo,
  detailRepo,
  scope,
  toast,
  crudState,
  mockConfirmCreateSuccess,
  mockRefreshItems,
} = vi.hoisted(() => ({
  listRepo: {
    getAll: vi.fn(),
    create: vi.fn(),
    revoke: vi.fn(),
    getDashboardSummary: vi.fn(),
    getOwnerOptions: vi.fn(),
  },
  detailRepo: {
    rotate: vi.fn(),
  },
  scope: { tenantScope: "scope-a", tenantSegment: "tenant-a", epoch: 1, isScopeReady: true },
  toast: { success: vi.fn(), error: vi.fn() },
  mockConfirmCreateSuccess: vi.fn(),
  mockRefreshItems: vi.fn().mockResolvedValue(undefined),
  crudState: {
    items: [] as ApiKey[],
    page: 1,
    pageSize: 10,
    pagination: { itemsCount: 1, pageSize: 10, page: 1, pagesCount: 1 },
    loading: false,
    isFetching: false,
    isPlaceholderData: false,
    error: null,
    isCreateModalOpen: true,
  },
}));

vi.mock("@modules/integrations/di", () => ({
  integrationsContainer: {
    apiKeyRepository: listRepo,
    apiKeyDetailRepository: detailRepo,
  },
}));
vi.mock("@core/cache", () => ({
  useModuleQueryScope: () => scope,
  isContextEpochStale: (epoch: number) => epoch !== scope.epoch,
}));
vi.mock("@core/crud/hooks/useCrudViewModel", () => ({
  useCrudViewModel: () => ({
    ...crudState,
    setIsCreateModalOpen: vi.fn(),
    confirmCreateSuccess: mockConfirmCreateSuccess,
    refreshItems: mockRefreshItems,
  }),
}));
vi.mock("@core/hooks/use-permission", () => ({
  usePermission: () => true,
}));
vi.mock("@core/hooks/use-permission-catalog", () => ({
  usePermissionCatalog: () => ({ data: [{ code: "reports.view" }] }),
}));
vi.mock("@core/hooks/use-restricted-fields", () => ({
  useIsFieldRestricted: () => () => false,
}));
vi.mock("@core/hooks/use-enhanced-toast", () => ({
  useEnhancedToast: () => toast,
}));
vi.mock("@core/providers/i18n-provider", () => ({
  useI18n: () => ({ t: (key: string) => key, language: "en" }),
}));

import { apiKeyDashboardKeys } from "../viewmodels/useApiKeyDashboardSummary";
import { apiKeyInsightsKeys } from "../viewmodels/useApiKeyInsights";
import { useApiKeyIssuance } from "../viewmodels/useApiKeyIssuance";
import { useApiKeysViewModel } from "../viewmodels/useApiKeysViewModel";

function createWrapper(client = new QueryClient()) {
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  return { client, wrapper };
}

const row = new ApiKey({
  id: "enc-1",
  name: "Prod Key",
  prefix: "7f2a9c4e",
  scopes: "reports.view",
  expiresAt: null,
  revokedAt: null,
  isActive: true,
  createdAt: "2026-12-01T00:00:00Z",
});
crudState.items = [row];

describe("API key list origin normalization and dashboard/insights cache invalidation", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    listRepo.create.mockResolvedValue({ id: "enc-new", plainTextKey: "sc_live_transient_only" });
    listRepo.revoke.mockResolvedValue(undefined);
    detailRepo.rotate.mockResolvedValue({ id: "enc-1", plainTextKey: "sc_live_rotated_only" });
  });

  it("rejects invalid allowedOrigins and normalizes valid origins on createItem", async () => {
    const { client, wrapper } = createWrapper();
    const { result } = renderHook(() => useApiKeysViewModel(true), { wrapper });

    await expect(
      result.current.vm.createItem({
        name: "Browser Key",
        scopes: ["reports.view"],
        expiryDays: "30",
        environment: "Production",
        allowedOrigins: "https://*.club.com",
      }),
    ).rejects.toThrow("apikeys.flagship.origins.originWildcardForbidden");
    expect(listRepo.create).not.toHaveBeenCalled();

    const invalidateSpy = vi.spyOn(client, "invalidateQueries");
    await act(async () => {
      await result.current.vm.createItem({
        name: "Browser Key",
        scopes: ["reports.view"],
        expiryDays: "30",
        environment: "Production",
        allowedOrigins: "https://App.Club.COM/",
      });
    });
    expect(listRepo.create).toHaveBeenCalledWith(
      expect.objectContaining({
        environment: "Production",
        allowedOrigins: "https://app.club.com",
      }),
      expect.any(String),
    );

    const ownDashboard = apiKeyDashboardKeys.scoped("scope-a", 30, "Production");
    const otherDashboard = apiKeyDashboardKeys.scoped("scope-b", 30, "Production");
    invalidateSpy.mockClear();
    act(() => {
      result.current.vm.confirmCreateSuccess();
    });
    expect(mockConfirmCreateSuccess).toHaveBeenCalledTimes(1);
    expect(
      invalidateSpy.mock.calls.some(([arg]) => {
        const filters = arg as {
          queryKey?: readonly unknown[];
          predicate?: (q: { queryKey: readonly unknown[] }) => boolean;
        };
        return (
          filters.queryKey === apiKeyDashboardKeys.all &&
          filters.predicate?.({ queryKey: ownDashboard }) === true &&
          filters.predicate?.({ queryKey: otherDashboard }) === false
        );
      }),
    ).toBe(true);
  });

  it("invalidates scoped dashboard summary on revoke and scoped insights on rotate", async () => {
    const { client, wrapper } = createWrapper();
    const invalidateSpy = vi.spyOn(client, "invalidateQueries");
    const ownDashboard = apiKeyDashboardKeys.scoped("scope-a", 30);
    const otherDashboard = apiKeyDashboardKeys.scoped("scope-b", 30);
    const { result: listResult } = renderHook(() => useApiKeysViewModel(true), { wrapper });

    await act(async () => {
      await listResult.current.revoke(crudState.items[0]);
    });
    expect(
      invalidateSpy.mock.calls.some(([arg]) => {
        const filters = arg as {
          queryKey?: readonly unknown[];
          refetchType?: string;
          predicate?: (q: { queryKey: readonly unknown[] }) => boolean;
        };
        return (
          filters.queryKey === apiKeyDashboardKeys.all &&
          filters.refetchType === "active" &&
          filters.predicate?.({ queryKey: ownDashboard }) === true &&
          filters.predicate?.({ queryKey: otherDashboard }) === false
        );
      }),
    ).toBe(true);

    const ownInsights = apiKeyInsightsKeys.scoped("enc-1", 30, "scope-a");
    const otherInsights = apiKeyInsightsKeys.scoped("enc-1", 30, "scope-b");
    invalidateSpy.mockClear();
    const { result: issuanceResult } = renderHook(() => useApiKeyIssuance(true, "enc-1", null), {
      wrapper,
    });
    await act(async () => {
      await issuanceResult.current.issue((key) => detailRepo.rotate("enc-1", key));
    });
    expect(
      invalidateSpy.mock.calls.some(([arg]) => {
        const filters = arg as {
          queryKey?: readonly unknown[];
          predicate?: (q: { queryKey: readonly unknown[] }) => boolean;
        };
        return (
          filters.queryKey?.[0] === "apikey-insights" &&
          filters.queryKey?.[1] === "enc-1" &&
          filters.predicate?.({ queryKey: ownInsights }) === true &&
          filters.predicate?.({ queryKey: otherInsights }) === false
        );
      }),
    ).toBe(true);
  });
});
