"use client";

/**
 * AdaptiveShellLayout — Production V02/V03/V04 Adaptive Shell (`SCRIPE-823` / `SCRIPE-836`).
 *
 * Mounts inside `<AuthenticatedShellFrame>` with zero provider duplication:
 *  - Single Adaptive Sidebar (`expanded` 260px / `rail` 64px with flyouts / `focus` 0px /
 *    opaque tablet & mobile overlay drawer) — ZERO duplicate permanent sidebars.
 *  - Preserves `WorkspaceTransitionContext`, `WorkspaceLoaderOverlay`, `WorkspaceUpgradeDialog`,
 *    `#nexus-content` skip-link target, `showBreadcrumbs`/`showNotifications`/`collapsibleSidebar`/
 *    `showFooter` settings, start-page pinning, entity-singular detail breadcrumbs, workspace pin
 *    toggling, `Back to Admin`, and optional `AiCopilotDemoHost`.
 *  - Applies `inert` + `aria-hidden` to background header/canvas while overlay drawer is open
 *    and cleans up automatically on close or viewport resize across breakpoints (`R-5`).
 */

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import dynamic from "@core/routing/dynamic";
import Link from "@core/routing/link";
import { usePathname, useRouter } from "@core/routing/navigation";
import { ChevronRight, Home } from "lucide-react";
import { TooltipProvider } from "@core/ui/tooltip";
import { WorkspaceTransitionContext } from "@core/ui/layout/shared/workspace-transition-context";
import { formatBreadcrumbEntityDetailsLabel } from "@core/ui/layout/shared/breadcrumb-entity-label";
import { useI18n } from "@core/providers/i18n-provider";
import { useSettings } from "@core/providers/settings-provider";
import { useAdminContext } from "@core/hooks/useAdminContext";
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
} from "./adaptive-nav-model";
import {
  useAdaptiveShellState,
  type AdaptiveDesktopMode,
  type AdaptiveViewportBand,
} from "./use-adaptive-shell-state";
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
import styles from "./adaptive-shell.module.css";

const LazyAdaptiveSearchPalette = dynamic(
  () => import("./AdaptiveSearchPalette").then((m) => ({ default: m.AdaptiveSearchPalette })),
  { loading: () => null },
);
const LazyWorkspaceLoaderOverlay = dynamic(
  () =>
    import("@core/ui/layout/shared/workspace-loader-overlay").then((m) => ({
      default: m.WorkspaceLoaderOverlay,
    })),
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

export interface AdaptiveShellLayoutProps {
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
  const { isPlatform } = useAdminContext();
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

  const breadcrumbNav =
    showBreadcrumbs && breadcrumbs.length > 0 ? (
      <nav
        aria-label={t("nav.breadcrumb")}
        data-testid="adaptive-breadcrumbs"
        className={styles.breadcrumbBar}
      >
        <Link
          href="/hub"
          aria-label={t("chrome.hub")}
          onClick={(event) => {
            if (isInTabRouteNavigation(event, "/hub", pathname)) {
              startRoutingProgress();
            }
          }}
          className={styles.breadcrumbLink}
        >
          <Home className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
        {breadcrumbs.map((crumb) => (
          <React.Fragment key={crumb.id}>
            <ChevronRight
              className="h-3.5 w-3.5 shrink-0 text-nx-ink-3 rtl:rotate-180"
              aria-hidden="true"
            />
            {crumb.isCurrent || !crumb.href ? (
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
            )}
          </React.Fragment>
        ))}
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
    />
  );

  const renderSidebar = (drawerMode: boolean) => (
    <AdaptiveSidebar
      nodes={navNodes}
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
      drawerWorkspaceHeader={
        drawerMode && workspaceGroups.length > 0 ? (
          <AdaptiveWorkspaceSwitcher
            workspaces={workspaceGroups}
            activeWorkspace={activeWorkspace}
            onSwitchWorkspace={(key) => transitionBridge.switchWorkspace(key)}
            onSelectLockedWorkspace={setLockedWorkspace}
            onTogglePin={workspace ? workspace.togglePin : undefined}
            canGoBackToAdmin={canGoBackToAdmin}
            onGoBackToAdmin={transitionBridge.goBackWorkspace}
            compact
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
  const controller = useAdaptiveShellController({ workspace, transitionBridge });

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
    <WorkspaceTransitionContext.Provider
      value={{
        switchWorkspace: transitionBridge.switchWorkspace,
        goBackWorkspace: transitionBridge.goBackWorkspace,
      }}
    >
      <TooltipProvider delayDuration={200}>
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
            <LazyWorkspaceLoaderOverlay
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

            {/* Content Canvas with single 16px leading corner */}
            <div className={styles.canvas}>
              {controller.breadcrumbNav}

              <main
                id="nexus-content"
                tabIndex={-1}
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

export interface AdaptiveShellChromeMeta {
  navMode: AdaptiveDesktopMode;
  viewportBand: AdaptiveViewportBand;
  drawerOpen: boolean;
  isNavigating: boolean;
}

export interface AdaptiveShellChromeProps {
  workspace: OptionalWorkspaceContext;
  transitionBridge: AdaptiveTransitionBridgeValue;
  breadcrumbSlot: HTMLDivElement | null;
  canvasRef: React.RefObject<HTMLDivElement | null>;
  onShellMetaChange: (meta: AdaptiveShellChromeMeta) => void;
}

export function AdaptiveShellChrome({
  workspace,
  transitionBridge,
  breadcrumbSlot,
  canvasRef,
  onShellMetaChange,
}: AdaptiveShellChromeProps) {
  const chromeBackgroundRef = useRef<HTMLDivElement>(null);
  const controller = useAdaptiveShellController({ workspace, transitionBridge });

  useEffect(() => {
    onShellMetaChange({
      navMode: controller.shellState.effectiveInlineMode,
      viewportBand: controller.shellState.viewportBand,
      drawerOpen: controller.shellState.drawerOpen,
      isNavigating: controller.isNavigating,
    });
  }, [
    onShellMetaChange,
    controller.shellState.effectiveInlineMode,
    controller.shellState.viewportBand,
    controller.shellState.drawerOpen,
    controller.isNavigating,
  ]);

  useEffect(() => {
    const chromeEl = chromeBackgroundRef.current;
    const canvasEl = canvasRef.current;
    if (controller.shellState.drawerOpen) {
      chromeEl?.setAttribute("inert", "");
      canvasEl?.setAttribute("inert", "");
    } else {
      chromeEl?.removeAttribute("inert");
      canvasEl?.removeAttribute("inert");
    }
    return () => {
      chromeEl?.removeAttribute("inert");
      canvasEl?.removeAttribute("inert");
    };
  }, [controller.shellState.drawerOpen, canvasRef]);

  const renderChrome = (copilotTrigger: React.ReactNode, copilotPanel: React.ReactNode) => (
    <TooltipProvider delayDuration={200}>
      {controller.startPageObserverNode}
      {transitionBridge.loaderState.show && (
        <LazyWorkspaceLoaderOverlay
          show={transitionBridge.loaderState.show}
          workspaceName={transitionBridge.loaderState.workspaceName}
          workspaceAbbr={transitionBridge.loaderState.workspaceAbbr}
          accentColor={transitionBridge.loaderState.accentColor}
        />
      )}

      <div
        ref={chromeBackgroundRef}
        aria-hidden={controller.shellState.drawerOpen ? "true" : undefined}
        className="contents"
      >
        {controller.renderTopbar(copilotTrigger)}
        {controller.renderSidebar(false)}
        {copilotPanel}
      </div>

      {breadcrumbSlot && controller.breadcrumbNav
        ? createPortal(controller.breadcrumbNav, breadcrumbSlot)
        : null}

      {controller.overlaysAndModals}
    </TooltipProvider>
  );

  if (AiCopilotDemoHost) {
    return (
      <AiCopilotDemoHost>
        {({ triggerNode, panelNode }) => renderChrome(triggerNode, panelNode)}
      </AiCopilotDemoHost>
    );
  }

  return renderChrome(null, null);
}

export interface AdaptiveShellChromeHostProps {
  breadcrumbSlot: HTMLDivElement | null;
  canvasRef: React.RefObject<HTMLDivElement | null>;
  onShellMetaChange: (meta: AdaptiveShellChromeMeta) => void;
  onTransitionBridgeChange: (bridge: {
    switchWorkspace: AdaptiveTransitionBridgeValue["switchWorkspace"];
    goBackWorkspace: AdaptiveTransitionBridgeValue["goBackWorkspace"];
  }) => void;
}

function AdaptiveShellChromeBridgeSync({
  transitionBridge,
  onTransitionBridgeChange,
  children,
}: {
  transitionBridge: AdaptiveTransitionBridgeValue;
  onTransitionBridgeChange: AdaptiveShellChromeHostProps["onTransitionBridgeChange"];
  children: React.ReactNode;
}) {
  useEffect(() => {
    onTransitionBridgeChange({
      switchWorkspace: transitionBridge.switchWorkspace,
      goBackWorkspace: transitionBridge.goBackWorkspace,
    });
  }, [
    onTransitionBridgeChange,
    transitionBridge.switchWorkspace,
    transitionBridge.goBackWorkspace,
  ]);
  return <>{children}</>;
}

export function AdaptiveShellChromeHost({
  breadcrumbSlot,
  canvasRef,
  onShellMetaChange,
  onTransitionBridgeChange,
}: AdaptiveShellChromeHostProps) {
  const workspace = useOptionalWorkspace();

  if (workspace) {
    return (
      <LiveWorkspaceTransitionHost>
        {(bridge) => (
          <AdaptiveShellChromeBridgeSync
            transitionBridge={bridge}
            onTransitionBridgeChange={onTransitionBridgeChange}
          >
            <AdaptiveShellChrome
              workspace={workspace}
              transitionBridge={bridge}
              breadcrumbSlot={breadcrumbSlot}
              canvasRef={canvasRef}
              onShellMetaChange={onShellMetaChange}
            />
          </AdaptiveShellChromeBridgeSync>
        )}
      </LiveWorkspaceTransitionHost>
    );
  }

  return (
    <AdaptiveShellChromeBridgeSync
      transitionBridge={NOOP_TRANSITION_BRIDGE}
      onTransitionBridgeChange={onTransitionBridgeChange}
    >
      <AdaptiveShellChrome
        workspace={null}
        transitionBridge={NOOP_TRANSITION_BRIDGE}
        breadcrumbSlot={breadcrumbSlot}
        canvasRef={canvasRef}
        onShellMetaChange={onShellMetaChange}
      />
    </AdaptiveShellChromeBridgeSync>
  );
}

export function AdaptiveShellLayout({ children }: AdaptiveShellLayoutProps) {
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
