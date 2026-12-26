/* eslint-disable @typescript-eslint/no-explicit-any */
import { renderHook, act } from "@testing-library/react";
import { describe, expect, it, vi, beforeEach, afterEach } from "vitest";
import { useTenantOverviewViewModel } from "./useTenantOverviewViewModel";
import { useOverviewViewModel } from "./useOverviewViewModel";
import { useI18n } from "@core/providers/i18n-provider";
import { useAdminContext } from "@core/hooks/useAdminContext";
import { useCurrentTenantId } from "@core/providers/tenant-context-provider";
import { useEnhancedToast } from "@core/hooks/use-enhanced-toast";
import { usePermission, usePermissions } from "@core/hooks/use-permission";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigationStore } from "@core/navigation/store/useNavigationStore";
import {
  getTenantOverviewLayout,
  getTenantRepository,
  updateTenantOverviewLayout,
} from "@core/services/module-bridges";
import { STORAGE_KEYS } from "@core/config/storage-keys";
import type { TenantOverviewLayoutDto } from "@core/common/types/tenant-settings.types";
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
  getTenantOverviewLayout: vi.fn(),
  updateTenantOverviewLayout: vi.fn(),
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
  let storageBacking: Map<string, string>;
  let overviewLayoutData: TenantOverviewLayoutDto | null;
  let overviewLayoutRefetch: ReturnType<typeof vi.fn>;
  let toastSuccessMock: ReturnType<typeof vi.fn>;
  let toastErrorMock: ReturnType<typeof vi.fn>;
  let invalidateQueriesMock: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    vi.clearAllMocks();
    storageBacking = new Map<string, string>();
    vi.mocked(window.localStorage.getItem).mockImplementation(
      (key: string) => storageBacking.get(key) ?? null,
    );
    vi.mocked(window.localStorage.setItem).mockImplementation((key: string, value: string) => {
      storageBacking.set(key, String(value));
    });
    vi.mocked(window.localStorage.removeItem).mockImplementation((key: string) => {
      storageBacking.delete(key);
    });
    vi.mocked(window.localStorage.clear).mockImplementation(() => {
      storageBacking.clear();
    });
    localStorage.clear();

    overviewLayoutData = {
      version: 1,
      widgets: [],
      overviewLayoutJson: null,
      rowVersion: "rv-1",
    };
    overviewLayoutRefetch = vi.fn().mockResolvedValue({ data: overviewLayoutData });
    toastSuccessMock = vi.fn();
    toastErrorMock = vi.fn();
    invalidateQueriesMock = vi.fn();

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
      success: toastSuccessMock,
      error: toastErrorMock,
      info: vi.fn(),
    } as any);

    vi.mocked(usePermission).mockReturnValue(true);
    vi.mocked(usePermissions).mockReturnValue({
      has: vi.fn(() => true),
      hasPermission: vi.fn(() => true),
      canAccessPage: vi.fn(() => true),
    } as any);

    vi.mocked(useQueryClient).mockReturnValue({
      invalidateQueries: invalidateQueriesMock,
    } as any);

    vi.mocked(useQuery).mockImplementation((options: any) => {
      const key = Array.isArray(options?.queryKey) ? options.queryKey[1] : undefined;
      if (key === "overview-layout") {
        return {
          data: overviewLayoutData,
          isLoading: false,
          isRefetching: false,
          refetch: overviewLayoutRefetch,
        } as any;
      }
      return {
        data: null,
        isLoading: false,
        isRefetching: false,
        refetch: vi.fn(),
      } as any;
    });

    vi.mocked(useOverviewViewModel).mockReturnValue({
      summary: { data: null, isRefetching: false },
      loginActivity: { data: [] },
      recentActivity: { data: [] },
      hasDashboardPermission: true,
      refetchAll: vi.fn(),
    } as any);

    vi.mocked(getTenantOverviewLayout).mockResolvedValue(overviewLayoutData);
    vi.mocked(updateTenantOverviewLayout).mockImplementation(async (request) => ({
      version: request.version,
      widgets: request.widgets,
      overviewLayoutJson: JSON.stringify({ version: request.version, widgets: request.widgets }),
      rowVersion: "rv-2",
    }));
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("resolves tenant reads and overview-layout query only when the scoped queries run", async () => {
    renderHook(() => useTenantOverviewViewModel());
    expect(getTenantRepository).not.toHaveBeenCalled();
    expect(getTenantOverviewLayout).not.toHaveBeenCalled();

    for (const key of ["overview-stats", "overview-details"]) {
      const query = vi
        .mocked(useQuery)
        .mock.calls.find(([options]) => options.queryKey[1] === key)?.[0];
      expect(query?.queryKey).toEqual(["tenant", key, "tenant-123"]);
      expect(query?.enabled).toBe(true);
      const run = query?.queryFn as () => Promise<unknown>;
      await run();
    }

    const layoutQuery = vi
      .mocked(useQuery)
      .mock.calls.find(([options]) => options.queryKey[1] === "overview-layout")?.[0];
    expect(layoutQuery?.queryKey).toEqual(["tenant", "overview-layout", "tenant-123"]);
    expect(layoutQuery?.enabled).toBe(true);
    expect(layoutQuery?.queryFn).toBeTypeOf("function");
    const runLayout = layoutQuery!.queryFn as () => Promise<unknown>;
    await runLayout();

    expect(tenantRepository.getStats).toHaveBeenCalledWith("tenant-123");
    expect(tenantRepository.getById).toHaveBeenCalledWith("tenant-123");
    expect(getTenantOverviewLayout).toHaveBeenCalledTimes(1);
  });

  it("loads the default layout initially when server returns an empty widget array", () => {
    const { result } = renderHook(() => useTenantOverviewViewModel());

    expect(result.current.isEditing).toBe(false);
    expect(result.current.canCustomize).toBe(true);
    expect(result.current.hasUnsavedChanges).toBe(false);
    expect(result.current.localSettingsRequired).toBe(false);
    expect(result.current.activeLayout.widgets).toHaveLength(
      DEFAULT_TENANT_OVERVIEW_LAYOUT.widgets.length,
    );
  });

  it("enters and exits edit mode properly without persisting drafts", async () => {
    const { result } = renderHook(() => useTenantOverviewViewModel());
    await act(async () => {});

    act(() => {
      result.current.enterEditMode();
    });

    expect(result.current.isEditing).toBe(true);
    expect(result.current.hasUnsavedChanges).toBe(false);

    act(() => {
      result.current.updateDraftLayout({
        ...result.current.activeLayout,
        widgets: result.current.activeLayout.widgets.slice(0, 3),
      });
    });

    expect(result.current.hasUnsavedChanges).toBe(true);

    act(() => {
      result.current.cancelEditMode();
    });

    expect(result.current.isEditing).toBe(false);
    expect(result.current.hasUnsavedChanges).toBe(false);
    expect(result.current.activeLayout.widgets).toHaveLength(
      DEFAULT_TENANT_OVERVIEW_LAYOUT.widgets.length,
    );
    expect(updateTenantOverviewLayout).not.toHaveBeenCalled();
  });

  it("persists XOR widgets-only payload with rowVersion propagation and never touches PREF_DASHBOARD_SETTINGS", async () => {
    const getItemSpy = vi.mocked(window.localStorage.getItem);
    const setItemSpy = vi.mocked(window.localStorage.setItem);

    vi.mocked(updateTenantOverviewLayout)
      .mockResolvedValueOnce({
        version: 1,
        widgets: [
          {
            id: "custom-quick-actions",
            widgetId: "quickActions",
            colSpan: 12,
            visible: true,
          },
        ],
        overviewLayoutJson: null,
        rowVersion: "rv-2",
      })
      .mockResolvedValueOnce({
        version: 1,
        widgets: [
          {
            id: "widget-charts",
            widgetId: "activityCharts",
            colSpan: 8,
            visible: true,
            settings: { chartType: "bar" },
          },
        ],
        overviewLayoutJson: null,
        rowVersion: "rv-3",
      });

    const { result } = renderHook(() => useTenantOverviewViewModel());

    act(() => {
      result.current.enterEditMode();
      result.current.updateDraftLayout({
        version: 1,
        widgets: [
          {
            id: "custom-quick-actions",
            widgetId: "quickActions",
            colSpan: 12,
            visible: true,
          },
        ],
      });
    });

    await act(async () => {
      await result.current.saveLayout();
    });

    expect(updateTenantOverviewLayout).toHaveBeenCalledTimes(1);
    const firstPayload = vi.mocked(updateTenantOverviewLayout).mock.calls[0][0];
    expect(firstPayload).toEqual({
      version: 1,
      widgets: [
        {
          id: "custom-quick-actions",
          widgetId: "quickActions",
          colSpan: 12,
          visible: true,
        },
      ],
      rowVersion: "rv-1",
    });
    expect("overviewLayoutJson" in firstPayload).toBe(false);
    expect(result.current.isEditing).toBe(false);
    expect(result.current.activeLayout.widgets).toHaveLength(1);
    expect(result.current.activeLayout.widgets[0].widgetId).toBe("quickActions");
    expect(invalidateQueriesMock).toHaveBeenCalledWith({
      queryKey: ["tenant", "overview-layout", "tenant-123"],
    });

    // Second save must propagate the updated rowVersion ("rv-2") and sanitize settings
    act(() => {
      result.current.enterEditMode();
      result.current.updateDraftLayout({
        version: 1,
        widgets: [
          {
            id: "widget-charts",
            widgetId: "activityCharts",
            colSpan: 8,
            visible: true,
            customTitle: "   ",
            settings: { chartType: "BAR", itemLimit: 10 },
          },
          {
            id: "widget-activity",
            widgetId: "recentActivity",
            colSpan: 4,
            visible: true,
            settings: { itemLimit: 5, chartType: "line" },
          },
        ],
      });
    });

    await act(async () => {
      await result.current.saveLayout();
    });

    expect(updateTenantOverviewLayout).toHaveBeenCalledTimes(2);
    const secondPayload = vi.mocked(updateTenantOverviewLayout).mock.calls[1][0];
    expect(secondPayload.rowVersion).toBe("rv-2");
    expect("overviewLayoutJson" in secondPayload).toBe(false);
    expect(secondPayload.widgets).toEqual([
      {
        id: "widget-charts",
        widgetId: "activityCharts",
        colSpan: 8,
        visible: true,
        settings: { chartType: "bar" },
      },
      {
        id: "widget-activity",
        widgetId: "recentActivity",
        colSpan: 4,
        visible: true,
      },
    ]);

    expect(getItemSpy).not.toHaveBeenCalledWith(STORAGE_KEYS.PREF_DASHBOARD_SETTINGS);
    expect(setItemSpy).not.toHaveBeenCalledWith(
      STORAGE_KEYS.PREF_DASHBOARD_SETTINGS,
      expect.anything(),
    );
    expect(setItemSpy).toHaveBeenCalledWith(
      "scr_tenant_overview_layout_tenant-123",
      expect.any(String),
    );
  });

  it("handles 409 Tenant.LocalSettingsRequired with a non-retryable notice and zero refetch", async () => {
    const conflictError = Object.assign(new Error("Local settings required"), {
      status: 409,
      details: {
        statusCode: 409,
        errorCode: "Tenant.LocalSettingsRequired",
        message: "Initialize local tenant settings first.",
      },
    });
    vi.mocked(updateTenantOverviewLayout).mockRejectedValueOnce(conflictError);

    const { result } = renderHook(() => useTenantOverviewViewModel());

    act(() => {
      result.current.enterEditMode();
      result.current.updateDraftLayout({
        version: 1,
        widgets: [
          {
            id: "widget-hero",
            widgetId: "heroBanner",
            colSpan: 12,
            visible: true,
          },
        ],
      });
    });

    await act(async () => {
      await result.current.saveLayout();
    });

    expect(updateTenantOverviewLayout).toHaveBeenCalledTimes(1);
    expect(overviewLayoutRefetch).not.toHaveBeenCalled();
    expect(result.current.localSettingsRequired).toBe(true);
    expect(result.current.isEditing).toBe(true);
    expect(toastErrorMock).toHaveBeenCalledWith({
      title: "tenantCommandCenter.customization.localSettingsRequiredTitle",
      description: "tenantCommandCenter.customization.localSettingsRequiredDesc",
    });

    act(() => {
      result.current.cancelEditMode();
    });
    expect(result.current.localSettingsRequired).toBe(false);
  });

  it("refetches server layout and updates rowVersion on 409 ENTITY_CONCURRENCY_CONFLICT while keeping draft open", async () => {
    const conflictError = Object.assign(new Error("Concurrency conflict"), {
      status: 409,
      details: {
        statusCode: 409,
        errorCode: "ENTITY_CONCURRENCY_CONFLICT",
        message: "Overview layout settings were modified by another operation.",
      },
    });
    const refreshedSnapshot: TenantOverviewLayoutDto = {
      version: 1,
      widgets: [
        {
          id: "server-hero",
          widgetId: "heroBanner",
          colSpan: 12,
          visible: true,
        },
      ],
      overviewLayoutJson: null,
      rowVersion: "rv-server-2",
    };
    overviewLayoutRefetch.mockResolvedValueOnce({ data: refreshedSnapshot });
    vi.mocked(updateTenantOverviewLayout)
      .mockRejectedValueOnce(conflictError)
      .mockResolvedValueOnce({
        version: 1,
        widgets: [
          {
            id: "draft-actions",
            widgetId: "quickActions",
            colSpan: 6,
            visible: true,
          },
        ],
        overviewLayoutJson: null,
        rowVersion: "rv-server-3",
      });

    const { result } = renderHook(() => useTenantOverviewViewModel());

    act(() => {
      result.current.enterEditMode();
      result.current.updateDraftLayout({
        version: 1,
        widgets: [
          {
            id: "draft-actions",
            widgetId: "quickActions",
            colSpan: 6,
            visible: true,
          },
        ],
      });
    });

    await act(async () => {
      await result.current.saveLayout();
    });

    expect(overviewLayoutRefetch).toHaveBeenCalledTimes(1);
    expect(result.current.isEditing).toBe(true);
    expect(result.current.localSettingsRequired).toBe(false);
    expect(result.current.activeLayout.widgets[0].widgetId).toBe("quickActions");
    expect(toastErrorMock).toHaveBeenCalledWith({
      title: "tenantCommandCenter.customization.concurrencyConflictTitle",
      description: "tenantCommandCenter.customization.concurrencyConflictDesc",
    });

    // Retrying after reviewing sends the refreshed server rowVersion
    await act(async () => {
      await result.current.saveLayout();
    });

    expect(vi.mocked(updateTenantOverviewLayout).mock.calls[1][0].rowVersion).toBe("rv-server-2");
    expect(result.current.isEditing).toBe(false);
  });

  it("blocks saveLayout and restoreDefaultLayout when isImpersonating is true", async () => {
    vi.mocked(useAdminContext).mockReturnValue({
      activeTenantId: "tenant-123",
      activeTenantName: "Acme Sports",
      isImpersonating: true,
    } as any);

    const { result } = renderHook(() => useTenantOverviewViewModel());
    expect(result.current.canCustomize).toBe(false);

    await act(async () => {
      await result.current.saveLayout();
      await result.current.restoreDefaultLayout();
    });

    expect(updateTenantOverviewLayout).not.toHaveBeenCalled();
  });

  it("restores the default layout via PUT with XOR payload and clears tenant-scoped cache", async () => {
    const removeItemSpy = vi.mocked(window.localStorage.removeItem);
    localStorage.setItem(
      "scr_tenant_overview_layout_tenant-123",
      JSON.stringify({
        version: 1,
        widgets: [{ id: "w1", widgetId: "heroBanner", colSpan: 12, visible: true }],
      }),
    );

    const { result } = renderHook(() => useTenantOverviewViewModel());

    await act(async () => {
      await result.current.restoreDefaultLayout();
    });

    expect(updateTenantOverviewLayout).toHaveBeenCalledTimes(1);
    const payload = vi.mocked(updateTenantOverviewLayout).mock.calls[0][0];
    expect(payload.version).toBe(1);
    expect(payload.rowVersion).toBe("rv-1");
    expect(payload.widgets).toHaveLength(DEFAULT_TENANT_OVERVIEW_LAYOUT.widgets.length);
    expect("overviewLayoutJson" in payload).toBe(false);
    expect(removeItemSpy).toHaveBeenCalledWith("scr_tenant_overview_layout_tenant-123");
    expect(localStorage.getItem("scr_tenant_overview_layout_tenant-123")).toBeNull();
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

  it("disables GET overview-layout, ignores cached custom layout, and blocks customization without tenant_settings.view", async () => {
    localStorage.setItem(
      "scr_tenant_overview_layout_tenant-123",
      JSON.stringify({
        version: 1,
        widgets: [
          {
            id: "secret-widget",
            widgetId: "heroBanner",
            colSpan: 12,
            visible: true,
            customTitle: "Executive Secret Board",
          },
        ],
      }),
    );
    vi.mocked(usePermission).mockReturnValue(true); // tenant_settings.update only
    vi.mocked(usePermissions).mockReturnValue({
      has: vi.fn((perm: string) => perm === "dashboard.view"),
      hasPermission: vi.fn((perm: string) => perm === "dashboard.view"),
      canAccessPage: vi.fn(() => true),
    } as any);

    const { result } = renderHook(() => useTenantOverviewViewModel());
    await act(async () => {});

    const layoutQueryCall = vi
      .mocked(useQuery)
      .mock.calls.find(
        (call) => Array.isArray(call[0]?.queryKey) && call[0].queryKey[1] === "overview-layout",
      );
    expect(layoutQueryCall).toBeDefined();
    expect(layoutQueryCall![0].enabled).toBe(false);
    expect(result.current.canCustomize).toBe(false);
    expect(result.current.activeLayout.widgets).toHaveLength(
      DEFAULT_TENANT_OVERVIEW_LAYOUT.widgets.length,
    );
    expect(result.current.activeLayout.widgets[0].customTitle).toBeUndefined();

    act(() => {
      result.current.enterEditMode();
    });
    expect(result.current.isEditing).toBe(false);
  });

  it("survives restricted localStorage read/write errors without crashing or firing false save errors", async () => {
    vi.mocked(window.localStorage.getItem).mockImplementation(() => {
      throw new DOMException("Access denied", "SecurityError");
    });
    vi.mocked(window.localStorage.setItem).mockImplementation(() => {
      throw new DOMException("Storage full", "QuotaExceededError");
    });
    vi.mocked(window.localStorage.removeItem).mockImplementation(() => {
      throw new DOMException("Access denied", "SecurityError");
    });

    const { result } = renderHook(() => useTenantOverviewViewModel());
    await act(async () => {});

    expect(result.current.activeLayout.widgets).toHaveLength(
      DEFAULT_TENANT_OVERVIEW_LAYOUT.widgets.length,
    );

    act(() => {
      result.current.enterEditMode();
      result.current.updateDraftLayout({
        version: 1,
        widgets: [{ id: "w1", widgetId: "quickActions", colSpan: 12, visible: true }],
      });
    });

    await act(async () => {
      await result.current.saveLayout();
    });

    expect(updateTenantOverviewLayout).toHaveBeenCalledTimes(1);
    expect(result.current.isEditing).toBe(false);
    expect(toastErrorMock).not.toHaveBeenCalled();
    expect(toastSuccessMock).toHaveBeenCalledTimes(1);
  });

  it("tears down edit mode, library, and unsaved draft when canCustomize transitions to false mid-session", async () => {
    const { result, rerender } = renderHook(() => useTenantOverviewViewModel());
    await act(async () => {});

    act(() => {
      result.current.enterEditMode();
      result.current.setIsLibraryOpen(true);
      result.current.updateDraftLayout({
        version: 1,
        widgets: [{ id: "w1", widgetId: "quickActions", colSpan: 12, visible: true }],
      });
    });
    expect(result.current.isEditing).toBe(true);
    expect(result.current.isLibraryOpen).toBe(true);
    expect(result.current.hasUnsavedChanges).toBe(true);

    // Simulate live impersonation start or SignalR role downgrade
    vi.mocked(useAdminContext).mockReturnValue({
      activeTenantId: "tenant-123",
      activeTenantName: "Acme Sports",
      isImpersonating: true,
    } as any);

    await act(async () => {
      rerender();
    });

    expect(result.current.canCustomize).toBe(false);
    expect(result.current.isEditing).toBe(false);
    expect(result.current.isLibraryOpen).toBe(false);
    expect(result.current.localSettingsRequired).toBe(false);
    expect(result.current.hasUnsavedChanges).toBe(false);
  });

  it("refetches rowVersion before PUT when Save or Restore is clicked before initial GET completes", async () => {
    overviewLayoutData = null;
    overviewLayoutRefetch.mockResolvedValue({
      data: {
        version: 1,
        widgets: [],
        overviewLayoutJson: null,
        rowVersion: "rv-fast-1",
      },
    });

    const { result } = renderHook(() => useTenantOverviewViewModel());

    act(() => {
      result.current.enterEditMode();
      result.current.updateDraftLayout({
        version: 1,
        widgets: [{ id: "w1", widgetId: "quickActions", colSpan: 6, visible: true }],
      });
    });

    await act(async () => {
      await result.current.saveLayout();
    });

    expect(overviewLayoutRefetch).toHaveBeenCalledTimes(1);
    expect(updateTenantOverviewLayout).toHaveBeenCalledTimes(1);
    expect(vi.mocked(updateTenantOverviewLayout).mock.calls[0][0].rowVersion).toBe("rv-fast-1");

    // Verify restoreDefaultLayout also refetches rowVersion on a fresh pre-GET mount
    overviewLayoutRefetch.mockResolvedValue({
      data: {
        version: 1,
        widgets: [],
        overviewLayoutJson: null,
        rowVersion: "rv-fast-restore",
      },
    });
    const { result: restoreResult } = renderHook(() => useTenantOverviewViewModel());
    await act(async () => {
      await restoreResult.current.restoreDefaultLayout();
    });
    expect(overviewLayoutRefetch).toHaveBeenCalledTimes(2);
    expect(vi.mocked(updateTenantOverviewLayout).mock.calls[1][0].rowVersion).toBe(
      "rv-fast-restore",
    );
  });

  it("filters activeLayout widgets fail-closed when the user lacks dashboard.view permission", () => {
    vi.mocked(usePermissions).mockReturnValue({
      has: vi.fn((perm: string) => perm === "tenants.view_self"),
      hasPermission: vi.fn((perm: string) => perm === "tenants.view_self"),
      canAccessPage: vi.fn(() => true),
    } as any);

    const { result } = renderHook(() => useTenantOverviewViewModel());
    expect(result.current.activeLayout.widgets).toHaveLength(0);
    expect(result.current.widgetAccess.hasPermission("dashboard.view")).toBe(false);
    expect(result.current.widgetAccess.isModuleEnabled?.("venue")).toBe(false);
  });

  it("surfaces offline-cache provenance when localStorage layout hydrates before server confirmation and flips to server once resolved", async () => {
    overviewLayoutData = null;
    localStorage.setItem(
      "scr_tenant_overview_layout_tenant-123",
      JSON.stringify({
        version: 1,
        widgets: [{ id: "cached-w1", widgetId: "activityCharts", colSpan: 8, visible: true }],
      }),
    );

    const { result, rerender } = renderHook(() => useTenantOverviewViewModel());
    expect(result.current.layoutProvenance).toBe("offline-cache");
    expect(result.current.isLayoutFromOfflineCache).toBe(true);

    overviewLayoutData = {
      version: 1,
      widgets: [{ id: "server-w1", widgetId: "heroBanner", colSpan: 12, visible: true }],
      overviewLayoutJson: null,
      rowVersion: "rv-live-1",
    };

    await act(async () => {
      rerender();
    });

    expect(result.current.layoutProvenance).toBe("server");
    expect(result.current.isLayoutFromOfflineCache).toBe(false);
    expect(result.current.activeLayout.widgets[0].widgetId).toBe("heroBanner");
  });

  it("fences prior-tenant summary/stats/activity behind scope-switch during tenant transitions", async () => {
    vi.mocked(useOverviewViewModel).mockReturnValue({
      summary: {
        status: "success",
        fetchStatus: "idle",
        data: { totalAdmins: 7, activeAdmins: 6, failedLogins24h: 0 },
        error: null,
        isFetching: false,
        isRefetching: false,
        refetch: vi.fn(),
      },
      loginActivity: {
        status: "success",
        fetchStatus: "idle",
        data: [{ date: "2026-12-01", successCount: 5, failedCount: 0 }],
        error: null,
        isFetching: false,
        refetch: vi.fn(),
      },
      recentActivity: {
        status: "success",
        fetchStatus: "idle",
        data: [],
        error: null,
        isFetching: false,
        refetch: vi.fn(),
      },
      hasDashboardPermission: true,
      refetchAll: vi.fn(),
    } as any);

    const { result, rerender } = renderHook(() => useTenantOverviewViewModel());
    expect(result.current.summaryUiState.state).toBe("ready");
    expect(result.current.data.kpis.operationalUsers.value).toBe(7);

    // Switch tenant while prior query payload is still in transit (placeholder/stale)
    vi.mocked(useCurrentTenantId).mockReturnValue("tenant-999");
    vi.mocked(useAdminContext).mockReturnValue({
      activeTenantId: "tenant-999",
      activeTenantName: "Tenant 999",
      isImpersonating: false,
    } as any);
    vi.mocked(useOverviewViewModel).mockReturnValue({
      summary: {
        status: "pending",
        fetchStatus: "fetching",
        data: { totalAdmins: 7, activeAdmins: 6, failedLogins24h: 0 },
        error: null,
        isFetching: true,
        isPlaceholderData: true,
        isRefetching: false,
        refetch: vi.fn(),
      },
      loginActivity: {
        status: "pending",
        fetchStatus: "fetching",
        data: undefined,
        error: null,
        isFetching: true,
        refetch: vi.fn(),
      },
      recentActivity: {
        status: "pending",
        fetchStatus: "fetching",
        data: undefined,
        error: null,
        isFetching: true,
        refetch: vi.fn(),
      },
      hasDashboardPermission: true,
      refetchAll: vi.fn(),
    } as any);

    await act(async () => {
      rerender();
    });

    expect(result.current.isScopeSwitching).toBe(true);
    expect(result.current.summaryUiState.state).toBe("scope-switch");
    expect(result.current.summaryUiState.safeData).toBeUndefined();
    expect(result.current.data.kpis.operationalUsers.value).toBe(0);
    expect(result.current.safeLoginActivity).toBeUndefined();
  });

  it("classifies loading, error, denied, confirmed-empty, and background-refresh widget states accurately", () => {
    vi.mocked(useQuery).mockImplementation((options: any) => {
      const key = Array.isArray(options?.queryKey) ? options.queryKey[1] : undefined;
      if (key === "overview-stats") {
        return {
          status: "error",
          fetchStatus: "idle",
          data: undefined,
          error: { status: 403, message: "Forbidden" },
          isLoading: false,
          isFetching: false,
          isRefetching: false,
          refetch: vi.fn(),
        } as any;
      }
      if (key === "overview-layout") {
        return {
          status: "success",
          fetchStatus: "fetching",
          data: overviewLayoutData,
          error: null,
          isLoading: false,
          isFetching: true,
          isRefetching: true,
          refetch: overviewLayoutRefetch,
        } as any;
      }
      return {
        status: "pending",
        fetchStatus: "fetching",
        data: undefined,
        error: null,
        isLoading: true,
        isFetching: true,
        isRefetching: false,
        refetch: vi.fn(),
      } as any;
    });

    vi.mocked(useOverviewViewModel).mockReturnValue({
      summary: {
        status: "error",
        fetchStatus: "idle",
        data: undefined,
        error: new Error("Telemetry timeout"),
        isFetching: false,
        isRefetching: false,
        refetch: vi.fn(),
      },
      loginActivity: {
        status: "success",
        fetchStatus: "idle",
        data: [],
        error: null,
        isFetching: false,
        refetch: vi.fn(),
      },
      recentActivity: {
        status: "pending",
        fetchStatus: "fetching",
        data: undefined,
        error: null,
        isFetching: true,
        refetch: vi.fn(),
      },
      hasDashboardPermission: true,
      refetchAll: vi.fn(),
    } as any);

    const { result } = renderHook(() => useTenantOverviewViewModel());
    expect(result.current.statsUiState.state).toBe("denied");
    expect(result.current.detailsUiState.state).toBe("initial-loading");
    expect(result.current.overviewLayoutUiState.state).toBe("background-refresh");
    expect(result.current.summaryUiState.state).toBe("error");
    expect(result.current.widgetUiStates.kpiCards.state).toBe("error");
    expect(result.current.widgetUiStates.usageGrid.state).toBe("error");
    expect(result.current.loginActivityUiState.state).toBe("confirmed-empty");
    expect(result.current.recentActivityUiState.state).toBe("initial-loading");
  });

  it("keeps usageGrid and kpiCards ready from summary fallback when stats fails", () => {
    vi.mocked(useQuery).mockImplementation((options: any) => {
      const key = Array.isArray(options?.queryKey) ? options.queryKey[1] : undefined;
      if (key === "overview-stats") {
        return {
          status: "error",
          fetchStatus: "idle",
          data: undefined,
          error: new Error("Stats unavailable"),
          isLoading: false,
          isFetching: false,
          isRefetching: false,
          refetch: vi.fn(),
        } as any;
      }
      return {
        status: "success",
        fetchStatus: "idle",
        data: key === "overview-layout" ? overviewLayoutData : null,
        error: null,
        isLoading: false,
        isFetching: false,
        isRefetching: false,
        refetch: key === "overview-layout" ? overviewLayoutRefetch : vi.fn(),
      } as any;
    });

    vi.mocked(useOverviewViewModel).mockReturnValue({
      summary: {
        status: "success",
        fetchStatus: "idle",
        data: { totalAdmins: 5, activeAdmins: 4, failedLogins24h: 0 },
        error: null,
        isFetching: false,
        isRefetching: false,
        refetch: vi.fn(),
      },
      loginActivity: {
        status: "success",
        fetchStatus: "idle",
        data: [],
        error: null,
        isFetching: false,
        refetch: vi.fn(),
      },
      recentActivity: {
        status: "success",
        fetchStatus: "idle",
        data: [],
        error: null,
        isFetching: false,
        refetch: vi.fn(),
      },
      hasDashboardPermission: true,
      refetchAll: vi.fn(),
    } as any);

    const { result } = renderHook(() => useTenantOverviewViewModel());
    expect(result.current.statsUiState.state).toBe("error");
    expect(result.current.widgetUiStates.kpiCards.state).toBe("ready");
    expect(result.current.widgetUiStates.usageGrid.state).toBe("ready");
  });

  it("treats locked workspaceGroups as disabled and unlocked matching workspaceKey as enabled in widgetAccess.isModuleEnabled", () => {
    const previousGroups = useNavigationStore.getState().workspaceGroups;
    useNavigationStore.setState({
      workspaceGroups: [
        { workspaceKey: "venue", isLocked: false },
        { workspaceKey: "academy", isLocked: true },
      ] as any,
    });
    try {
      const { result } = renderHook(() => useTenantOverviewViewModel());
      expect(result.current.widgetAccess.isModuleEnabled?.("venue")).toBe(true);
      expect(result.current.widgetAccess.isModuleEnabled?.("academy")).toBe(false);
      expect(result.current.widgetAccess.isModuleEnabled?.("crm")).toBe(false);
    } finally {
      useNavigationStore.setState({ workspaceGroups: previousGroups });
    }
  });
});
