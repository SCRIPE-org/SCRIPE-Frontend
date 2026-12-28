import React from "react";
import { act, fireEvent, render, screen } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { afterAll, afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { MenuItem, WorkspaceGroup } from "@core/navigation";
import { sweepScopedPreferenceStorage } from "@core/common/session-cleanup-registry";
import { useAppStore } from "@core/store/useAppStore";
import { ScripeMainLayout } from "../ScripeMainLayout";
import {
  MAX_SIDEBAR_PINS_PER_WORKSPACE,
  readRecentPages,
  readWorkspaceSidebarPins,
  recordRecentPage,
} from "../adaptive-shell-preferences";

let mockPathname = "/user/users";
let mockActiveWorkspace: WorkspaceGroup | null = null;
let mockWorkspaces: WorkspaceGroup[] = [];
let mockRootMenuItems: MenuItem[] = [];
let mockCanAccessPage: (href: string) => boolean = () => true;
const mockSwitchWorkspace = vi.fn();
const mockGoBackWorkspace = vi.fn();
const mockSetActiveWorkspace = vi.fn();
const mockRouterPush = vi.fn();
const mockRouterBack = vi.fn();
const mockRouterPrefetch = vi.fn();

vi.mock("@core/routing/navigation", () => ({
  usePathname: () => mockPathname,
  useRouter: () => ({
    push: mockRouterPush,
    replace: vi.fn(),
    prefetch: mockRouterPrefetch,
    back: mockRouterBack,
  }),
  useSearchParams: () => new URLSearchParams(),
}));

vi.mock("@core/providers/i18n-provider", () => ({
  useI18n: () => ({
    language: "en",
    direction: "ltr",
    setLanguage: vi.fn(),
    t: (key: string, params?: Record<string, string>) => {
      if (!params) return key;
      return Object.entries(params).reduce((acc, [k, v]) => acc.replace(`{${k}}`, String(v)), key);
    },
  }),
}));

vi.mock("@core/providers/workspace-provider", () => ({
  useWorkspace: () => ({
    workspaceGroups: mockWorkspaces,
    activeWorkspace: mockActiveWorkspace,
    setActiveWorkspace: mockSetActiveWorkspace,
    rootMenuItems: mockRootMenuItems,
    activeRootItem: null,
    setActiveRootItemId: vi.fn(),
    accentColor: null,
    isLoading: false,
    isWorkspaceLoading: false,
    isModuleMode: false,
    previousWorkspaceKey: null,
    goBack: vi.fn(),
    switchToModuleWorkspace: vi.fn(),
    switchToModuleWorkspaceByKey: vi.fn(),
    togglePin: vi.fn(),
    userWorkspaces: mockWorkspaces,
    moduleWorkspaces: [],
  }),
}));

vi.mock("@core/providers/settings-provider", () => ({
  useSettings: () => ({
    showBreadcrumbs: true,
    showNotifications: false,
    collapsibleSidebar: true,
    showFooter: true,
    showUserAvatar: true,
  }),
}));

vi.mock("@core/providers/permission-provider", () => ({
  usePermissions: () => ({
    hasPermission: () => true,
    hasAnyPermission: () => true,
    hasAllPermissions: () => true,
    canAccessPage: (href: string) => mockCanAccessPage(href),
    isSuperUser: false,
    isPlatformSuperUser: false,
    isTenantSuperUser: false,
    permissions: [],
    roles: [],
  }),
}));

vi.mock("@core/hooks/useUserContext", () => ({
  useUserContext: () => ({
    contextType: "tenant",
    isPlatform: false,
    isTenant: true,
    isImpersonating: false,
    activeTenantId: "tenant-ahly-1",
    activeTenantName: "Al-Ahly Sports Club",
    isHydrated: true,
  }),
}));

vi.mock("@core/ui/layout/shared/use-workspace-transition", () => ({
  useWorkspaceTransition: () => ({
    loaderState: {
      show: false,
      workspaceName: "",
      workspaceAbbr: "",
      accentColor: null,
    },
    switchWorkspace: mockSwitchWorkspace,
    goBackWorkspace: mockGoBackWorkspace,
  }),
}));

function setViewportWidth(width: number) {
  Object.defineProperty(window, "innerWidth", {
    writable: true,
    configurable: true,
    value: width,
  });
  act(() => {
    window.dispatchEvent(new Event("resize"));
  });
}

function makeMenuItems(): MenuItem[] {
  return [
    new MenuItem({
      id: "overview",
      slug: "overview",
      name: "Overview",
      nameEn: "Overview",
      nameAr: "نظرة عامة",
      href: "/overview",
      icon: "LayoutDashboard",
      order: 1,
      resource: null,
      actions: { canView: true, canCreate: false, canUpdate: false, canDelete: false },
      children: [],
    }),
    new MenuItem({
      id: "identity",
      slug: "identity-access",
      name: "Identity & Access",
      nameEn: "Identity & Access",
      nameAr: "الهوية والصلاحيات",
      href: "#",
      icon: "ShieldCheck",
      order: 2,
      resource: null,
      actions: null,
      children: [
        {
          id: "users",
          slug: "users",
          name: "Users",
          nameEn: "Users",
          nameAr: "المستخدمون",
          href: "/user/users",
          icon: "Users",
          order: 1,
          resource: "users",
          actions: { canView: true, canCreate: true, canUpdate: true, canDelete: false },
          children: [],
        },
        {
          id: "roles",
          slug: "roles",
          name: "Roles",
          nameEn: "Roles",
          nameAr: "الأدوار",
          href: "/user/roles",
          icon: "KeyRound",
          order: 2,
          resource: "roles",
          actions: { canView: true, canCreate: true, canUpdate: true, canDelete: false },
          children: [],
        },
        {
          id: "permissions",
          slug: "permissions",
          name: "Permissions",
          nameEn: "Permissions",
          nameAr: "الصلاحيات",
          href: "/user/permissions",
          icon: "Lock",
          order: 3,
          resource: "permissions",
          actions: { canView: true, canCreate: false, canUpdate: false, canDelete: false },
          children: [],
        },
        {
          id: "audit",
          slug: "audit",
          name: "Audit Logs",
          nameEn: "Audit Logs",
          nameAr: "سجلات التدقيق",
          href: "/user/audit",
          icon: "FileText",
          order: 4,
          resource: "audit",
          actions: { canView: true, canCreate: false, canUpdate: false, canDelete: false },
          children: [],
        },
      ],
    }),
  ];
}

function makeWorkspaces(menus: MenuItem[]): WorkspaceGroup[] {
  return [
    new WorkspaceGroup({
      workspaceId: "ws-user",
      workspaceKey: "user",
      workspaceNameEn: "Operations",
      workspaceNameAr: "الإدارة",
      workspaceIcon: "ShieldCheck",
      workspaceSortOrder: 1,
      colorHue: null,
      colorChroma: null,
      workspaceType: "User",
      menuItems: menus,
      isLocked: false,
      homeRoute: "/overview",
      platformHomeRoute: "/overview",
      isPinned: false,
      pinSortOrder: null,
      accessibleItemCount: 5,
    }),
    new WorkspaceGroup({
      workspaceId: "ws-crm",
      workspaceKey: "crm",
      workspaceNameEn: "CRM & Sales",
      workspaceNameAr: "المبيعات والعملاء",
      workspaceIcon: "Briefcase",
      workspaceSortOrder: 2,
      colorHue: null,
      colorChroma: null,
      workspaceType: "Module",
      menuItems: [],
      isLocked: false,
      homeRoute: "/crm",
      platformHomeRoute: "/crm",
      isPinned: false,
      pinSortOrder: null,
      accessibleItemCount: 4,
    }),
  ];
}

function createStorageShim(): Storage {
  const map = new Map<string, string>();
  return {
    get length() {
      return map.size;
    },
    clear: () => map.clear(),
    getItem: (key: string) => (map.has(key) ? (map.get(key) ?? null) : null),
    key: (index: number) => Array.from(map.keys())[index] ?? null,
    removeItem: (key: string) => {
      map.delete(key);
    },
    setItem: (key: string, value: string) => {
      map.set(key, String(value));
    },
  };
}

describe("ScripeMainLayout Enhancements & Sidebar Polish (SCRIPE-836)", () => {
  const originalScrollIntoView = Element.prototype.scrollIntoView;
  const origLS = Object.getOwnPropertyDescriptor(window, "localStorage");

  beforeEach(() => {
    vi.clearAllMocks();
    Object.defineProperty(window, "localStorage", {
      value: createStorageShim(),
      configurable: true,
    });
    Element.prototype.scrollIntoView = vi.fn();
    mockPathname = "/user/users";
    mockCanAccessPage = () => true;
    mockRootMenuItems = makeMenuItems();
    mockWorkspaces = makeWorkspaces(mockRootMenuItems);
    mockActiveWorkspace = mockWorkspaces[0] ?? null;
    useAppStore.setState({
      user: {
        id: "user-1",
        username: "seif",
        firstName: "Seif",
        lastName: "Moustafa",
        fullName: "Seif Moustafa",
        displayName: "Seif Moustafa",
        phoneNumber: "+201000000000",
        userTypeName: "User",
        tenantId: "tenant-ahly-1",
        principalType: "user",
        isOperationalUser: true,
      },
    });
    setViewportWidth(1440);
  });

  afterEach(() => {
    Element.prototype.scrollIntoView = originalScrollIntoView;
    document.documentElement.removeAttribute("data-reduced-motion");
  });

  afterAll(() => {
    if (origLS) {
      Object.defineProperty(window, "localStorage", origLS);
    }
  });

  it("supports Ctrl/Cmd+B sidebar toggle and Ctrl/Cmd+\\ focus mode while ignoring editable inputs, textareas, selects, and contentEditable", () => {
    render(
      <ScripeMainLayout>
        <div data-testid="editable-host">
          <input data-testid="test-input" aria-label="Text input" />
          <textarea data-testid="test-textarea" aria-label="Text area" />
          <select data-testid="test-select" aria-label="Select box">
            <option value="a">A</option>
          </select>
          <div data-testid="test-editable" contentEditable suppressContentEditableWarning>
            Editable
          </div>
        </div>
      </ScripeMainLayout>,
    );

    const shell = screen.getByTestId("adaptive-shell-layout");
    expect(shell).toHaveAttribute("data-nav-mode", "expanded");

    // Editable targets must NOT trigger sidebar or focus shortcuts
    for (const id of ["test-input", "test-textarea", "test-select", "test-editable"]) {
      const target = screen.getByTestId(id);
      fireEvent.keyDown(target, { ctrlKey: true, code: "KeyB", key: "b" });
      fireEvent.keyDown(target, { ctrlKey: true, code: "Backslash", key: "\\" });
      expect(shell).toHaveAttribute("data-nav-mode", "expanded");
    }

    // Ctrl+B (and Arabic layout via code: KeyB) toggles expanded <-> rail
    fireEvent.keyDown(document, { ctrlKey: true, code: "KeyB", key: "لا" });
    expect(shell).toHaveAttribute("data-nav-mode", "rail");
    fireEvent.keyDown(document, { metaKey: true, code: "KeyB", key: "b" });
    expect(shell).toHaveAttribute("data-nav-mode", "expanded");

    // Ctrl+\ and Cmd+\ toggle Focus Mode on and off
    fireEvent.keyDown(document, { ctrlKey: true, code: "Backslash", key: "\\" });
    expect(shell).toHaveAttribute("data-nav-mode", "focus");
    expect(screen.getByTestId("adaptive-exit-focus")).toBeInTheDocument();

    fireEvent.keyDown(document, { metaKey: true, code: "Backslash", key: "\\" });
    expect(shell).toHaveAttribute("data-nav-mode", "expanded");
    expect(screen.queryByTestId("adaptive-exit-focus")).not.toBeInTheDocument();
  });

  it("renders cleaned sidebar footer quick-tools menu with shortcut hints and zero static version clutter", async () => {
    render(
      <ScripeMainLayout>
        <div>Footer Test</div>
      </ScripeMainLayout>,
    );

    const footerTools = screen.getByTestId("adaptive-footer-tools");
    footerTools.focus();
    fireEvent.keyDown(footerTools, { key: "Enter" });

    const focusItem = await screen.findByTestId("adaptive-footer-focus-mode");
    expect(focusItem).toHaveTextContent("Ctrl+\\");

    const sidebarToggleItem = screen.getByTestId("adaptive-footer-sidebar-toggle");
    expect(sidebarToggleItem).toHaveTextContent("Ctrl+B");

    const allWorkspacesLink = screen.getByTestId("adaptive-footer-all-workspaces");
    expect(allWorkspacesLink).toHaveAttribute("href", "/hub");

    const prefsLink = screen.getByTestId("adaptive-footer-preferences");
    expect(prefsLink).toHaveAttribute("href", "/account/preferences");

    expect(screen.queryByText(/platform version/i)).not.toBeInTheDocument();
    expect(screen.getByTestId("adaptive-footer")).toHaveTextContent("app.version");
  });

  it("surfaces Recent Pages and Quick Workspace Switch in AdaptiveSearchPalette when query is empty, filters them out when typing, and clears on logout", async () => {
    recordRecentPage({
      tenantId: "tenant-ahly-1",
      userId: "user-1",
      href: "/user/roles",
      label: "Roles",
      workspaceKey: "user",
    });

    render(
      <ScripeMainLayout>
        <div>Command Palette Host</div>
      </ScripeMainLayout>,
    );

    fireEvent.click(screen.getByTestId("adaptive-search-trigger"));

    const recentGroup = await screen.findByTestId("adaptive-palette-recent-pages");
    expect(recentGroup).toHaveTextContent("Roles");
    expect(recentGroup).toHaveTextContent("/user/roles");

    const quickWsGroup = screen.getByTestId("adaptive-palette-quick-workspaces");
    expect(quickWsGroup).toHaveTextContent("Operations");
    expect(quickWsGroup).toHaveTextContent("CRM & Sales");

    // Typing a query hides empty-query recent & quick-switch groups
    const searchInput = screen.getByPlaceholderText("nav.search");
    fireEvent.change(searchInput, { target: { value: "Roles" } });
    expect(screen.queryByTestId("adaptive-palette-recent-pages")).not.toBeInTheDocument();
    expect(screen.queryByTestId("adaptive-palette-quick-workspaces")).not.toBeInTheDocument();

    // Clearing query brings Quick Workspace Switch back cleanly and triggers switch on selection
    fireEvent.change(searchInput, { target: { value: "" } });
    const crmQuickSwitch = await screen.findByTestId("adaptive-palette-quick-ws-crm");
    fireEvent.click(crmQuickSwitch);
    expect(mockSwitchWorkspace).toHaveBeenCalledWith("crm");

    // Logout preference sweep purges scoped scr_pref_recent_pages key cleanly
    sweepScopedPreferenceStorage();
    expect(window.localStorage.getItem("scr_pref_recent_pages:tenant-ahly-1:user-1")).toBeNull();
  });

  it("prefetches routes on hover/focus without duplicates and auto-scrolls active item respecting reduced motion", () => {
    const { rerender } = render(
      <ScripeMainLayout>
        <div>Navigation Prefetch</div>
      </ScripeMainLayout>,
    );

    expect(Element.prototype.scrollIntoView).toHaveBeenCalledWith({
      block: "nearest",
      behavior: "smooth",
    });

    const rolesLink = screen.getByRole("link", { name: "Roles" });
    fireEvent.mouseEnter(rolesLink);
    fireEvent.focus(rolesLink);
    expect(mockRouterPrefetch).toHaveBeenCalledTimes(1);
    expect(mockRouterPrefetch).toHaveBeenCalledWith("/user/roles");

    // Hovering active link (/user/users) does not redundantly prefetch current route
    const usersLink = screen.getByRole("link", { name: "Users" });
    fireEvent.mouseEnter(usersLink);
    expect(mockRouterPrefetch).toHaveBeenCalledTimes(1);

    // Reduced motion switches scrollIntoView behavior to "auto"
    vi.clearAllMocks();
    document.documentElement.setAttribute("data-reduced-motion", "true");
    mockPathname = "/user/roles";
    rerender(
      <ScripeMainLayout>
        <div>Roles Route</div>
      </ScripeMainLayout>,
    );
    expect(Element.prototype.scrollIntoView).toHaveBeenCalledWith({
      block: "nearest",
      behavior: "auto",
    });
  });

  it("renders inline detail Back button (router.back + parent fallback), collapses middle breadcrumbs on narrow viewports, and toggles data-scrolled hairlines", async () => {
    render(
      <ScripeMainLayout>
        <div style={{ height: 1200 }}>Long Content</div>
      </ScripeMainLayout>,
    );

    // Fresh deep-link tab (history.length <= 1 fallback) or history back
    const backBtn = screen.getByTestId("adaptive-breadcrumb-back");
    expect(backBtn).toBeInTheDocument();
    Object.defineProperty(window.history, "length", { value: 1, configurable: true });
    fireEvent.click(backBtn);
    expect(mockRouterPush).toHaveBeenCalledWith("/overview");

    Object.defineProperty(window.history, "length", { value: 3, configurable: true });
    fireEvent.click(backBtn);
    expect(mockRouterBack).toHaveBeenCalledTimes(1);

    // Narrow viewport collapses middle breadcrumb segments into accessible '...' menu
    setViewportWidth(390);
    const ellipsisBtn = await screen.findByTestId("adaptive-breadcrumb-ellipsis");
    expect(ellipsisBtn).toHaveAttribute("aria-label", "chrome.adaptiveShell.moreBreadcrumbs");
    expect(screen.getByTestId("adaptive-breadcrumbs")).not.toHaveTextContent("Identity & Access");

    // Scroll-aware hairlines on .navScroll and canvas/<main>
    const navScroll = screen.getByTestId("adaptive-nav-scroll");
    const canvas = screen.getByTestId("adaptive-canvas");
    const main = screen.getByRole("main");

    expect(navScroll).not.toHaveAttribute("data-scrolled");
    expect(canvas).not.toHaveAttribute("data-scrolled");
    expect(main).not.toHaveAttribute("data-scrolled");

    Object.defineProperty(navScroll, "scrollTop", { value: 16, configurable: true });
    fireEvent.scroll(navScroll);
    expect(navScroll).toHaveAttribute("data-scrolled", "true");

    Object.defineProperty(navScroll, "scrollTop", { value: 0, configurable: true });
    fireEvent.scroll(navScroll);
    expect(navScroll).not.toHaveAttribute("data-scrolled");

    Object.defineProperty(canvas, "scrollTop", { value: 24, configurable: true });
    fireEvent.scroll(canvas);
    expect(canvas).toHaveAttribute("data-scrolled", "true");
    expect(main).toHaveAttribute("data-scrolled", "true");
  });

  it("supports workspace-scoped collapsible Pinned sidebar pages (0 hardcoded defaults, max 4, sibling toggle, and logout auto-purge)", () => {
    render(
      <ScripeMainLayout>
        <div>Sidebar Pins</div>
      </ScripeMainLayout>,
    );

    // Zero hardcoded User pin on initial load
    expect(screen.queryByTestId("adaptive-pinned-section")).not.toBeInTheDocument();

    // Pin Overview, Users, Roles, Permissions (4 items) -> cap at 4 when adding Audit Logs
    for (const slug of ["overview", "users", "roles", "permissions", "audit"]) {
      fireEvent.click(screen.getByTestId(`adaptive-pin-toggle-${slug}`));
    }

    const pinnedSection = screen.getByTestId("adaptive-pinned-section");
    expect(pinnedSection).toBeInTheDocument();
    expect(pinnedSection.querySelectorAll("a")).toHaveLength(MAX_SIDEBAR_PINS_PER_WORKSPACE);

    // Pin toggle never nests a button inside an anchor
    const usersLink = screen
      .getAllByRole("link", { name: "Users" })
      .find((el) => el.getAttribute("aria-current") === "page");
    expect(usersLink?.querySelector("button")).toBeNull();

    // Collapsible Pinned section header
    const toggleBtn = screen.getByTestId("adaptive-pinned-section-toggle");
    expect(toggleBtn).toHaveAttribute("aria-expanded", "true");
    fireEvent.click(toggleBtn);
    expect(toggleBtn).toHaveAttribute("aria-expanded", "false");
    expect(pinnedSection.querySelectorAll("a")).toHaveLength(0);
    fireEvent.click(toggleBtn);
    expect(pinnedSection.querySelectorAll("a")).toHaveLength(MAX_SIDEBAR_PINS_PER_WORKSPACE);

    // Unpinning all clears the pinned section cleanly; logout sweep clears storage reactively
    act(() => {
      sweepScopedPreferenceStorage();
      window.dispatchEvent(new Event("scripe:auth-logout"));
    });
    expect(window.localStorage.getItem("scr_pref_sidebar_pins:tenant-ahly-1:user-1")).toBeNull();
    expect(screen.queryByTestId("adaptive-pinned-section")).not.toBeInTheDocument();
  });

  it("rejects protocol-relative recent hrefs and avoids prototype collisions on workspace pins", () => {
    recordRecentPage({
      tenantId: "tenant-ahly-1",
      userId: "user-1",
      href: "//evil.example/phish",
      label: "External",
      workspaceKey: "user",
    });
    expect(readRecentPages("tenant-ahly-1", "user-1")).toEqual([]);
    expect(readWorkspaceSidebarPins("toString", "tenant-ahly-1", "user-1")).toEqual([]);
    expect(readWorkspaceSidebarPins("constructor", "tenant-ahly-1", "user-1")).toEqual([]);
  });
});
