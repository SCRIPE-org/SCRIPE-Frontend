import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { STORAGE_KEYS } from "@core/config/storage-keys";
import { MenuItem } from "../../../domain/entities/MenuItem";
import { WorkspaceGroup } from "../../../domain/entities/WorkspaceGroup";
import { useNavigationStore } from "../../../store/useNavigationStore";

const { mockSetWorkspaceStartPage, mockResetWorkspaceStartPage, mockRefreshNavigation, mockToast } =
  vi.hoisted(() => ({
    mockSetWorkspaceStartPage: vi.fn(),
    mockResetWorkspaceStartPage: vi.fn(),
    mockRefreshNavigation: vi.fn(),
    mockToast: vi.fn(),
  }));

let mockPermissionsState = {
  canAccessPage: () => true,
  isSuperAdmin: false,
  isPlatformSuperAdmin: false,
  isTenantSuperAdmin: false,
};

vi.mock("@core/di", () => ({
  getCoreContainer: () => ({
    navigationRepository: {
      setWorkspaceStartPage: mockSetWorkspaceStartPage,
      resetWorkspaceStartPage: mockResetWorkspaceStartPage,
    },
  }),
}));

vi.mock("@core/providers/permission-provider", () => ({
  usePermissions: () => mockPermissionsState,
}));

vi.mock("@core/providers/navigation-provider", () => ({
  useOptionalNavigation: () => ({
    refreshNavigation: mockRefreshNavigation,
  }),
}));

vi.mock("@core/hooks/use-enhanced-toast", () => ({
  toast: mockToast,
}));

import { useRailStartPageToggle } from "../useRailStartPageToggle";

function createLeaf(overrides: Partial<ConstructorParameters<typeof MenuItem>[0]> = {}) {
  return new MenuItem({
    id: "leaf-1",
    slug: "crm-leads",
    name: "Leads",
    nameEn: "Leads",
    nameAr: "العملاء",
    href: "/crm/leads",
    icon: "users",
    order: 1,
    resource: "crm.leads",
    actions: { canView: true, canCreate: true, canUpdate: true, canDelete: true },
    children: [],
    ...overrides,
  });
}

function createWorkspace(overrides: Partial<ConstructorParameters<typeof WorkspaceGroup>[0]> = {}) {
  return new WorkspaceGroup({
    workspaceId: "ws-crm",
    workspaceKey: "crm",
    workspaceNameEn: "CRM",
    workspaceNameAr: "المبيعات",
    workspaceIcon: "briefcase",
    workspaceSortOrder: 1,
    colorHue: 210,
    colorChroma: 0.14,
    workspaceType: "Module",
    menuItems: [],
    isLocked: false,
    homeRoute: "/crm/dashboard",
    platformHomeRoute: null,
    isPinned: false,
    pinSortOrder: null,
    accessibleItemCount: 2,
    effectiveHomeRoute: "/crm/dashboard",
    effectiveHomeSource: "WorkspaceHome",
    effectiveHomeMenuSlug: "crm-dashboard",
    isEffectiveHomeEnforced: false,
    enforcingRoleName: null,
    ...overrides,
  });
}

describe("useRailStartPageToggle (@core/navigation FE-040 relocated hook)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    sessionStorage.clear();
    mockPermissionsState = {
      canAccessPage: () => true,
      isSuperAdmin: false,
      isPlatformSuperAdmin: false,
      isTenantSuperAdmin: false,
    };
    mockSetWorkspaceStartPage.mockResolvedValue({ route: "/crm/leads" });
    mockResetWorkspaceStartPage.mockResolvedValue(undefined);
    mockRefreshNavigation.mockResolvedValue(undefined);
  });

  afterEach(() => {
    sessionStorage.clear();
    useNavigationStore.setState({ workspaces: new Map() });
  });

  it("hides action when impersonating via sessionStorage", () => {
    sessionStorage.setItem(STORAGE_KEYS.IMPERSONATING, "true");
    const leaf = createLeaf();
    const workspace = createWorkspace({ menuItems: [leaf] });

    const { result } = renderHook(() =>
      useRailStartPageToggle({
        activeWorkspace: workspace,
        activeRootItem: leaf,
        rootMenuItems: [leaf],
        pathname: "/crm/leads",
        language: "en",
        t: (k) => k,
      }),
    );

    expect(result.current.kind).toBe("hidden");
  });

  it("returns locked state for non-super-admins when effective home is role-enforced", () => {
    const leaf = createLeaf();
    const workspace = createWorkspace({
      menuItems: [leaf],
      isEffectiveHomeEnforced: true,
      enforcingRoleName: "Sales Director",
    });

    const { result } = renderHook(() =>
      useRailStartPageToggle({
        activeWorkspace: workspace,
        activeRootItem: leaf,
        rootMenuItems: [leaf],
        pathname: "/crm/leads",
        language: "en",
        t: (k) => k,
      }),
    );

    expect(result.current.kind).toBe("locked");
    expect(result.current.enforcingRoleName).toBe("Sales Director");
  });

  it("sets and resets workspace start page through navigationRepository and refreshes navigation", async () => {
    const leaf = createLeaf();
    const workspace = createWorkspace({ menuItems: [leaf] });

    const { result } = renderHook(() =>
      useRailStartPageToggle({
        activeWorkspace: workspace,
        activeRootItem: leaf,
        rootMenuItems: [leaf],
        pathname: "/crm/leads",
        language: "en",
        t: (k) => k,
      }),
    );

    expect(result.current.kind).toBe("settable");

    await act(async () => {
      await result.current.onSetAsStartPage();
    });

    expect(mockSetWorkspaceStartPage).toHaveBeenCalledWith("crm", "menu:crm-leads");
    expect(mockRefreshNavigation).toHaveBeenCalledTimes(1);

    await act(async () => {
      await result.current.onResetStartPage();
    });

    expect(mockResetWorkspaceStartPage).toHaveBeenCalledWith("crm");
    expect(mockRefreshNavigation).toHaveBeenCalledTimes(2);
  });
});
