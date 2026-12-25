"use client";

/**
 * ScripeMainLayout — Single Operational SCRIPE Layout Shell (`SCRIPE-823` / `SCRIPE-836`).
 *
 * Mounts inside `<AuthenticatedShellFrame>` with zero provider duplication:
 *  - Single Adaptive Sidebar (`expanded` 260px / `rail` 64px with flyouts / `focus` 0px /
 *    opaque tablet & mobile overlay drawer) — ZERO duplicate permanent sidebars.
 *  - Power-user keyboard shortcuts (`Ctrl/Cmd+K` search palette, `Ctrl/Cmd+B` & `Alt+B` sidebar,
 *    `Ctrl/Cmd+\` focus mode) safely guarded against editable elements.
 *  - Inline detail-route `<- Back` button (`router.back()` with parent breadcrumb fallback)
 *    plus responsive middle-breadcrumb `...` collapse dropdown on narrow viewports.
 *  - Scroll-aware hairline shadows (`data-scrolled="true"`) on both `.navScroll` and canvas.
 *  - Scoped Recent Pages recording (`scr_pref_recent_pages`) and workspace-scoped Pinned pages.
 */

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import dynamic from "@core/routing/dynamic";
import Link from "@core/routing/link";
import { usePathname, useRouter } from "@core/routing/navigation";
import { ArrowLeft, ChevronRight, Home } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@core/ui/dropdown-menu";
import { Skeleton } from "@core/ui/skeleton";
import { TooltipProvider } from "@core/ui/tooltip";
import { WorkspaceTransitionContext } from "@core/ui/layout/shared/workspace-transition-context";
import { formatBreadcrumbEntityDetailsLabel } from "@core/ui/layout/shared/breadcrumb-entity-label";
import { useI18n } from "@core/providers/i18n-provider";
import { useSettings } from "@core/providers/settings-provider";
import { useAdminContext } from "@core/hooks/useAdminContext";
import { useAppStore } from "@core/store/useAppStore";
import { useNavigationStore } from "@core/navigation/store/useNavigationStore";
import {
  useRailStartPageToggle,
  type RailStartPageActionState,
} from "@core/navigation/presentation/hooks/useRailStartPageToggle";
import { BRAND } from "@core/config/branding";
import { SYSTEM_PERMISSIONS } from "@core/common/types/permissions";
import { startRoutingProgress } from "@core/ui/routing-progress-bar";
import { cn } from "@core/common/utils";
import type { MenuItem, WorkspaceGroup } from "@core/navigation";
import {
  buildAdaptiveNavTree,
  isInTabRouteNavigation,
  isSameAdaptiveDestination,
  resolveAdaptiveActiveRoute,
  resolveAdaptiveBreadcrumbs,
  resolveAdaptivePrimaryAdminKey,
  resolveAdaptiveWorkspaceHomeHref,
  type AdaptiveBreadcrumbSegment,
} from "./adaptive-nav-model";
import { recordRecentPage } from "./adaptive-shell-preferences";
import { useAdaptiveShellState } from "./use-adaptive-shell-state";
import { WorkspaceLoaderOverlay } from "@core/ui/layout/shared/workspace-loader-overlay";
import { AdaptiveSidebar } from "./AdaptiveSidebar";
import { AdaptiveMobileDrawer } from "./AdaptiveMobileDrawer";
import { AdaptiveTopbar } from "./AdaptiveTopbar";
import { AdaptiveWorkspaceSwitcher } from "./AdaptiveWorkspaceSwitcher";
import { AdaptiveFooter } from "./AdaptiveFooter";
import { isCommandSearchShortcut } from "@core/common/keyboard-shortcuts";
import {
  NOOP_TRANSITION_BRIDGE,
  useLiveWorkspaceTransitionBridge,
  useOptionalPermissions,
  useOptionalQueryClient,
  useOptionalWorkspace,
  type AdaptiveTransitionBridgeValue,
  type OptionalWorkspaceContext,
} from "./use-adaptive-shell-runtime";
import styles from "./scripe-main-layout.module.css";

const LazyAdaptiveSearchPalette = dynamic(
  () => import("./AdaptiveSearchPalette").then((m) => ({ default: m.AdaptiveSearchPalette })),
  { loading: () => null },
);
const LazyWorkspaceUpgradeDialog = dynamic(
  () =>
    import("@core/ui/layout/shared/workspace-upgrade-dialog").then((m) => ({
      default: m.WorkspaceUpgradeDialog,
    })),
  { loading: () => null },
);

const EMPTY_WORKSPACE_GROUPS: readonly WorkspaceGroup[] = [];
const EMPTY_MENU_ITEMS: readonly MenuItem[] = [];

const AI_COPILOT_DEMO_ENABLED = process.env.VITE_SCRIPE_AI_DEMO === "true";
const AiCopilotDemoHost = AI_COPILOT_DEMO_ENABLED
  ? dynamic(() =>
      import("@/features/ai-copilot-demo").then((m) => ({ default: m.AiCopilotDemoHost })),
    )
  : null;

export interface ScripeMainLayoutProps {
  /** Operational workspace route content rendered inside `<main id="nexus-content">`. */
  children: React.ReactNode;
}

interface LiveTransitionHostProps {
  children: (bridge: AdaptiveTransitionBridgeValue) => React.ReactNode;
}

function LiveWorkspaceTransitionHost({ children }: LiveTransitionHostProps) {
  const bridge = useLiveWorkspaceTransitionBridge();
  return <>{children(bridge)}</>;
}

/**
 * Isolated observer mounting ONLY when `PermissionProvider` is active so minimal harnesses
 * without `PermissionProvider` keep zero throws while full runtimes get live start-page actions.
 */
function AdaptiveStartPageObserver({
  activeWorkspace,
  activeRootItem,
  rootMenuItems,
  pathname,
  language,
  t,
  onChange,
}: {
  activeWorkspace: WorkspaceGroup | null;
  activeRootItem: MenuItem | null;
  rootMenuItems: readonly MenuItem[];
  pathname: string;
  language: string;
  t: (key: string, params?: Record<string, string | number>) => string;
  onChange: (state: RailStartPageActionState | undefined) => void;
}) {
  const actionState = useRailStartPageToggle({
    activeWorkspace,
    activeRootItem,
    rootMenuItems,
    pathname,
    language,
    t,
  });

  const handlersRef = useRef({
    onSetAsStartPage: actionState.onSetAsStartPage,
    onResetStartPage: actionState.onResetStartPage,
  });

  useEffect(() => {
    handlersRef.current = {
      onSetAsStartPage: actionState.onSetAsStartPage,
      onResetStartPage: actionState.onResetStartPage,
    };
  }, [actionState.onSetAsStartPage, actionState.onResetStartPage]);

  useEffect(() => {
    onChange({
      kind: actionState.kind,
      workspaceName: actionState.workspaceName,
      currentPageName: actionState.currentPageName,
      enforcingRoleName: actionState.enforcingRoleName,
      isPending: actionState.isPending,
      onSetAsStartPage: () => handlersRef.current.onSetAsStartPage(),
      onResetStartPage: () => handlersRef.current.onResetStartPage(),
    });
  }, [
    actionState.kind,
    actionState.workspaceName,
    actionState.currentPageName,
    actionState.enforcingRoleName,
    actionState.isPending,
    onChange,
  ]);

  useEffect(() => () => onChange(undefined), [onChange]);

  return null;
}

function useAdaptiveShellController({
  workspace,
  transitionBridge,
}: {
  workspace: OptionalWorkspaceContext;
  transitionBridge: AdaptiveTransitionBridgeValue;
}) {
  const { direction, language, t } = useI18n();
  const { showBreadcrumbs = true, showFooter = true, collapsibleSidebar = true } = useSettings();
  const { activeTenantId, isPlatform } = useAdminContext();
  const userScope = useAppStore((s) => s.user?.id ?? s.user?.username ?? null);
  const pathname = usePathname() ?? "/";
  const router = useRouter();
  const permissions = useOptionalPermissions();
  const queryClient = useOptionalQueryClient();
  const breadcrumbOverride = useNavigationStore((s) => s.breadcrumbOverride);
  const workspaceRouteMap = useNavigationStore((s) => s.workspaceRouteMap);

  const [searchOpen, setSearchOpen] = useState(false);
  const [contextSwitcherOpen, setContextSwitcherOpen] = useState(false);
  const [lockedWorkspace, setLockedWorkspace] = useState<WorkspaceGroup | null>(null);
  const [navigatingFromPath, setNavigatingFromPath] = useState<string | null>(null);
  const [startPageAction, setStartPageAction] = useState<RailStartPageActionState | undefined>();

  const mobileToggleRef = useRef<HTMLButtonElement>(null);
  const sidebarToggleRef = useRef<HTMLButtonElement>(null);
  const focusExitRef = useRef<HTMLButtonElement>(null);
  const pathnameRef = useRef(pathname);
  const isNavigating = navigatingFromPath !== null && navigatingFromPath === pathname;

  useEffect(() => {
    pathnameRef.current = pathname;
  }, [pathname]);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (isCommandSearchShortcut(event)) {
        event.preventDefault();
        setSearchOpen((prev) => !prev);
      }
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, []);

  useEffect(() => {
    let safetyTimer: ReturnType<typeof setTimeout> | null = null;
    const clearSafety = () => {
      if (safetyTimer) {
        clearTimeout(safetyTimer);
        safetyTimer = null;
      }
    };
    const handleStart = () => {
      clearSafety();
      setNavigatingFromPath(pathnameRef.current);
      // Clear abandoned starts if navigation is cancelled without a stop event
      safetyTimer = setTimeout(() => {
        setNavigatingFromPath(null);
      }, 8000);
    };
    const handleStop = () => {
      clearSafety();
      setNavigatingFromPath(null);
    };
    window.addEventListener("routing-progress-start", handleStart);
    window.addEventListener("routing-progress-stop", handleStop);
    return () => {
      clearSafety();
      window.removeEventListener("routing-progress-start", handleStart);
      window.removeEventListener("routing-progress-stop", handleStop);
    };
  }, []);

  const workspaceGroups = workspace?.workspaceGroups ?? EMPTY_WORKSPACE_GROUPS;
  const activeWorkspace = workspace?.activeWorkspace ?? null;
  const activeWorkspaceKey = activeWorkspace?.workspaceKey ?? null;
  const activeRootItem = workspace?.activeRootItem ?? null;
  const rootMenuItems = workspace?.rootMenuItems ?? EMPTY_MENU_ITEMS;

  const canAccessRoute = permissions ? permissions.canAccessPage : undefined;
  const navNodes = useMemo(
    () =>
      buildAdaptiveNavTree(rootMenuItems, {
        language,
        canAccessRoute,
      }),
    [rootMenuItems, language, canAccessRoute],
  );

  const activeRoute = useMemo(
    () => resolveAdaptiveActiveRoute(navNodes, pathname),
    [navNodes, pathname],
  );
  const isNavLoading = Boolean(
    (workspace?.isLoading || workspace?.isWorkspaceLoading) && navNodes.length === 0,
  );

  const shellState = useAdaptiveShellState({
    activeRoute,
    pathname,
    collapsibleSidebar,
  });

  const workspaceTitle = activeWorkspace ? activeWorkspace.getLocalizedName(language) : BRAND.name;
  const workspaceSubtitle = activeWorkspace
    ? activeWorkspace.isModuleWorkspace
      ? t("chrome.section.module")
      : t("chrome.section.platform")
    : t("chrome.section.workspace");
  const workspaceIcon = activeWorkspace?.workspaceIcon || "Layers";
  const workspaceHref = resolveAdaptiveWorkspaceHomeHref({
    activeWorkspace,
    navNodes,
    workspaceRouteMap,
    isPlatformContext: isPlatform,
    canAccessRoute,
  });

  const primaryAdminKey = useMemo(
    () => resolveAdaptivePrimaryAdminKey(workspaceGroups),
    [workspaceGroups],
  );
  const canGoBackToAdmin = Boolean(
    primaryAdminKey && activeWorkspace && activeWorkspace.workspaceKey !== primaryAdminKey,
  );

  const customStartPageHref =
    activeWorkspace?.effectiveHomeSource === "PersonalOverride" &&
    !activeWorkspace.isEffectiveHomeEnforced
      ? activeWorkspace.effectiveHomeRoute
      : null;

  const breadcrumbs = useMemo(
    () =>
      resolveAdaptiveBreadcrumbs({
        workspaceLabel: activeWorkspace ? workspaceTitle : null,
        workspaceHref,
        activeRoute,
        pathname,
        breadcrumbOverride,
        fallbackDetailsLabel: t("common.details"),
        resolveDetailsLabel: (parentSegment) =>
          formatBreadcrumbEntityDetailsLabel(parentSegment, t),
      }),
    [activeWorkspace, workspaceTitle, workspaceHref, activeRoute, pathname, breadcrumbOverride, t],
  );

  // Record active authorized page visits for Command Palette "Recent Pages"
  const activeLeafLabel = breadcrumbs[breadcrumbs.length - 1]?.label ?? "";
  useEffect(() => {
    if (!activeRoute.activeHref || !activeWorkspaceKey) return;
    recordRecentPage({
      tenantId: activeTenantId,
      userId: userScope,
      href: activeRoute.activeHref,
      label: activeLeafLabel,
      workspaceKey: activeWorkspaceKey,
    });
  }, [activeRoute.activeHref, activeWorkspaceKey, activeTenantId, userScope, activeLeafLabel]);

  const handleCloseDrawer = useCallback(() => {
    shellState.setDrawerOpen(false);
  }, [shellState]);

  const handleOpenDrawer = useCallback(() => {
    shellState.setDrawerOpen(true);
  }, [shellState]);

  const canSwitchContext = Boolean(
    permissions &&
    (permissions.hasPermission(SYSTEM_PERMISSIONS.TENANTS_DRILL_DOWN) ||
      permissions.hasPermission(SYSTEM_PERMISSIONS.IDENTITY_CONTEXT_SWITCH)),
  );

  const handleUpgradeLockedWorkspace = useCallback(() => {
    const isNeedsTenant = lockedWorkspace?.lockReason === "TenantContextRequired";
    setLockedWorkspace(null);

    if (isNeedsTenant) {
      if (canSwitchContext && queryClient) {
        setContextSwitcherOpen(true);
        return;
      }
      if (!isSameAdaptiveDestination("/tenants", pathname)) {
        startRoutingProgress();
        router.push("/tenants");
      }
      return;
    }

    if (!isSameAdaptiveDestination("/my-subscription", pathname)) {
      startRoutingProgress();
      router.push("/my-subscription");
    }
  }, [lockedWorkspace, canSwitchContext, queryClient, pathname, router]);

  const drawerReturnFocusRef =
    shellState.viewportBand === "mobile" ? mobileToggleRef : sidebarToggleRef;

  const startPageObserverNode = permissions ? (
    <AdaptiveStartPageObserver
      activeWorkspace={activeWorkspace}
      activeRootItem={activeRootItem}
      rootMenuItems={rootMenuItems}
      pathname={pathname}
      language={language}
      t={t}
      onChange={setStartPageAction}
    />
  ) : null;

  const isDeepDetailRoute =
    breadcrumbs.length >= 3 ||
    breadcrumbs.some((crumb) => crumb.id === "detail-leaf" || crumb.id === "override-leaf");
  const parentBreadcrumbHref =
    [...breadcrumbs].reverse().find((crumb) => !crumb.isCurrent && crumb.href)?.href ??
    (workspaceHref && !isSameAdaptiveDestination(workspaceHref, pathname) ? workspaceHref : "/hub");

  const handleBreadcrumbBack = useCallback(() => {
    if (
      typeof window !== "undefined" &&
      window.history.length > 1 &&
      typeof router.back === "function"
    ) {
      router.back();
      return;
    }
    if (!isSameAdaptiveDestination(parentBreadcrumbHref, pathname)) {
      startRoutingProgress();
      router.push(parentBreadcrumbHref);
    }
  }, [parentBreadcrumbHref, pathname, router]);

  const shouldCollapseMiddleBreadcrumbs =
    breadcrumbs.length >= 3 && (shellState.viewportBand !== "desktop" || breadcrumbs.length >= 5);
  const firstCrumb = breadcrumbs[0] ?? null;
  const middleBreadcrumbs = shouldCollapseMiddleBreadcrumbs ? breadcrumbs.slice(1, -1) : [];
  const lastCrumb = breadcrumbs[breadcrumbs.length - 1] ?? null;

  const renderBreadcrumbSegment = (crumb: AdaptiveBreadcrumbSegment) =>
    crumb.isCurrent || !crumb.href ? (
      <span
        aria-current={crumb.isCurrent ? "page" : undefined}
        className={crumb.isCurrent ? styles.breadcrumbCurrent : "text-nx-ink-2"}
      >
        {crumb.label}
      </span>
    ) : (
      <Link
        href={crumb.href}
        onClick={(event) => {
          if (isInTabRouteNavigation(event, crumb.href!, pathname)) {
            startRoutingProgress();
          }
        }}
        className={styles.breadcrumbLink}
      >
        {crumb.label}
      </Link>
    );

  const breadcrumbSeparator = (
    <ChevronRight
      className="h-3.5 w-3.5 shrink-0 text-nx-ink-3 rtl:rotate-180"
      aria-hidden="true"
    />
  );

  const breadcrumbNav =
    showBreadcrumbs && isNavLoading ? (
      <div
        aria-hidden="true"
        data-testid="adaptive-breadcrumbs-skeleton"
        className={styles.breadcrumbBar}
      >
        <Skeleton shape="block" className="h-4 w-4 shrink-0 rounded-[4px]" />
        {breadcrumbSeparator}
        <Skeleton shape="text" className="h-3.5 w-24" />
        {breadcrumbSeparator}
        <Skeleton shape="text" className="h-3.5 w-32" />
      </div>
    ) : showBreadcrumbs && breadcrumbs.length > 0 ? (
      <nav
        aria-label={t("nav.breadcrumb")}
        data-testid="adaptive-breadcrumbs"
        className={styles.breadcrumbBar}
      >
        {isDeepDetailRoute && (
          <button
            type="button"
            data-testid="adaptive-breadcrumb-back"
            onClick={handleBreadcrumbBack}
            className={styles.breadcrumbBackBtn}
          >
            <ArrowLeft className="h-3.5 w-3.5 shrink-0 rtl:rotate-180" aria-hidden="true" />
            <span>{t("common.back")}</span>
          </button>
        )}

        <Link
          href="/hub"
          aria-label={t("chrome.hub")}
          onClick={(event) => {
            if (isInTabRouteNavigation(event, "/hub", pathname)) {
              startRoutingProgress();
            }
          }}
          className={cn(styles.breadcrumbLink, styles.breadcrumbHomeLink)}
        >
          <Home className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>

        {shouldCollapseMiddleBreadcrumbs &&
        firstCrumb &&
        lastCrumb &&
        middleBreadcrumbs.length > 0 ? (
          <>
            {breadcrumbSeparator}
            {renderBreadcrumbSegment(firstCrumb)}
            {breadcrumbSeparator}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  data-testid="adaptive-breadcrumb-ellipsis"
                  aria-label={t("chrome.adaptiveShell.moreBreadcrumbs")}
                  className={styles.breadcrumbEllipsisBtn}
                >
                  <span aria-hidden="true">…</span>
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent
                align="start"
                sideOffset={6}
                data-testid="adaptive-breadcrumb-ellipsis-menu"
                className="min-w-44 p-1"
              >
                {middleBreadcrumbs.map((crumb) =>
                  crumb.href ? (
                    <DropdownMenuItem key={crumb.id} asChild>
                      <Link
                        href={crumb.href}
                        onClick={(event) => {
                          if (isInTabRouteNavigation(event, crumb.href!, pathname)) {
                            startRoutingProgress();
                          }
                        }}
                      >
                        <span className="truncate">{crumb.label}</span>
                      </Link>
                    </DropdownMenuItem>
                  ) : (
                    <DropdownMenuItem key={crumb.id} disabled>
                      <span className="truncate">{crumb.label}</span>
                    </DropdownMenuItem>
                  ),
                )}
              </DropdownMenuContent>
            </DropdownMenu>
            {breadcrumbSeparator}
            {renderBreadcrumbSegment(lastCrumb)}
          </>
        ) : (
          breadcrumbs.map((crumb) => (
            <React.Fragment key={crumb.id}>
              {breadcrumbSeparator}
              {renderBreadcrumbSegment(crumb)}
            </React.Fragment>
          ))
        )}
      </nav>
    ) : null;

  const renderTopbar = (extraActions: React.ReactNode) => (
    <AdaptiveTopbar
      workspaces={workspaceGroups}
      activeWorkspace={activeWorkspace}
      onSwitchWorkspace={(key) => transitionBridge.switchWorkspace(key)}
      onSelectLockedWorkspace={setLockedWorkspace}
      onTogglePin={workspace ? workspace.togglePin : undefined}
      canGoBackToAdmin={canGoBackToAdmin}
      onGoBackToAdmin={transitionBridge.goBackWorkspace}
      isFocusMode={shellState.effectiveInlineMode === "focus"}
      onExitFocusMode={shellState.exitFocusMode}
      isDrawerOpen={shellState.drawerOpen}
      onOpenDrawer={handleOpenDrawer}
      mobileToggleRef={mobileToggleRef}
      onOpenSearch={() => setSearchOpen(true)}
      permissions={permissions}
      hasQueryClient={Boolean(queryClient)}
      extraActions={extraActions}
      contextSwitcherOpen={contextSwitcherOpen}
      onContextSwitcherOpenChange={setContextSwitcherOpen}
      focusExitRef={focusExitRef}
      isLoading={isNavLoading}
    />
  );

  const renderSidebar = (drawerMode: boolean) => (
    <AdaptiveSidebar
      nodes={navNodes}
      workspaceKey={activeWorkspaceKey}
      tenantScope={activeTenantId}
      userScope={userScope}
      workspaceTitle={workspaceTitle}
      workspaceSubtitle={workspaceSubtitle}
      workspaceIcon={workspaceIcon}
      workspaceColorHue={activeWorkspace?.colorHue}
      workspaceColorChroma={activeWorkspace?.colorChroma}
      activeRoute={activeRoute}
      mode={drawerMode ? "drawer" : shellState.effectiveInlineMode}
      isFocusMode={shellState.effectiveInlineMode === "focus"}
      isGroupExpanded={shellState.isGroupExpanded}
      onToggleGroup={shellState.toggleGroupExpanded}
      activeDrillDownId={shellState.activeDrillDownId}
      onEnterDrillDown={shellState.enterDrillDown}
      onExitDrillDown={shellState.exitDrillDown}
      onToggleNavigation={drawerMode ? handleCloseDrawer : shellState.toggleNavigation}
      onToggleFocusMode={shellState.toggleFocusMode}
      onNavigate={drawerMode ? handleCloseDrawer : undefined}
      canCollapseSidebar={collapsibleSidebar}
      customStartPageHref={customStartPageHref}
      startPageIndicatorLabel={t("chrome.startPageIndicator")}
      startPageAction={startPageAction}
      canGoBackToAdmin={canGoBackToAdmin}
      onGoBackToAdmin={transitionBridge.goBackWorkspace}
      toggleButtonRef={drawerMode ? undefined : sidebarToggleRef}
      isLoading={isNavLoading}
      drawerWorkspaceHeader={
        drawerMode && (isNavLoading || workspaceGroups.length > 0) ? (
          <AdaptiveWorkspaceSwitcher
            workspaces={workspaceGroups}
            activeWorkspace={activeWorkspace}
            onSwitchWorkspace={(key) => transitionBridge.switchWorkspace(key)}
            onSelectLockedWorkspace={setLockedWorkspace}
            onTogglePin={workspace ? workspace.togglePin : undefined}
            canGoBackToAdmin={canGoBackToAdmin}
            onGoBackToAdmin={transitionBridge.goBackWorkspace}
            compact
            isLoading={isNavLoading}
            onNavigate={handleCloseDrawer}
          />
        ) : undefined
      }
    />
  );

  const overlaysAndModals = (
    <>
      <AdaptiveMobileDrawer
        open={shellState.drawerOpen}
        onClose={handleCloseDrawer}
        returnFocusRef={drawerReturnFocusRef}
        fallbackFocusRef={focusExitRef}
      >
        {renderSidebar(true)}
      </AdaptiveMobileDrawer>

      {searchOpen && (
        <LazyAdaptiveSearchPalette
          open={searchOpen}
          onOpenChange={setSearchOpen}
          workspace={workspace}
          onSwitchWorkspace={transitionBridge.switchWorkspace}
        />
      )}

      {lockedWorkspace && (
        <LazyWorkspaceUpgradeDialog
          workspaceName={lockedWorkspace.getLocalizedName(language)}
          isNeedsTenant={lockedWorkspace.lockReason === "TenantContextRequired"}
          onClose={() => setLockedWorkspace(null)}
          onUpgrade={handleUpgradeLockedWorkspace}
        />
      )}
    </>
  );

  return {
    pathname,
    direction,
    isNavigating,
    showFooter,
    shellState,
    breadcrumbNav,
    startPageObserverNode,
    renderTopbar,
    renderSidebar,
    overlaysAndModals,
  };
}

interface AdaptiveShellBodyProps {
  children: React.ReactNode;
  workspace: OptionalWorkspaceContext;
  transitionBridge: AdaptiveTransitionBridgeValue;
}

function AdaptiveShellBody({ children, workspace, transitionBridge }: AdaptiveShellBodyProps) {
  const { t } = useI18n();
  const shellBackgroundRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLDivElement>(null);
  const mainRef = useRef<HTMLElement>(null);
  const controller = useAdaptiveShellController({ workspace, transitionBridge });
  const [canvasScrollState, setCanvasScrollState] = useState<{
    pathname: string;
    scrolled: boolean;
  }>({ pathname: "", scrolled: false });

  const isCanvasScrolled =
    canvasScrollState.pathname === controller.pathname && canvasScrollState.scrolled;

  const handleCanvasScroll = () => {
    const scrolled =
      (canvasRef.current?.scrollTop ?? 0) > 2 || (mainRef.current?.scrollTop ?? 0) > 2;
    setCanvasScrollState((prev) =>
      prev.pathname === controller.pathname && prev.scrolled === scrolled
        ? prev
        : { pathname: controller.pathname, scrolled },
    );
  };

  const transitionContextValue = useMemo(
    () => ({
      switchWorkspace: transitionBridge.switchWorkspace,
      goBackWorkspace: transitionBridge.goBackWorkspace,
    }),
    [transitionBridge.switchWorkspace, transitionBridge.goBackWorkspace],
  );

  useEffect(() => {
    document.documentElement.setAttribute("data-shell", "adaptive");
  }, []);

  // Apply native `inert` to background shell when overlay drawer is open (R-5)
  useEffect(() => {
    const el = shellBackgroundRef.current;
    if (!el) return;
    if (controller.shellState.drawerOpen) {
      el.setAttribute("inert", "");
    } else {
      el.removeAttribute("inert");
    }
    return () => {
      el.removeAttribute("inert");
    };
  }, [controller.shellState.drawerOpen]);

  const renderShell = (copilotTrigger: React.ReactNode, copilotPanel: React.ReactNode) => (
    <WorkspaceTransitionContext.Provider value={transitionContextValue}>
      <TooltipProvider delayDuration={400} skipDelayDuration={300}>
        {controller.startPageObserverNode}
        <div
          data-testid="adaptive-shell-layout"
          data-shell-host="adaptive"
          data-nav-mode={controller.shellState.effectiveInlineMode}
          data-viewport-band={controller.shellState.viewportBand}
          className={cn(styles.shellRoot, controller.direction === "rtl" ? "rtl" : "ltr")}
        >
          {/* Skip to main content anchor preserving #nexus-content parity (DEP-014) */}
          <a
            href="#nexus-content"
            className="sr-only focus:not-sr-only focus:fixed focus:start-2 focus:top-2 focus:z-tooltip focus:rounded-nx-control focus:bg-nx-accent-fill focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-nx-on-fill focus:shadow-nx-focus focus:outline-none"
          >
            {t("nav.skipToContent")}
          </a>

          {transitionBridge.loaderState.show && (
            <WorkspaceLoaderOverlay
              show={transitionBridge.loaderState.show}
              workspaceName={transitionBridge.loaderState.workspaceName}
              workspaceAbbr={transitionBridge.loaderState.workspaceAbbr}
              accentColor={transitionBridge.loaderState.accentColor}
            />
          )}

          {/* Background shell grid contents — marked inert when overlay drawer is open */}
          <div
            ref={shellBackgroundRef}
            aria-hidden={controller.shellState.drawerOpen ? "true" : undefined}
            className="contents"
          >
            {controller.renderTopbar(copilotTrigger)}
            {controller.renderSidebar(false)}

            {/* Content Canvas with single 16px leading corner & scroll-aware top hairline */}
            <div
              ref={canvasRef}
              data-testid="adaptive-canvas"
              data-scrolled={isCanvasScrolled ? "true" : undefined}
              onScroll={handleCanvasScroll}
              className={styles.canvas}
            >
              {controller.breadcrumbNav}

              <main
                ref={mainRef}
                id="nexus-content"
                tabIndex={-1}
                data-scrolled={isCanvasScrolled ? "true" : undefined}
                onScroll={handleCanvasScroll}
                className="min-h-0 outline-none"
                style={{
                  flex: "1 0 auto",
                  opacity: controller.isNavigating ? 0.35 : 1,
                }}
              >
                {children}
              </main>

              {controller.showFooter && <AdaptiveFooter />}
            </div>

            {copilotPanel}
          </div>

          {controller.overlaysAndModals}
        </div>
      </TooltipProvider>
    </WorkspaceTransitionContext.Provider>
  );

  if (AiCopilotDemoHost) {
    return (
      <AiCopilotDemoHost>
        {({ triggerNode, panelNode }) => renderShell(triggerNode, panelNode)}
      </AiCopilotDemoHost>
    );
  }

  return renderShell(null, null);
}

/**
 * Single operational shell for all SCRIPE modules (`ScripeMainLayout`).
 * Replaces dual-shell switching with the permanent Adaptive dark-chrome architecture.
 */
export function ScripeMainLayout({ children }: ScripeMainLayoutProps) {
  const workspace = useOptionalWorkspace();

  if (workspace) {
    return (
      <LiveWorkspaceTransitionHost>
        {(bridge) => (
          <AdaptiveShellBody workspace={workspace} transitionBridge={bridge}>
            {children}
          </AdaptiveShellBody>
        )}
      </LiveWorkspaceTransitionHost>
    );
  }

  return (
    <AdaptiveShellBody workspace={null} transitionBridge={NOOP_TRANSITION_BRIDGE}>
      {children}
    </AdaptiveShellBody>
  );
}
