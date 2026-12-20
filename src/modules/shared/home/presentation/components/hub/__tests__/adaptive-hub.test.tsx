import fs from "node:fs";
import path from "node:path";
import React from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { SYSTEM_PERMISSIONS } from "@core/common/types/permissions";
import { WorkspaceGroup } from "@core/navigation/domain/entities/WorkspaceGroup";
import { WorkspaceHubView } from "../../../views/WorkspaceHubView";
import { clearAllScopedHubRecents, recordScopedHubRecent } from "../hub-recents-storage";

const mockSwitchWorkspace = vi.fn();
const mockTogglePin = vi.fn();
const mockRefreshNavigation = vi.fn();
const mockSetTheme = vi.fn();

let mockLanguage: "en" | "ar" = "en";
let mockDirection: "ltr" | "rtl" = "ltr";
let mockIsLoading = false;
let mockRoutesError: string | null = null;
let mockActiveTenantId: string | null = "tenant-ahly";
let mockActiveTenantName: string | null = "Al-Ahly Sports Club";
let mockActorUsername = "alice";
let mockWorkspaces: WorkspaceGroup[] = [];

vi.mock("@core/routing/navigation", () => ({
  useRouter: () => ({ push: vi.fn() }),
}));

vi.mock("@core/routing/image", () => ({
  default: ({
    unoptimized: _u,
    priority: _p,
    ...rest
  }: React.ImgHTMLAttributes<HTMLImageElement> & { unoptimized?: boolean; priority?: boolean }) => (
    <img alt={rest.alt ?? ""} {...rest} />
  ),
}));

vi.mock("@core/providers/theme-provider", () => ({
  useTheme: () => ({
    resolvedTheme: "dark",
    setTheme: mockSetTheme,
  }),
}));

vi.mock("@core/providers/i18n-provider", () => ({
  useI18n: () => ({
    language: mockLanguage,
    direction: mockDirection,
    setLanguage: vi.fn(),
    t: (key: string, params?: Record<string, string | number>) => {
      if (!params) return key;
      return Object.entries(params).reduce(
        (acc, [k, v]) => acc.replace(`{{${k}}}`, String(v)).replace(`{${k}}`, String(v)),
        key,
      );
    },
  }),
}));

vi.mock("@core/providers/settings-provider", () => ({
  useSettings: () => ({ cardStyle: "default" }),
}));

vi.mock("@core/providers/tenant-branding-provider", () => ({
  useTenantBranding: () => ({
    logoUrl: "/brand/app-logo.svg",
    appName: "SCRIPE",
    isTenantContext: false,
  }),
}));

vi.mock("@core/store/useAppStore", () => ({
  useAppStore: (selector: (s: Record<string, unknown>) => unknown) =>
    selector({
      user: {
        id: `id-${mockActorUsername}`,
        username: mockActorUsername,
        firstName: mockActorUsername,
      },
    }),
}));

vi.mock("@core/hooks/useAdminContext", () => ({
  useAdminContext: () => ({
    activeTenantId: mockActiveTenantId,
    activeTenantName: mockActiveTenantName,
    isPlatform: mockActiveTenantId === null,
  }),
}));

vi.mock("@core/providers/permission-provider", () => ({
  usePermissions: () => ({
    hasPermission: (p: string) => p === SYSTEM_PERMISSIONS.TENANTS_DRILL_DOWN,
    hasAnyPermission: () => false,
  }),
}));

vi.mock("@core/providers/workspace-provider", () => ({
  useWorkspace: () => ({
    workspaceGroups: mockWorkspaces,
    isLoading: mockIsLoading,
    togglePin: mockTogglePin,
    setActiveWorkspace: vi.fn(),
    setActiveRootItemId: vi.fn(),
  }),
}));

vi.mock("@core/providers/navigation-provider", () => ({
  useNavigation: () => ({
    refreshNavigation: mockRefreshNavigation,
  }),
}));

vi.mock("@core/navigation/store/useNavigationStore", () => {
  const store = {
    getState: () => ({
      activeWorkspaceKey: null,
      setActiveWorkspace: vi.fn(),
    }),
  };
  return {
    useNavigationStore: Object.assign(
      (selector: (s: Record<string, unknown>) => unknown) =>
        selector({
          recentWorkspaceKeysByContext: {},
          contextKey: `${mockActiveTenantId ?? "platform"}:${mockActorUsername}`,
          routesContextKey: `${mockActiveTenantId ?? "platform"}:${mockActorUsername}`,
          routesError: mockRoutesError,
          previousWorkspaceKey: null,
          workspaces: new Map(),
          routeDescriptors: new Map(),
          recordRecentWorkspace: vi.fn(),
        }),
      store,
    ),
  };
});

vi.mock("@core/ui/layout/shared", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@core/ui/layout/shared")>();
  return {
    ...actual,
    useWorkspaceTransition: () => ({
      loaderState: { show: false, workspaceName: "", workspaceAbbr: "", accentColor: null },
      switchWorkspace: mockSwitchWorkspace,
      goBackWorkspace: vi.fn(),
    }),
    WorkspaceLoaderOverlay: () => null,
  };
});

vi.mock("@core/components/tenant-context", () => ({
  TenantContextSwitcherDialog: ({ open }: { open: boolean }) =>
    open ? <div data-testid="mock-tenant-switcher-dialog" /> : null,
}));

vi.mock("@core/ui/layout/common", () => ({
  LanguageSwitcher: () => <div data-testid="language-switcher" />,
  NxThemeSwitcher: () => <div data-testid="theme-switcher" />,
}));

vi.mock("@core/ui/user-profile-dropdown", () => ({
  UserProfileDropdown: () => <div data-testid="user-profile-dropdown" />,
}));

vi.mock("@core/ui/routing-progress-bar", () => ({
  startRoutingProgress: vi.fn(),
}));

vi.mock("../../../viewmodels/useHubPersonalFeeds", () => ({
  useHubPersonalFeeds: () => ({
    isImpersonating: false,
    isWelcomeSettled: true,
    notifications: { unreadCount: 0, items: [] },
    isLoadingNotifications: false,
    isNotificationsError: false,
    refetchNotifications: vi.fn(),
    markNotificationAsRead: vi.fn(),
    markAllNotificationsAsRead: vi.fn(),
    isMarkingNotification: false,
    activity: { totalCount: 0, entries: [] },
    isLoadingActivity: false,
    isActivityError: false,
    refetchActivity: vi.fn(),
  }),
}));

function installInMemoryStorage() {
  const backing = new Map<string, string>();
  Object.defineProperty(window, "localStorage", {
    configurable: true,
    value: {
      getItem: (k: string) => backing.get(k) ?? null,
      setItem: (k: string, v: string) => {
        backing.set(k, v);
      },
      removeItem: (k: string) => {
        backing.delete(k);
      },
      clear: () => backing.clear(),
    },
  });
}

function makeWs(
  key: string,
  en: string,
  ar: string,
  opts: Partial<ConstructorParameters<typeof WorkspaceGroup>[0]> = {},
) {
  return new WorkspaceGroup({
    workspaceId: `id-${key}`,
    workspaceKey: key,
    workspaceNameEn: en,
    workspaceNameAr: ar,
    workspaceIcon: "Layers",
    workspaceSortOrder: 1,
    colorHue: 145,
    colorChroma: 0.14,
    workspaceType: "Module",
    menuItems: [],
    isLocked: false,
    homeRoute: `/${key}`,
    platformHomeRoute: null,
    effectiveHomeRoute: `/${key}`,
    isPinned: false,
    pinSortOrder: null,
    accessibleItemCount: 4,
    ...opts,
  });
}

describe("V05.1 S03 Adaptive Hub — SCRIPE-824 Acceptance Suite", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    installInMemoryStorage();
    clearAllScopedHubRecents();
    mockLanguage = "en";
    mockDirection = "ltr";
    mockIsLoading = false;
    mockRoutesError = null;
    mockActiveTenantId = "tenant-ahly";
    mockActiveTenantName = "Al-Ahly Sports Club";
    mockActorUsername = "alice";
    mockWorkspaces = [
      makeWs("admin", "Administration", "الإدارة", {
        workspaceType: "Admin",
        workspaceSortOrder: 1,
        isPinned: true,
        pinSortOrder: 1,
        colorHue: 255,
      }),
      makeWs("crm", "CRM", "إدارة العملاء", {
        workspaceType: "Module",
        workspaceSortOrder: 2,
        isPinned: true,
        pinSortOrder: 2,
        colorHue: 195,
      }),
      makeWs("finance", "Finance", "المالية", {
        workspaceType: "Module",
        workspaceSortOrder: 3,
        isPinned: false,
        colorHue: 145,
      }),
    ];
  });

  it("enforces dedicated Hub layout (no sidebar, no Quick Actions), single tenant selector, favorites-first, and scoped --wc/--wi hues", () => {
    render(<WorkspaceHubView />);

    // Dedicated Hub: zero operational sidebar and zero Quick Actions
    expect(document.querySelector("aside")).toBeNull();
    expect(screen.queryByText(/quick actions/i)).not.toBeInTheDocument();

    // Single authorized tenant selector opening TenantContextSwitcherDialog
    const tenantTrigger = screen.getByRole("button", {
      name: "contextGates.switcher.openSwitcher",
    });
    expect(tenantTrigger).toHaveTextContent("Al-Ahly Sports Club");
    fireEvent.click(tenantTrigger);
    expect(screen.getByTestId("mock-tenant-switcher-dialog")).toBeInTheDocument();

    // Favorites bar shows ALL pinned workspaces (Administration & CRM) + View all filter toggle
    const favBar = screen.getByTestId("hub-favorites-bar");
    expect(favBar).toHaveTextContent("Administration");
    expect(favBar).toHaveTextContent("CRM");

    // Clicking View all filters workspace grid to pinned workspaces only; Done restores all
    const favToggle = screen.getByTestId("hub-favorites-filter-toggle");
    expect(favToggle).toHaveAttribute("aria-pressed", "false");
    fireEvent.click(favToggle);
    expect(favToggle).toHaveAttribute("aria-pressed", "true");
    expect(screen.getAllByTestId("hub-workspace-card")).toHaveLength(2);
    fireEvent.click(favToggle);
    expect(screen.getAllByTestId("hub-workspace-card")).toHaveLength(3);

    // Scoped --wc / --wi live on cards, NEVER stamped onto :root
    const cards = screen.getAllByTestId("hub-workspace-card");
    expect(cards[0].style.getPropertyValue("--wc")).toContain("oklch(0.72");
    expect(cards[0].style.getPropertyValue("--wi")).toContain("oklch(0.46");
    expect(document.documentElement.style.getPropertyValue("--wc")).toBe("");

    // Real backend category filter appears because both Admin & Module exist
    expect(screen.getByTestId("hub-category-select")).toBeInTheDocument();

    // Hub-scoped Alt+T toggles Light/Dark theme via physical KeyT
    fireEvent.keyDown(document, { altKey: true, code: "KeyT", key: "ف" });
    expect(mockSetTheme).toHaveBeenCalledWith("light");
  });

  it("isolates Recently Opened workspaces strictly per (tenantId + actorId) with zero leakage", () => {
    recordScopedHubRecent("tenant-ahly", "alice", "finance", Date.now() - 120_000);
    recordScopedHubRecent("tenant-other", "alice", "crm", Date.now() - 60_000);
    recordScopedHubRecent("tenant-ahly", "bob", "admin", Date.now() - 30_000);

    const { rerender } = render(<WorkspaceHubView />);

    const strip = screen.getByTestId("hub-recent-workspaces-strip");
    expect(strip).toHaveTextContent("Finance");
    expect(strip).not.toHaveTextContent("CRM");
    expect(strip).not.toHaveTextContent("Administration");

    // Switching actor to bob on same tenant isolates recents completely
    mockActorUsername = "bob";
    rerender(<WorkspaceHubView />);
    const bobStrip = screen.getByTestId("hub-recent-workspaces-strip");
    expect(bobStrip).toHaveTextContent("Administration");
    expect(bobStrip).not.toHaveTextContent("Finance");
  });

  it("renders structural skeleton Loading state (zero LoadingSpinner), Error state + Retry, Denied (403) state, and Empty filter state + Clear", () => {
    // 1. Loading state uses @core/ui/skeleton (zero bare LoadingSpinner)
    mockIsLoading = true;
    const { rerender } = render(<WorkspaceHubView />);
    expect(screen.getByTestId("hub-loading-skeleton")).toBeInTheDocument();
    expect(document.querySelector(".animate-spin")).toBeNull();

    // 2. Network / 5xx bootstrap error state with Retry CTA
    mockIsLoading = false;
    mockRoutesError = "HTTP 503 Service Unavailable";
    rerender(<WorkspaceHubView />);
    expect(screen.getByTestId("hub-navigation-error")).toBeInTheDocument();
    fireEvent.click(screen.getByTestId("hub-error-retry-btn"));
    expect(mockRefreshNavigation).toHaveBeenCalledTimes(1);

    // 3. Denied (403) state
    mockRoutesError = "HTTP 403 Forbidden";
    rerender(<WorkspaceHubView />);
    expect(screen.getByTestId("hub-access-denied")).toBeInTheDocument();

    // 4. Search no-match empty state with Clear search CTA
    mockRoutesError = null;
    rerender(<WorkspaceHubView />);
    const input = screen.getByTestId("hub-typeahead-input");
    fireEvent.change(input, { target: { value: "zzzz-no-match" } });
    expect(screen.getByText("workspaceHub.noResults")).toBeInTheDocument();
    fireEvent.click(screen.getByTestId("hub-clear-filters-btn"));
    expect(input).toHaveValue("");
    expect(screen.getAllByTestId("hub-workspace-card")).toHaveLength(3);
  });

  it("enforces Arabic RTL, arena.webp backdrop + Light/Dark scrims, narrow Search-before-Favorites reorder, and responsive 2/3-col CSS", () => {
    mockLanguage = "ar";
    mockDirection = "rtl";
    render(<WorkspaceHubView />);

    expect(screen.getByTestId("adaptive-hub-root")).toHaveAttribute("dir", "rtl");
    expect(screen.getByTestId("hub-favorites-bar")).toHaveTextContent("الإدارة");
    expect(screen.getByTestId("hub-workspace-grid")).toHaveTextContent("المالية");

    // Verify independent arena.webp asset exists in public/assets/hub/arena.webp
    const assetPath = path.resolve(process.cwd(), "public/assets/hub/arena.webp");
    expect(fs.existsSync(assetPath)).toBe(true);

    // Verify V05.1 CSS module contract
    const cssPath = path.resolve(
      process.cwd(),
      "src/modules/shared/home/presentation/components/hub/adaptive-hub.module.css",
    );
    const css = fs.readFileSync(cssPath, "utf-8").replaceAll("\r\n", "\n");
    expect(css).toContain('url("/assets/hub/arena.webp")');
    expect(css).toContain(":global(html.dark) .hubCanvas");
    // Desktop (>1180px): Founder-approved V05.1 S03 ("favorites favorites" / "title filters" / "grid grid")
    expect(css).toContain('"favorites favorites"\n    "title filters"\n    "grid grid"');
    // Narrow (<=1180px): DOM-aligned filters -> favorites -> title -> grid (HB-01)
    expect(css).toContain('"filters"\n      "favorites"\n      "title"\n      "grid"');
    // Layout collapse stays strictly in @media (max-width: 1180px); coarse-pointer only gets touch floor
    expect(css).toContain("@media (max-width: 1180px) {");
    expect(css).toContain("@media (max-width: 1180px), (hover: none) and (pointer: coarse) {");
    const layoutNarrowBlock = css.slice(
      css.indexOf("@media (max-width: 1180px) {"),
      css.indexOf("@media (max-width: 1180px), (hover: none) and (pointer: coarse) {"),
    );
    expect(layoutNarrowBlock).toContain(
      '"filters"\n      "favorites"\n      "title"\n      "grid"',
    );
    expect(layoutNarrowBlock).not.toContain(".favoritePinBtn");
    // Touch-target parity: 44x44px favorite pin button on tablet & mobile (<=1180px) and coarse pointer
    const touchFloorBlock = css.slice(
      css.indexOf("@media (max-width: 1180px), (hover: none) and (pointer: coarse) {"),
    );
    expect(touchFloorBlock).toMatch(
      /\.favoritePinBtn\s*\{[^}]*min-width:\s*44px;[^}]*min-height:\s*44px;/,
    );
    expect(touchFloorBlock).not.toContain("min-width: 40px");
    // Responsive 3-col desktop, 2-col tablet portrait & mobile
    expect(css).toContain("grid-template-columns: repeat(3, minmax(0, 1fr))");
    expect(css).toContain("grid-template-columns: repeat(2, minmax(0, 1fr))");
    // Zero silent nth-child truncation, 100% logical CSS, RTL letter-spacing & dual reduced-motion
    expect(css).not.toContain(":nth-child(n+");
    expect(css).not.toMatch(/\b(margin-left|margin-right|padding-left|padding-right)\b/);
    expect(css).toContain("letter-spacing: 0 !important");
    expect(css).toContain("prefers-reduced-motion: reduce");
    expect(css).toContain('[data-reduced-motion="true"]');
  });
});
