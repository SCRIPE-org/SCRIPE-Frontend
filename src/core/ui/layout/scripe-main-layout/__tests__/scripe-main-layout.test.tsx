import fs from "node:fs";
import path from "node:path";
import React from "react";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { MenuItem, WorkspaceGroup } from "@core/navigation";
import { ScripeMainLayout } from "../ScripeMainLayout";

// ── Dynamic per-test mocks for real SCRIPE providers ─────────────────────────
let mockPathname = "/user/users";
let mockLanguage: "en" | "ar" = "en";
let mockDirection: "ltr" | "rtl" = "ltr";
let mockCanAccessPage: (href: string) => boolean = () => true;
let mockHasPermission: (perm: string) => boolean = () => true;
let mockActiveTenantName: string | null = "Al-Ahly Sports Club";
let mockIsPlatform = false;
let mockRootMenuItems: MenuItem[] = [];
let mockWorkspaces: WorkspaceGroup[] = [];
let mockActiveWorkspace: WorkspaceGroup | null = null;
const mockSwitchWorkspace = vi.fn();
const mockGoBackWorkspace = vi.fn();
const mockSetActiveWorkspace = vi.fn();
const mockSetActiveRootItemId = vi.fn();
const mockTogglePin = vi.fn().mockResolvedValue(undefined);
const mockRouterPush = vi.fn();
let mockShowBreadcrumbs = true;
let mockShowNotifications = true;
let mockCollapsibleSidebar = true;
let mockShowFooter = true;
let mockIsWorkspaceLoading = false;
let mockIsWorkspaceSwitching = false;

vi.mock("@core/routing/navigation", () => ({
  usePathname: () => mockPathname,
  useRouter: () => ({
    push: mockRouterPush,
    replace: vi.fn(),
    prefetch: vi.fn(),
    back: vi.fn(),
  }),
  useSearchParams: () => new URLSearchParams(),
}));

vi.mock("@core/providers/i18n-provider", () => ({
  useI18n: () => ({
    language: mockLanguage,
    direction: mockDirection,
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
    setActiveRootItemId: mockSetActiveRootItemId,
    accentColor: null,
    isLoading: mockIsWorkspaceLoading,
    isWorkspaceLoading: mockIsWorkspaceSwitching,
    isModuleMode: false,
    previousWorkspaceKey: null,
    goBack: vi.fn(),
    switchToModuleWorkspace: vi.fn(),
    switchToModuleWorkspaceByKey: vi.fn(),
    togglePin: mockTogglePin,
    userWorkspaces: mockWorkspaces,
    moduleWorkspaces: [],
  }),
}));

vi.mock("@core/providers/settings-provider", () => ({
  useSettings: () => ({
    showBreadcrumbs: mockShowBreadcrumbs,
    showNotifications: mockShowNotifications,
    collapsibleSidebar: mockCollapsibleSidebar,
    showFooter: mockShowFooter,
    showUserAvatar: true,
  }),
}));

vi.mock("@core/providers/permission-provider", () => ({
  usePermissions: () => ({
    hasPermission: (p: string) => mockHasPermission(p),
    hasAnyPermission: () => true,
    hasAllPermissions: () => true,
    canAccessPage: (href: string) => mockCanAccessPage(href),
    isSuperUser: false,
    permissions: [],
    roles: [],
  }),
}));

vi.mock("@core/hooks/useUserContext", () => ({
  useUserContext: () => ({
    contextType: mockIsPlatform ? "platform" : "tenant",
    isPlatform: mockIsPlatform,
    isTenant: !mockIsPlatform,
    isImpersonating: false,
    activeTenantId: mockIsPlatform ? null : "tenant-ahly-1",
    activeTenantName: mockIsPlatform ? null : mockActiveTenantName,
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

function makeWorkspaces(count: number): WorkspaceGroup[] {
  const names = [
    { key: "user", en: "Operations", ar: "الإدارة", icon: "ShieldCheck", locked: false },
    { key: "crm", en: "CRM & Sales", ar: "المبيعات والعملاء", icon: "Briefcase", locked: false },
    { key: "hrms", en: "HR Management", ar: "الموارد البشرية", icon: "Users", locked: false },
    { key: "finance", en: "Finance", ar: "المالية", icon: "Wallet", locked: false },
    { key: "venue", en: "Venues", ar: "الملاعب والمنشآت", icon: "Building2", locked: false },
    { key: "academy", en: "Academy", ar: "الأكاديمية", icon: "GraduationCap", locked: false },
    {
      key: "analytics",
      en: "Analytics Pro",
      ar: "التحليلات المتقدمة",
      icon: "BarChart3",
      locked: true,
    },
  ];

  return names.slice(0, count).map(
    (entry, idx) =>
      new WorkspaceGroup({
        workspaceId: `ws-${entry.key}`,
        workspaceKey: entry.key,
        workspaceNameEn: entry.en,
        workspaceNameAr: entry.ar,
        workspaceIcon: entry.icon,
        workspaceSortOrder: idx + 1,
        colorHue: null,
        colorChroma: null,
        workspaceType: idx === 0 ? "User" : "Module",
        menuItems: [],
        isLocked: entry.locked,
        homeRoute: `/${entry.key}/overview`,
        platformHomeRoute: `/${entry.key}/overview`,
        isPinned: idx < 2,
        pinSortOrder: idx < 2 ? idx + 1 : null,
        accessibleItemCount: 5,
      }),
  );
}

function makeRichMenuTree(): MenuItem[] {
  return [
    new MenuItem({
      id: "node-overview",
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
      id: "node-heading",
      slug: "governance-heading",
      name: "Governance",
      nameEn: "Governance",
      nameAr: "الحوكمة",
      href: null,
      icon: "Folder",
      order: 2,
      resource: "section-heading",
      actions: null,
      children: [],
    }),
    new MenuItem({
      id: "node-identity",
      slug: "identity-access",
      name: "Identity & Access",
      nameEn: "Identity & Access",
      nameAr: "الهوية والصلاحيات",
      href: "#",
      icon: "ShieldCheck",
      order: 3,
      resource: null,
      actions: null,
      children: [
        {
          id: "node-users",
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
          id: "node-roles",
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
      ],
    }),
    new MenuItem({
      id: "node-organization",
      slug: "organization",
      name: "Organization",
      nameEn: "Organization",
      nameAr: "المؤسسة",
      href: "/organization",
      icon: "Building2",
      order: 4,
      resource: "organization",
      actions: { canView: true, canCreate: false, canUpdate: false, canDelete: false },
      children: [
        {
          id: "node-teams",
          slug: "teams",
          name: "Teams",
          nameEn: "Teams",
          nameAr: "الفرق",
          href: "/organization/teams",
          icon: "Users",
          order: 1,
          resource: "teams",
          actions: { canView: true, canCreate: false, canUpdate: false, canDelete: false },
          children: [],
        },
      ],
    }),
    new MenuItem({
      id: "node-hrms",
      slug: "hrms",
      name: "HR Management",
      nameEn: "HR Management",
      nameAr: "الموارد البشرية",
      href: "/hrms/overview",
      icon: "Briefcase",
      order: 5,
      resource: "hrms",
      actions: { canView: true, canCreate: false, canUpdate: false, canDelete: false },
      children: [
        {
          id: "node-payroll",
          slug: "payroll",
          name: "Payroll",
          nameEn: "Payroll",
          nameAr: "الرواتب",
          href: null,
          icon: "Wallet",
          order: 1,
          resource: null,
          actions: null,
          children: [
            {
              id: "node-payroll-runs",
              slug: "payroll-runs",
              name: "Payroll Runs",
              nameEn: "Payroll Runs",
              nameAr: "دورات الرواتب",
              href: "/hrms/payroll/runs",
              icon: "Calendar",
              order: 1,
              resource: "payroll-runs",
              actions: { canView: true, canCreate: true, canUpdate: true, canDelete: false },
              children: [],
            },
          ],
        },
      ],
    }),
    new MenuItem({
      id: "node-finance",
      slug: "finance",
      name: "Finance",
      nameEn: "Finance",
      nameAr: "المالية",
      href: "/finance",
      icon: "Wallet",
      order: 6,
      resource: "finance",
      actions: { canView: false, canCreate: false, canUpdate: false, canDelete: false },
      children: [
        {
          id: "node-invoices",
          slug: "invoices",
          name: "Invoices",
          nameEn: "Invoices",
          nameAr: "الفواتير",
          href: "/finance/invoices",
          icon: "FileText",
          order: 1,
          resource: "invoices",
          actions: { canView: true, canCreate: true, canUpdate: false, canDelete: false },
          children: [],
        },
      ],
    }),
    new MenuItem({
      id: "node-obsolete-customization",
      slug: "customization",
      name: "Customization",
      nameEn: "Customization",
      nameAr: "التخصيص",
      href: "/customization/branding",
      icon: "Sliders",
      order: 7,
      resource: null,
      actions: { canView: true, canCreate: false, canUpdate: false, canDelete: false },
      children: [],
    }),
  ];
}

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

describe("ScripeMainLayout — Single Operational SCRIPE Layout Shell (SCRIPE-823 / SCRIPE-836)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    window.localStorage.removeItem("scr_nav_mode");
    window.localStorage.removeItem("scripe_adaptive_nav_mode");
    mockPathname = "/user/users";
    mockLanguage = "en";
    mockDirection = "ltr";
    mockCanAccessPage = () => true;
    mockHasPermission = () => true;
    mockActiveTenantName = "Al-Ahly Sports Club";
    mockIsPlatform = false;
    mockCollapsibleSidebar = true;
    mockShowFooter = true;
    mockIsWorkspaceLoading = false;
    mockIsWorkspaceSwitching = false;
    mockWorkspaces = makeWorkspaces(7);
    mockActiveWorkspace = mockWorkspaces[0] ?? null;
    mockRootMenuItems = makeRichMenuTree();
    mockShowBreadcrumbs = true;
    mockShowNotifications = true;
    mockCollapsibleSidebar = true;
    mockShowFooter = true;
    setViewportWidth(1440);
  });

  afterEach(() => {
    document.documentElement.classList.remove("dark");
    document.documentElement.removeAttribute("dir");
  });

  it("renders all 5 node kinds, omits obsolete Customization, and never nests button inside anchor", () => {
    render(
      <ScripeMainLayout>
        <div data-testid="page-body">Users Content</div>
      </ScripeMainLayout>,
    );

    const shell = screen.getByTestId("adaptive-shell-layout");
    expect(shell).toHaveAttribute("data-nav-mode", "expanded");
    expect(document.querySelectorAll('[data-adaptive-sidebar="true"]')).toHaveLength(1);

    // 1. Direct page leaf
    expect(screen.getByRole("link", { name: "Overview" })).toHaveAttribute("href", "/overview");

    // 2. Section heading
    expect(screen.getByText("Governance")).toBeInTheDocument();

    // 3. Group-only disclosure auto-expanded on F5 for active child /user/users
    const identityBtn = screen.getByTestId("adaptive-group-identity-access");
    expect(identityBtn).toHaveAttribute("aria-expanded", "true");
    const usersLink = screen.getByRole("link", { name: "Users" });
    expect(usersLink).toHaveAttribute("aria-current", "page");

    // 4. Independently linked parent + sibling disclosure button (NEVER button inside <a>!)
    const orgLink = screen.getByRole("link", { name: "Organization" });
    expect(orgLink).toHaveAttribute("href", "/organization");
    expect(orgLink.querySelector("button")).toBeNull();
    const orgDisclosure = screen.getByTestId("adaptive-disclosure-organization");
    expect(orgDisclosure).toHaveAttribute("aria-expanded", "false");
    fireEvent.click(orgDisclosure);
    expect(orgDisclosure).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByRole("link", { name: "Teams" })).toHaveAttribute(
      "href",
      "/organization/teams",
    );

    // 5. Contextual drill-down trigger present
    expect(screen.getByTestId("adaptive-drill-trigger-hrms")).toBeInTheDocument();

    // Obsolete Customization omitted (EX-01)
    expect(screen.queryByText("Customization")).not.toBeInTheDocument();
  });

  it("supports expanded <-> collapsed rail via Alt+B (Arabic keyboard safe) + rail flyout with Escape focus restore", async () => {
    render(
      <ScripeMainLayout>
        <div>Workspace Page</div>
      </ScripeMainLayout>,
    );

    const shell = screen.getByTestId("adaptive-shell-layout");
    expect(shell).toHaveAttribute("data-nav-mode", "expanded");

    // Press Alt+B using physical code KeyB with Arabic key glyph 'لا'
    fireEvent.keyDown(document, { altKey: true, code: "KeyB", key: "لا" });
    expect(shell).toHaveAttribute("data-nav-mode", "rail");

    // Open rail flyout for Organization (linked parent -> prepends overview + Teams)
    const orgRailTrigger = screen.getByTestId("adaptive-rail-item-organization");
    fireEvent.click(orgRailTrigger);

    const flyout = await screen.findByTestId("adaptive-rail-flyout-organization");
    expect(flyout).toBeInTheDocument();
    expect(flyout).toHaveTextContent("Teams");

    // Escape closes flyout and restores focus to trigger
    fireEvent.keyDown(flyout, { key: "Escape" });
    await waitFor(() => {
      expect(screen.queryByTestId("adaptive-rail-flyout-organization")).not.toBeInTheDocument();
    });
    expect(document.activeElement).toBe(orgRailTrigger);

    // Alt+B toggles rail back to expanded
    fireEvent.keyDown(document, { altKey: true, code: "KeyB", key: "b" });
    expect(shell).toHaveAttribute("data-nav-mode", "expanded");
  });

  it("auto-hydrates contextual single-sidebar drill-down on F5 deep link (/hrms/payroll/runs) with ZERO 2nd sidebar", () => {
    mockPathname = "/hrms/payroll/runs";
    render(
      <ScripeMainLayout>
        <div>Payroll Runs</div>
      </ScripeMainLayout>,
    );

    // Single sidebar reused in drill-down mode (ZERO 2nd permanent sidebar)
    expect(document.querySelectorAll('[data-adaptive-sidebar="true"]')).toHaveLength(1);
    expect(screen.getByTestId("adaptive-drilldown-nav")).toBeInTheDocument();

    const runsLink = screen.getByRole("link", { name: "Payroll Runs" });
    expect(runsLink).toHaveAttribute("aria-current", "page");

    // Breadcrumbs reflect full path
    const crumbs = screen.getByTestId("adaptive-breadcrumbs");
    expect(crumbs).toHaveTextContent("Operations");
    expect(crumbs).toHaveTextContent("HR Management");
    expect(crumbs).toHaveTextContent("Payroll");
    expect(crumbs).toHaveTextContent("Payroll Runs");

    // Clicking "< Back to ..." exits drill-down cleanly back to workspace root
    fireEvent.click(screen.getByTestId("adaptive-drill-back"));
    expect(screen.getByTestId("adaptive-nav-tree")).toBeInTheDocument();
    expect(screen.queryByTestId("adaptive-drilldown-nav")).not.toBeInTheDocument();
  });

  it("notifies personal preference sync when drilling down from desktop rail expands the sidebar", async () => {
    const events: Array<{ changedField?: string; source?: string }> = [];
    const onSettingsChanged = (e: Event) => {
      events.push((e as CustomEvent<{ changedField?: string; source?: string }>).detail ?? {});
    };
    window.addEventListener("settings-changed", onSettingsChanged);
    try {
      render(
        <ScripeMainLayout>
          <div>Workspace Page</div>
        </ScripeMainLayout>,
      );

      const shell = screen.getByTestId("adaptive-shell-layout");
      fireEvent.keyDown(document, { altKey: true, code: "KeyB", key: "b" });
      expect(shell).toHaveAttribute("data-nav-mode", "rail");
      events.length = 0;

      // Open rail flyout and trigger drill-down from collapsed rail
      fireEvent.click(screen.getByTestId("adaptive-rail-item-hrms"));
      const flyout = await screen.findByTestId("adaptive-rail-flyout-hrms");
      const drillBtn = flyout.querySelector('button[role="menuitem"][data-flyout-option="true"]');
      expect(drillBtn).not.toBeNull();
      fireEvent.click(drillBtn!);
      expect(shell).toHaveAttribute("data-nav-mode", "expanded");
      expect(events).toContainEqual(
        expect.objectContaining({ changedField: "sidebarCollapsed", source: "user" }),
      );
    } finally {
      window.removeEventListener("settings-changed", onSettingsChanged);
    }
  });

  it("keeps authorization strictly independent of visual grouping on Finance (/finance denied, /finance/invoices authorized)", () => {
    mockPathname = "/finance/invoices";
    mockCanAccessPage = (href) => href !== "/finance";

    render(
      <ScripeMainLayout>
        <div>Invoices View</div>
      </ScripeMainLayout>,
    );

    // Finance degraded from linked-parent to group disclosure, keeping authorized Invoices leaf accessible!
    const financeGroupBtn = screen.getByTestId("adaptive-group-finance");
    expect(financeGroupBtn).toHaveAttribute("aria-expanded", "true");
    const invoicesLink = screen.getByRole("link", { name: "Invoices" });
    expect(invoicesLink).toHaveAttribute("href", "/finance/invoices");
    expect(invoicesLink).toHaveAttribute("aria-current", "page");
  });

  it("supports searchable workspace switcher (>=6 workspaces) + explicit tenant scope display", async () => {
    render(
      <ScripeMainLayout>
        <div>Main Page</div>
      </ScripeMainLayout>,
    );

    // Explicit tenant/company context visible in topbar
    const contextBtn = screen.getByTestId("adaptive-context-trigger");
    expect(contextBtn).toHaveTextContent("Al-Ahly Sports Club");

    // Open searchable workspace switcher (>= 6 workspaces mounts search input)
    fireEvent.click(screen.getByTestId("adaptive-workspace-switcher"));
    const searchInput = await screen.findByTestId("adaptive-workspace-search-input");
    searchInput.focus();
    // Home/End inside search input stays in input (does not hijack cursor to menu options)
    fireEvent.keyDown(searchInput, { key: "Home" });
    expect(document.activeElement).toBe(searchInput);
    fireEvent.keyDown(searchInput, { key: "End" });
    expect(document.activeElement).toBe(searchInput);

    // Keyboard hint uses <bdi> without forced dir="ltr" so Arabic prose preserves RTL clause order
    const hintText = screen.getByText("chrome.adaptiveShell.keyboardNavHint");
    expect(hintText.tagName).toBe("BDI");
    expect(hintText).not.toHaveAttribute("dir", "ltr");

    fireEvent.change(searchInput, { target: { value: "Finance" } });

    const financeOption = screen.getByRole("menuitemradio", { name: "Finance" });
    fireEvent.click(financeOption);
    expect(mockSwitchWorkspace).toHaveBeenCalledWith("finance");

    // Re-open and test empty state on non-matching search
    fireEvent.click(screen.getByTestId("adaptive-workspace-switcher"));
    const searchInput2 = await screen.findByTestId("adaptive-workspace-search-input");
    fireEvent.change(searchInput2, { target: { value: "NonExistentWorkspaceXYZ" } });
    expect(screen.getByTestId("adaptive-workspace-empty")).toBeInTheDocument();
  });

  it("opens opaque mobile drawer with inert background, Escape focus restore, and resize band cleanup (R-1..R-5)", () => {
    setViewportWidth(390);

    render(
      <ScripeMainLayout>
        <div>Mobile Content</div>
      </ScripeMainLayout>,
    );

    const trigger = screen.getByTestId("adaptive-mobile-menu-trigger");
    trigger.focus();
    fireEvent.click(trigger);

    const drawer = screen.getByTestId("adaptive-mobile-drawer");
    expect(drawer).toBeInTheDocument();
    expect(drawer.tagName).toBe("DIALOG");

    // Background is marked inert while drawer is open
    const inertHost = document.querySelector("[inert]");
    expect(inertHost).not.toBeNull();

    // Escape dismisses drawer and restores focus to trigger
    fireEvent.keyDown(document, { key: "Escape" });
    expect(screen.queryByTestId("adaptive-mobile-drawer")).not.toBeInTheDocument();
    expect(document.querySelector("[inert]")).toBeNull();
    expect(document.activeElement).toBe(trigger);

    // Re-open via Alt+B on mobile, then resize to desktop -> auto-closes drawer & clears inert
    fireEvent.keyDown(document, { altKey: true, code: "KeyB", key: "b" });
    expect(screen.getByTestId("adaptive-mobile-drawer")).toBeInTheDocument();

    setViewportWidth(1440);
    expect(screen.queryByTestId("adaptive-mobile-drawer")).not.toBeInTheDocument();
    expect(document.querySelector("[inert]")).toBeNull();
  });

  it("supports Tablet (1024px) auto-rail + opaque overlay drawer expansion (R-2) and Focus Mode toggle + exit", () => {
    setViewportWidth(1024);

    render(
      <ScripeMainLayout>
        <div>Tablet Content</div>
      </ScripeMainLayout>,
    );

    const shell = screen.getByTestId("adaptive-shell-layout");
    expect(shell).toHaveAttribute("data-viewport-band", "tablet");
    expect(shell).toHaveAttribute("data-nav-mode", "rail");

    // Activating sidebar toggle on tablet opens opaque overlay drawer instead of stalling in rail
    const railToggle = screen.getByTestId("adaptive-sidebar-toggle");
    fireEvent.click(railToggle);
    expect(screen.getByTestId("adaptive-mobile-drawer")).toBeInTheDocument();

    // Escape closes tablet drawer and restores focus to rail toggle
    fireEvent.keyDown(document, { key: "Escape" });
    expect(screen.queryByTestId("adaptive-mobile-drawer")).not.toBeInTheDocument();
    expect(document.activeElement).toBe(railToggle);
  });

  it("supports entering and exiting Focus Mode via shell tools and Exit Focus Mode CTA", async () => {
    render(
      <ScripeMainLayout>
        <div>Focus Page</div>
      </ScripeMainLayout>,
    );

    const shell = screen.getByTestId("adaptive-shell-layout");
    expect(shell).toHaveAttribute("data-nav-mode", "expanded");

    // Open footer shell tools dropdown via keyboard activation (Radix DropdownMenuTrigger)
    const footerTools = screen.getByTestId("adaptive-footer-tools");
    footerTools.focus();
    fireEvent.keyDown(footerTools, { key: "Enter" });

    const focusMenuItem = await screen.findByText("chrome.adaptiveShell.enterFocusMode");
    fireEvent.click(focusMenuItem);

    expect(shell).toHaveAttribute("data-nav-mode", "focus");
    const exitFocusBtn = screen.getByTestId("adaptive-exit-focus");
    expect(exitFocusBtn).toBeInTheDocument();

    // Exiting Focus Mode restores expanded desktop sidebar
    fireEvent.click(exitFocusBtn);
    expect(shell).toHaveAttribute("data-nav-mode", "expanded");
    expect(screen.queryByTestId("adaptive-exit-focus")).not.toBeInTheDocument();
  });

  it("renders Arabic RTL geometry, localized labels, keeps route children mounted once across chrome resolution, and keeps Legacy Nexus completely isolated", async () => {
    mockLanguage = "ar";
    mockDirection = "rtl";
    mockPathname = "/user/roles";

    const mountSpy = vi.fn();
    function StatefulRouteChild() {
      const [draft, setDraft] = React.useState("unsaved-form-draft");
      React.useEffect(() => {
        mountSpy();
      }, []);
      return (
        <div data-testid="rtl-page">
          <span>صفحة الأدوار</span>
          <input
            data-testid="route-draft-input"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
          />
        </div>
      );
    }

    render(
      <ScripeMainLayout>
        <StatefulRouteChild />
      </ScripeMainLayout>,
    );

    const shell = await screen.findByTestId("adaptive-shell-layout");
    expect(shell).toHaveClass("rtl");
    expect(await screen.findByRole("link", { name: "الأدوار" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    expect(await screen.findByTestId("adaptive-breadcrumbs")).toHaveTextContent("الهوية والصلاحيات");
    // Route children mounted ONCE and preserved component state across lazy chrome resolution
    expect(mountSpy).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId("route-draft-input")).toHaveValue("unsaved-form-draft");

    // Architectural boundary assertions:
    // 1. Zero imports from `@core/ui/layout/nexus` anywhere in `src/core/ui/layout/scripe-main-layout/`
    const layoutDir = path.resolve(process.cwd(), "src/core/ui/layout/scripe-main-layout");
    const layoutFiles = fs.readdirSync(layoutDir).filter((f) => /\.(ts|tsx)$/.test(f));
    for (const file of layoutFiles) {
      const src = fs.readFileSync(path.join(layoutDir, file), "utf-8");
      expect(src).not.toContain("@core/ui/layout/nexus");
    }

    // 2. CSS module uses 100% logical CSS (zero physical left/right margins/padding/radius)
    //    and preserves opaque drawer surface, two-tone nav chrome focus ring, and RTL letter-spacing guard.
    const cssSrc = fs.readFileSync(path.join(layoutDir, "scripe-main-layout.module.css"), "utf-8");
    expect(cssSrc).not.toMatch(
      /\b(margin-left|margin-right|padding-left|padding-right|border-top-left-radius)\b/,
    );
    expect(cssSrc).toContain(
      "height: calc(100dvh - var(--adaptive-top-h) - var(--tenant-banner-height, 0px))",
    );
    expect(cssSrc).toContain("border-start-start-radius: 16px");
    expect(cssSrc).toContain("0 0 0 2px var(--adaptive-nav-focus-gap)");
    expect(cssSrc).toContain("0 0 0 4px var(--adaptive-nav-focus-ring)");
    expect(cssSrc).toContain("letter-spacing: 0 !important");
    expect(cssSrc).toContain("prefers-reduced-motion: reduce");
    expect(cssSrc).toContain('[data-reduced-motion="true"]');
    // Portalled darkChrome inherits --adaptive-nav-* tokens & drawer workspace trigger stays visible on <=1180px
    expect(cssSrc).toMatch(/\.shellRoot,\r?\n\.darkChrome/);
    expect(cssSrc).toContain(".brandZone .workspaceTrigger");
    expect(cssSrc).not.toMatch(/^\s*\.workspaceTrigger\s*\{\s*display:\s*none;/m);
  });

  it("handles TenantContextRequired vs PlanUpgrade locked workspaces via /tenants and /my-subscription", async () => {
    const tenantLocked = new WorkspaceGroup({
      workspaceId: "ws-crm-locked",
      workspaceKey: "crm-locked",
      workspaceNameEn: "CRM Locked",
      workspaceNameAr: "المبيعات المغلقة",
      workspaceIcon: "Briefcase",
      workspaceSortOrder: 8,
      colorHue: null,
      colorChroma: null,
      workspaceType: "Module",
      menuItems: [],
      isLocked: true,
      lockReason: "TenantContextRequired",
      homeRoute: "/crm",
      platformHomeRoute: null,
      isPinned: false,
      pinSortOrder: null,
      accessibleItemCount: 0,
    });
    const planLocked = new WorkspaceGroup({
      workspaceId: "ws-pro-locked",
      workspaceKey: "pro-locked",
      workspaceNameEn: "Analytics Pro",
      workspaceNameAr: "التحليلات",
      workspaceIcon: "BarChart3",
      workspaceSortOrder: 9,
      colorHue: null,
      colorChroma: null,
      workspaceType: "Module",
      menuItems: [],
      isLocked: true,
      lockReason: "PlanUpgrade",
      homeRoute: "/analytics",
      platformHomeRoute: null,
      isPinned: false,
      pinSortOrder: null,
      accessibleItemCount: 0,
    });
    mockWorkspaces = [...makeWorkspaces(2), tenantLocked, planLocked];

    render(
      <ScripeMainLayout>
        <div>Workspace Content</div>
      </ScripeMainLayout>,
    );

    // 1. TenantContextRequired -> routes to /tenants (since no QueryClient for switcher modal in unit host)
    fireEvent.click(screen.getByTestId("adaptive-workspace-switcher"));
    fireEvent.click(await screen.findByRole("menuitemradio", { name: "CRM Locked" }));
    fireEvent.click(await screen.findByRole("button", { name: "shell.launcher.selectTenant.cta" }));
    expect(mockRouterPush).toHaveBeenCalledWith("/tenants");

    mockRouterPush.mockClear();

    // 2. PlanUpgrade -> routes to registered /my-subscription (never unregistered /billing/subscription)
    fireEvent.click(screen.getByTestId("adaptive-workspace-switcher"));
    fireEvent.click(await screen.findByRole("menuitemradio", { name: "Analytics Pro" }));
    fireEvent.click(await screen.findByRole("button", { name: "shell.launcher.upgrade.cta" }));
    expect(mockRouterPush).toHaveBeenCalledWith("/my-subscription");
  });

  it("ignores Alt+B inside editable inputs, guards modified/same-route links, exposes read-only context popover, flattens section-heading children and linked-parent descendants in rail, moves drill-down focus, and expires overrides on route change", async () => {
    mockHasPermission = () => false;
    mockRootMenuItems = [
      new MenuItem({
        id: "node-sec-wrapper",
        slug: "section-wrapper",
        name: "Wrapped Section",
        nameEn: "Wrapped Section",
        nameAr: "قسم",
        href: null,
        icon: "Folder",
        order: 1,
        resource: "section-heading",
        actions: null,
        children: [
          {
            id: "node-wrapped-users",
            slug: "wrapped-users",
            name: "Wrapped Users",
            nameEn: "Wrapped Users",
            nameAr: "المستخدمون",
            href: "/user/users",
            icon: "Users",
            order: 1,
            resource: "users",
            actions: { canView: true, canCreate: false, canUpdate: false, canDelete: false },
            children: [],
          },
        ],
      }),
      new MenuItem({
        id: "node-parent-group",
        slug: "directory",
        name: "Directory",
        nameEn: "Directory",
        nameAr: "الدليل",
        href: null,
        icon: "Folder",
        order: 2,
        resource: null,
        actions: null,
        children: [
          {
            id: "node-org-nested",
            slug: "organization",
            name: "Organization",
            nameEn: "Organization",
            nameAr: "المؤسسة",
            href: "/organization",
            icon: "Building2",
            order: 1,
            resource: "organization",
            actions: { canView: true, canCreate: false, canUpdate: false, canDelete: false },
            children: [
              {
                id: "node-teams-nested",
                slug: "teams",
                name: "Teams",
                nameEn: "Teams",
                nameAr: "الفرق",
                href: "/organization/teams",
                icon: "Users",
                order: 1,
                resource: "teams",
                actions: { canView: true, canCreate: false, canUpdate: false, canDelete: false },
                children: [],
              },
            ],
          },
        ],
      }),
    ];

    const startSpy = vi.fn();
    window.addEventListener("routing-progress-start", startSpy);

    const { rerender } = render(
      <ScripeMainLayout>
        <input data-testid="editor-input" aria-label="Editor Input" />
      </ScripeMainLayout>,
    );

    const shell = screen.getByTestId("adaptive-shell-layout");
    expect(shell).toHaveAttribute("data-nav-mode", "expanded");

    // 1. Alt+B inside editable input does NOT toggle sidebar
    const editorInput = screen.getByTestId("editor-input");
    editorInput.focus();
    fireEvent.keyDown(editorInput, { altKey: true, code: "KeyB", key: "b" });
    expect(shell).toHaveAttribute("data-nav-mode", "expanded");

    // 2. Same-route & Ctrl+click links do NOT emit routing-progress-start
    const activeUsersLink = screen.getByRole("link", { name: "Wrapped Users" });
    fireEvent.click(activeUsersLink);
    fireEvent.click(activeUsersLink, { ctrlKey: true });
    expect(startSpy).not.toHaveBeenCalled();

    // 3. Read-only context indicator is a named keyboard-accessible button opening context details
    const roContextBtn = screen.getByTestId("adaptive-context-indicator");
    expect(roContextBtn.tagName).toBe("BUTTON");
    expect(roContextBtn).toHaveAttribute(
      "aria-label",
      "Al-Ahly Sports Club chrome.section.organization",
    );

    // 4. Drill-down moves focus to Back button and restores focus to trigger on exit
    const dirDrillTrigger = screen.getByTestId("adaptive-drill-trigger-directory");
    dirDrillTrigger.focus();
    fireEvent.click(dirDrillTrigger);
    const backBtn = screen.getByTestId("adaptive-drill-back");
    expect(document.activeElement).toBe(backBtn);
    fireEvent.click(backBtn);
    expect(document.activeElement).toBe(screen.getByTestId("adaptive-drill-trigger-directory"));

    // 5. Navigating away and returning to /organization/teams expires stale exit override
    mockPathname = "/organization/teams";
    rerender(
      <ScripeMainLayout>
        <input data-testid="editor-input" aria-label="Editor Input" />
      </ScripeMainLayout>,
    );
    expect(screen.getByTestId("adaptive-drilldown-nav")).toBeInTheDocument();
    fireEvent.click(screen.getByTestId("adaptive-drill-back"));
    expect(screen.queryByTestId("adaptive-drilldown-nav")).not.toBeInTheDocument();

    mockPathname = "/user/users";
    rerender(
      <ScripeMainLayout>
        <input data-testid="editor-input" aria-label="Editor Input" />
      </ScripeMainLayout>,
    );
    mockPathname = "/organization/teams";
    rerender(
      <ScripeMainLayout>
        <input data-testid="editor-input" aria-label="Editor Input" />
      </ScripeMainLayout>,
    );
    expect(screen.getByTestId("adaptive-drilldown-nav")).toBeInTheDocument();

    // 6. Rail mode flattens section-heading children AND includes linked-parent descendants in flyout
    fireEvent.click(screen.getByTestId("adaptive-drill-back"));
    fireEvent.keyDown(document, { altKey: true, code: "KeyB", key: "b" });
    expect(shell).toHaveAttribute("data-nav-mode", "rail");
    expect(screen.getByRole("link", { name: "Wrapped Users" })).toBeInTheDocument();

    const dirRailBtn = screen.getByTestId("adaptive-rail-item-directory");
    fireEvent.click(dirRailBtn);
    const dirFlyout = await screen.findByTestId("adaptive-rail-flyout-directory");
    expect(dirFlyout).toHaveTextContent("Organization");
    expect(dirFlyout).toHaveTextContent("Organization / Teams");

    window.removeEventListener("routing-progress-start", startSpy);
  });

  it("enforces settings parity (showBreadcrumbs, collapsibleSidebar, showFooter), Back to User, workspace pinning, and omits Switch to Legacy Nexus (SCRIPE-836)", async () => {
    mockShowBreadcrumbs = false;
    mockCollapsibleSidebar = false;
    mockShowFooter = true;
    // Mount inside a non-primary module workspace so Back to User renders
    mockActiveWorkspace = mockWorkspaces[1] ?? null;

    const { rerender } = render(
      <ScripeMainLayout>
        <div>CRM Page</div>
      </ScripeMainLayout>,
    );

    // 1. Breadcrumbs respect showBreadcrumbs: false; desktop collapse disabled when collapsibleSidebar: false
    expect(screen.queryByTestId("adaptive-breadcrumbs")).not.toBeInTheDocument();
    expect(screen.queryByTestId("adaptive-sidebar-toggle")).not.toBeInTheDocument();
    fireEvent.keyDown(document, { altKey: true, code: "KeyB", key: "b" });
    expect(screen.getByTestId("adaptive-shell-layout")).toHaveAttribute(
      "data-nav-mode",
      "expanded",
    );

    // 2. Footer & version badge follow NexusFooter parity when showFooter is true
    const footer = screen.getByTestId("adaptive-footer");
    expect(footer).toHaveTextContent("app.version");
    expect(screen.getByTestId("adaptive-mobile-utilities-trigger")).toBeInTheDocument();

    // 3. Footer tools omits Switch to Legacy Nexus and exposes Back to User
    const footerTools = screen.getByTestId("adaptive-footer-tools");
    footerTools.focus();
    fireEvent.keyDown(footerTools, { key: "Enter" });
    expect(screen.queryByText("chrome.adaptiveShell.switchToLegacyNexus")).not.toBeInTheDocument();
    const footerBackBtn = await screen.findByTestId("adaptive-footer-back-to-user");
    fireEvent.click(footerBackBtn);
    expect(mockGoBackWorkspace).toHaveBeenCalledTimes(1);
    await waitFor(() => {
      expect(screen.queryByTestId("adaptive-footer-back-to-user")).not.toBeInTheDocument();
    });

    // 4. Workspace Switcher supports pin toggle & Back to User action
    fireEvent.click(screen.getByTestId("adaptive-workspace-switcher"));
    const pinBtn = await screen.findByTestId("adaptive-workspace-pin-finance");
    const switcherBackBtn = await screen.findByTestId("adaptive-back-to-user");
    fireEvent.click(pinBtn);
    expect(mockTogglePin).toHaveBeenCalledWith("finance");
    fireEvent.click(switcherBackBtn);
    expect(mockGoBackWorkspace).toHaveBeenCalledTimes(2);

    // 5. Turning showFooter off & showBreadcrumbs on updates shell immediately
    mockShowFooter = false;
    mockShowBreadcrumbs = true;
    rerender(
      <ScripeMainLayout>
        <div>CRM Page</div>
      </ScripeMainLayout>,
    );
    expect(screen.queryByTestId("adaptive-footer")).not.toBeInTheDocument();
    expect(screen.getByTestId("adaptive-breadcrumbs")).toBeInTheDocument();
  });

  it("renders dark-chrome sidebar, rail, topbar switcher, context, and breadcrumb skeletons while navigation loads and clears cleanly (SCRIPE-836)", () => {
    mockIsWorkspaceLoading = true;
    mockActiveWorkspace = null;
    mockWorkspaces = [];
    mockRootMenuItems = [];

    const { rerender } = render(
      <ScripeMainLayout>
        <div data-testid="loading-page-child">Mounted Route</div>
      </ScripeMainLayout>,
    );

    expect(screen.getByTestId("adaptive-sidebar-badge-skeleton")).toBeInTheDocument();
    const navSkeleton = screen.getByTestId("adaptive-nav-skeleton");
    expect(navSkeleton).toHaveAttribute("aria-busy", "true");
    expect(screen.getAllByTestId("adaptive-nav-row-skeleton")).toHaveLength(6);
    expect(screen.getByTestId("adaptive-workspace-switcher-skeleton")).toBeInTheDocument();
    expect(screen.getByTestId("adaptive-context-skeleton")).toBeInTheDocument();
    expect(screen.getByTestId("adaptive-breadcrumbs-skeleton")).toBeInTheDocument();
    // Sidebar header & footer must NOT flash static workspace title or BRAND while loading
    expect(screen.queryByTestId("adaptive-nav-tree")).not.toBeInTheDocument();
    expect(screen.queryByTestId("adaptive-workspace-switcher")).not.toBeInTheDocument();

    // Switching to rail mode renders 6 centered rail icon skeletons
    fireEvent.keyDown(document, { altKey: true, code: "KeyB", key: "b" });
    expect(screen.getAllByTestId("adaptive-nav-rail-skeleton-item")).toHaveLength(6);

    // Resolving navigation swaps skeletons cleanly for live menu items without spinner
    mockIsWorkspaceLoading = false;
    mockWorkspaces = makeWorkspaces(7);
    mockActiveWorkspace = mockWorkspaces[0] ?? null;
    mockRootMenuItems = makeRichMenuTree();
    rerender(
      <ScripeMainLayout>
        <div data-testid="loading-page-child">Mounted Route</div>
      </ScripeMainLayout>,
    );

    expect(screen.queryByTestId("adaptive-nav-skeleton")).not.toBeInTheDocument();
    expect(screen.queryByTestId("adaptive-breadcrumbs-skeleton")).not.toBeInTheDocument();
    expect(screen.getByTestId("adaptive-workspace-switcher")).toBeInTheDocument();
    expect(screen.getByTestId("adaptive-breadcrumbs")).toBeInTheDocument();
    expect(screen.getByTestId("loading-page-child")).toBeInTheDocument();
  });
});
