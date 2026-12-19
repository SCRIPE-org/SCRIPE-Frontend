/* eslint-disable @typescript-eslint/no-explicit-any */
import { renderHook, act } from "@testing-library/react";
import { describe, expect, it, vi, beforeEach } from "vitest";
import { useTenantOverviewViewModel } from "./useTenantOverviewViewModel";
import { useOverviewViewModel } from "./useOverviewViewModel";
import { useI18n } from "@core/providers/i18n-provider";
import { useAdminContext } from "@core/hooks/useAdminContext";
import { useCurrentTenantId } from "@core/providers/tenant-context-provider";
import { useEnhancedToast } from "@core/hooks/use-enhanced-toast";
import { usePermission, usePermissions } from "@core/hooks/use-permission";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { getTenantRepository, saveTenantDisplayPrefs } from "@core/services/module-bridges";
import { DEFAULT_TENANT_OVERVIEW_LAYOUT } from "../components/tenant-command-center/tenantWidgetRegistry";

vi.mock("./useOverviewViewModel", () => ({
  useOverviewViewModel: vi.fn(),
}));

vi.mock("./usePresentationMode", () => ({
  usePresentationMode: vi.fn(() => ({
    isPresentationMode: false,
    togglePresentationMode: vi.fn(),
  })),
}));

vi.mock("@core/providers/i18n-provider", () => ({
  useI18n: vi.fn(),
}));

vi.mock("@core/hooks/useAdminContext", () => ({
  useAdminContext: vi.fn(),
}));

vi.mock("@core/providers/tenant-context-provider", () => ({
  useCurrentTenantId: vi.fn(),
}));

vi.mock("@core/hooks/use-enhanced-toast", () => ({
  useEnhancedToast: vi.fn(),
}));

vi.mock("@core/hooks/use-permission", () => ({
  usePermission: vi.fn(() => true),
  usePermissions: vi.fn(() => ({
    has: vi.fn(() => true),
    hasPermission: vi.fn(() => true),
    canAccessPage: vi.fn(() => true),
  })),
}));

const tenantRepository = vi.hoisted(() => ({
  getStats: vi.fn(),
  getById: vi.fn(),
}));

vi.mock("@core/services/module-bridges", () => ({
  saveTenantDisplayPrefs: vi.fn(),
  getTenantRepository: vi.fn(async () => tenantRepository),
}));

vi.mock("@tanstack/react-query", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@tanstack/react-query")>();
  return {
    ...actual,
    useQuery: vi.fn(),
    useQueryClient: vi.fn(),
  };
});

describe("useTenantOverviewViewModel Customization", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();

    vi.mocked(useI18n).mockReturnValue({
      t: (key: string) => key,
      language: "en",
      direction: "ltr",
      setLanguage: vi.fn(),
    } as any);

    vi.mocked(useAdminContext).mockReturnValue({
      activeTenantId: "tenant-123",
      activeTenantName: "Acme Sports",
      isImpersonating: false,
    } as any);

    vi.mocked(useCurrentTenantId).mockReturnValue("tenant-123");

    vi.mocked(useEnhancedToast).mockReturnValue({
      success: vi.fn(),
      error: vi.fn(),
      info: vi.fn(),
    } as any);

    vi.mocked(usePermission).mockReturnValue(true);

    vi.mocked(useQueryClient).mockReturnValue({
      invalidateQueries: vi.fn(),
    } as any);

    vi.mocked(useQuery).mockReturnValue({
      data: null,
      isLoading: false,
      isRefetching: false,
      refetch: vi.fn(),
    } as any);

    vi.mocked(useOverviewViewModel).mockReturnValue({
      summary: { data: null, isRefetching: false },
      loginActivity: { data: [] },
      recentActivity: { data: [] },
      hasDashboardPermission: true,
      refetchAll: vi.fn(),
    } as any);
  });

  it("resolves tenant reads only when the scoped queries run", async () => {
    renderHook(() => useTenantOverviewViewModel());
    expect(getTenantRepository).not.toHaveBeenCalled();
    for (const key of ["overview-stats", "overview-details"]) {
      const query = vi
        .mocked(useQuery)
        .mock.calls.find(([options]) => options.queryKey[1] === key)?.[0];
      expect(query?.queryKey).toEqual(["tenant", key, "tenant-123"]);
      expect(query?.enabled).toBe(true);
      const run = query?.queryFn as () => Promise<unknown>;
      await run();
    }
    expect(tenantRepository.getStats).toHaveBeenCalledWith("tenant-123");
    expect(tenantRepository.getById).toHaveBeenCalledWith("tenant-123");
  });

  it("loads the default layout initially when no saved layout exists", () => {
    const { result } = renderHook(() => useTenantOverviewViewModel());

    expect(result.current.isEditing).toBe(false);
    expect(result.current.canCustomize).toBe(true);
    expect(result.current.hasUnsavedChanges).toBe(false);
    expect(result.current.activeLayout.widgets).toHaveLength(
      DEFAULT_TENANT_OVERVIEW_LAYOUT.widgets.length,
    );
  });

  it("enters and exits edit mode properly without persisting drafts", () => {
    const { result } = renderHook(() => useTenantOverviewViewModel());

    act(() => {
      result.current.enterEditMode();
    });

    expect(result.current.isEditing).toBe(true);
    expect(result.current.hasUnsavedChanges).toBe(false);

    // Make a draft change
    act(() => {
      result.current.updateDraftLayout({
        ...result.current.activeLayout,
        widgets: result.current.activeLayout.widgets.slice(0, 3),
      });
    });

    expect(result.current.hasUnsavedChanges).toBe(true);

    // Cancel edit mode
    act(() => {
      result.current.cancelEditMode();
    });

    expect(result.current.isEditing).toBe(false);
    expect(result.current.hasUnsavedChanges).toBe(false);
    // Original layout is preserved
    expect(result.current.activeLayout.widgets).toHaveLength(
      DEFAULT_TENANT_OVERVIEW_LAYOUT.widgets.length,
    );
  });

  it("saves the custom layout to backend and client storage on saveLayout", async () => {
    const { result } = renderHook(() => useTenantOverviewViewModel());

    act(() => {
      result.current.enterEditMode();
    });

    const modifiedLayout = {
      ...result.current.activeLayout,
      widgets: [
        {
          id: "custom-quick-actions",
          widgetId: "quickActions" as const,
          colSpan: 12 as const,
          visible: true,
        },
      ],
    };

    act(() => {
      result.current.updateDraftLayout(modifiedLayout);
    });

    await act(async () => {
      await result.current.saveLayout();
    });

    expect(saveTenantDisplayPrefs).toHaveBeenCalledTimes(1);
    expect(result.current.isEditing).toBe(false);
    expect(result.current.activeLayout.widgets).toHaveLength(1);
    expect(result.current.activeLayout.widgets[0].widgetId).toBe("quickActions");
  });

  it("restores the default layout on restoreDefaultLayout", async () => {
    const { result } = renderHook(() => useTenantOverviewViewModel());

    await act(async () => {
      await result.current.restoreDefaultLayout();
    });

    expect(result.current.activeLayout.widgets).toHaveLength(
      DEFAULT_TENANT_OVERVIEW_LAYOUT.widgets.length,
    );
  });

  it("disables statsQuery and passes hasDashboardPermission: false when user lacks dashboard.view", () => {
    vi.mocked(usePermissions).mockReturnValue({
      has: vi.fn((perm: string) => perm === "tenants.view_self"),
      hasPermission: vi.fn((perm: string) => perm === "tenants.view_self"),
      canAccessPage: vi.fn(() => true),
    } as any);

    renderHook(() => useTenantOverviewViewModel());

    expect(useOverviewViewModel).toHaveBeenCalledWith(false);

    const useQueryMock = vi.mocked(useQuery);
    const statsQueryCall = useQueryMock.mock.calls.find(
      (call) => Array.isArray(call[0]?.queryKey) && call[0].queryKey[1] === "overview-stats",
    );
    expect(statsQueryCall).toBeDefined();
    expect(statsQueryCall![0].enabled).toBe(false);

    const detailsQueryCall = useQueryMock.mock.calls.find(
      (call) => Array.isArray(call[0]?.queryKey) && call[0].queryKey[1] === "overview-details",
    );
    expect(detailsQueryCall).toBeDefined();
    expect(detailsQueryCall![0].enabled).toBe(true);
  });

  it("enables statsQuery and passes hasDashboardPermission: true when user has dashboard.view", () => {
    vi.mocked(usePermissions).mockReturnValue({
      has: vi.fn((perm: string) => perm === "dashboard.view" || perm === "tenants.view_self"),
      hasPermission: vi.fn(
        (perm: string) => perm === "dashboard.view" || perm === "tenants.view_self",
      ),
      canAccessPage: vi.fn(() => true),
    } as any);

    renderHook(() => useTenantOverviewViewModel());

    expect(useOverviewViewModel).toHaveBeenCalledWith(true);

    const useQueryMock = vi.mocked(useQuery);
    const statsQueryCall = useQueryMock.mock.calls.find(
      (call) => Array.isArray(call[0]?.queryKey) && call[0].queryKey[1] === "overview-stats",
    );
    expect(statsQueryCall).toBeDefined();
    expect(statsQueryCall![0].enabled).toBe(true);
  });
});
