"use client";

/**
 * AdaptiveShellLayout — Production V02/V03/V04 Adaptive Shell (`SCRIPE-823`).
 *
 * Mounts inside `<AuthenticatedShellFrame><ShellSwitchHost>` with zero provider duplication:
 *  - Single Adaptive Sidebar (`expanded` 260px / `rail` 64px with flyouts / `focus` 0px /
 *    opaque tablet & mobile overlay drawer) — ZERO duplicate permanent sidebars.
 *  - Preserves `WorkspaceTransitionContext` (`HostWorkspaceTransitionProvider` contract),
 *    `WorkspaceLoaderOverlay`, `WorkspaceUpgradeDialog`, `#nexus-content` skip-link target,
 *    and optional `AiCopilotDemoHost`.
 *  - Applies `inert` + `aria-hidden` to background header/canvas while overlay drawer is open
 *    and cleans up automatically on close or viewport resize across breakpoints (`R-5`).
 *  - Legacy Nexus (`src/core/ui/layout/nexus/*`) stays 100% untouched.
 */

import React, { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import dynamic from "@core/routing/dynamic";
import Link from "@core/routing/link";
import { usePathname, useRouter } from "@core/routing/navigation";
import { ChevronRight, Home } from "lucide-react";
import { TooltipProvider } from "@core/ui/tooltip";
import { WorkspaceTransitionContext } from "@core/ui/layout/shared/workspace-transition-context";
import { useI18n } from "@core/providers/i18n-provider";
import { useNavigationStore } from "@core/navigation/store/useNavigationStore";
import { BRAND } from "@core/config/branding";
import { SYSTEM_PERMISSIONS } from "@core/common/types/permissions";
import { startRoutingProgress } from "@core/ui/routing-progress-bar";
import { cn } from "@core/common/utils";
import type { WorkspaceGroup } from "@core/navigation";
import {
  buildAdaptiveNavTree,
  isInTabRouteNavigation,
  isSameAdaptiveDestination,
  resolveAdaptiveActiveRoute,
  resolveAdaptiveBreadcrumbs,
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
import { isCommandSearchShortcut } from "@core/common/keyboard-shortcuts";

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

interface AdaptiveShellBodyProps {
  children: React.ReactNode;
  workspace: OptionalWorkspaceContext;
  transitionBridge: AdaptiveTransitionBridgeValue;
}

function AdaptiveShellBody({ children, workspace, transitionBridge }: AdaptiveShellBodyProps) {
  const { direction, language, t } = useI18n();
  const pathname = usePathname() ?? "/";
  const router = useRouter();
  const permissions = useOptionalPermissions();
  const queryClient = useOptionalQueryClient();
  const breadcrumbOverride = useNavigationStore((s) => s.breadcrumbOverride);

  const [searchOpen, setSearchOpen] = useState(false);
  const [contextSwitcherOpen, setContextSwitcherOpen] = useState(false);
  const [lockedWorkspace, setLockedWorkspace] = useState<WorkspaceGroup | null>(null);
  const [navigatingFromPath, setNavigatingFromPath] = useState<string | null>(null);

  const mobileToggleRef = useRef<HTMLButtonElement>(null);
  const sidebarToggleRef = useRef<HTMLButtonElement>(null);
  const focusExitRef = useRef<HTMLButtonElement>(null);
  const shellBackgroundRef = useRef<HTMLDivElement>(null);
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

  const workspaceGroups = workspace?.workspaceGroups ?? [];
  const activeWorkspace = workspace?.activeWorkspace ?? null;
  const rootMenuItems = workspace?.rootMenuItems ?? [];

  const canAccessRoute = permissions ? permissions.canAccessPage : undefined;
  const navNodes = buildAdaptiveNavTree(rootMenuItems, {
    language,
    canAccessRoute,
  });

  const activeRoute = resolveAdaptiveActiveRoute(navNodes, pathname);

  const shellState = useAdaptiveShellState({ activeRoute, pathname });

  // Apply native `inert` to background shell when overlay drawer is open (R-5)
  useEffect(() => {
    const el = shellBackgroundRef.current;
    if (!el) return;
    if (shellState.drawerOpen) {
      el.setAttribute("inert", "");
    } else {
      el.removeAttribute("inert");
    }
    return () => {
      el.removeAttribute("inert");
    };
  }, [shellState.drawerOpen]);

  const workspaceTitle = activeWorkspace ? activeWorkspace.getLocalizedName(language) : BRAND.name;
  const workspaceSubtitle = activeWorkspace
    ? activeWorkspace.isModuleWorkspace
      ? t("chrome.section.module")
      : t("chrome.section.platform")
    : t("chrome.section.workspace");
  const workspaceIcon = activeWorkspace?.workspaceIcon || "Layers";
  const workspaceHref =
    activeWorkspace?.effectiveHomeRoute ??
    activeWorkspace?.homeRoute ??
    activeWorkspace?.platformHomeRoute ??
    "/hub";

  const breadcrumbs = resolveAdaptiveBreadcrumbs({
    workspaceLabel: activeWorkspace ? workspaceTitle : null,
    workspaceHref,
    activeRoute,
    pathname,
    breadcrumbOverride,
    fallbackDetailsLabel: t("common.details"),
  });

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

  const renderShell = (copilotTrigger: React.ReactNode, copilotPanel: React.ReactNode) => (
    <WorkspaceTransitionContext.Provider
      value={{
        switchWorkspace: transitionBridge.switchWorkspace,
        goBackWorkspace: transitionBridge.goBackWorkspace,
      }}
    >
      <TooltipProvider delayDuration={200}>
        <div
          data-testid="adaptive-shell-layout"
          data-shell-host="adaptive"
          data-nav-mode={shellState.effectiveInlineMode}
          data-viewport-band={shellState.viewportBand}
          className={cn(styles.shellRoot, direction === "rtl" ? "rtl" : "ltr")}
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
            aria-hidden={shellState.drawerOpen ? "true" : undefined}
            className="contents"
          >
            <AdaptiveTopbar
              workspaces={workspaceGroups}
              activeWorkspace={activeWorkspace}
              onSwitchWorkspace={(key) => transitionBridge.switchWorkspace(key)}
              onSelectLockedWorkspace={setLockedWorkspace}
              isFocusMode={shellState.effectiveInlineMode === "focus"}
              onExitFocusMode={shellState.exitFocusMode}
              isDrawerOpen={shellState.drawerOpen}
              onOpenDrawer={handleOpenDrawer}
              mobileToggleRef={mobileToggleRef}
              onOpenSearch={() => setSearchOpen(true)}
              permissions={permissions}
              hasQueryClient={Boolean(queryClient)}
              extraActions={copilotTrigger}
              contextSwitcherOpen={contextSwitcherOpen}
              onContextSwitcherOpenChange={setContextSwitcherOpen}
              focusExitRef={focusExitRef}
            />

            {/* Single Adaptive Sidebar (desktop expanded/rail or tablet rail) */}
            <AdaptiveSidebar
              nodes={navNodes}
              workspaceTitle={workspaceTitle}
              workspaceSubtitle={workspaceSubtitle}
              workspaceIcon={workspaceIcon}
              workspaceColorHue={activeWorkspace?.colorHue}
              workspaceColorChroma={activeWorkspace?.colorChroma}
              activeRoute={activeRoute}
              mode={shellState.effectiveInlineMode}
              isFocusMode={shellState.effectiveInlineMode === "focus"}
              isGroupExpanded={shellState.isGroupExpanded}
              onToggleGroup={shellState.toggleGroupExpanded}
              activeDrillDownId={shellState.activeDrillDownId}
              onEnterDrillDown={shellState.enterDrillDown}
              onExitDrillDown={shellState.exitDrillDown}
              onToggleNavigation={shellState.toggleNavigation}
              onToggleFocusMode={shellState.toggleFocusMode}
              toggleButtonRef={sidebarToggleRef}
            />

            {/* Content Canvas with single 16px leading corner */}
            <div className={styles.canvas}>
              {breadcrumbs.length > 0 && (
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
              )}

              <main
                id="nexus-content"
                tabIndex={-1}
                className="min-h-0 flex-1 outline-none"
                style={{
                  opacity: isNavigating ? 0.35 : 1,
                }}
              >
                {children}
              </main>
            </div>

            {copilotPanel}
          </div>

          {/* Opaque Tablet / Mobile Overlay Navigation Drawer */}
          <AdaptiveMobileDrawer
            open={shellState.drawerOpen}
            onClose={handleCloseDrawer}
            returnFocusRef={drawerReturnFocusRef}
            fallbackFocusRef={focusExitRef}
          >
            <AdaptiveSidebar
              nodes={navNodes}
              workspaceTitle={workspaceTitle}
              workspaceSubtitle={workspaceSubtitle}
              workspaceIcon={workspaceIcon}
              workspaceColorHue={activeWorkspace?.colorHue}
              workspaceColorChroma={activeWorkspace?.colorChroma}
              activeRoute={activeRoute}
              mode="drawer"
              isFocusMode={shellState.effectiveInlineMode === "focus"}
              isGroupExpanded={shellState.isGroupExpanded}
              onToggleGroup={shellState.toggleGroupExpanded}
              activeDrillDownId={shellState.activeDrillDownId}
              onEnterDrillDown={shellState.enterDrillDown}
              onExitDrillDown={shellState.exitDrillDown}
              onToggleNavigation={handleCloseDrawer}
              onToggleFocusMode={shellState.toggleFocusMode}
              onNavigate={handleCloseDrawer}
              drawerWorkspaceHeader={
                workspaceGroups.length > 0 ? (
                  <AdaptiveWorkspaceSwitcher
                    workspaces={workspaceGroups}
                    activeWorkspace={activeWorkspace}
                    onSwitchWorkspace={(key) => transitionBridge.switchWorkspace(key)}
                    onSelectLockedWorkspace={setLockedWorkspace}
                    compact
                    onNavigate={handleCloseDrawer}
                  />
                ) : undefined
              }
            />
          </AdaptiveMobileDrawer>

          {/* Global Command Search Palette (Cmd/Ctrl+K — lazy loaded on demand) */}
          {searchOpen && (
            <LazyAdaptiveSearchPalette
              open={searchOpen}
              onOpenChange={setSearchOpen}
              workspace={workspace}
            />
          )}

          {/* Locked Workspace Upgrade Modal */}
          {lockedWorkspace && (
            <LazyWorkspaceUpgradeDialog
              workspaceName={lockedWorkspace.getLocalizedName(language)}
              isNeedsTenant={lockedWorkspace.lockReason === "TenantContextRequired"}
              onClose={() => setLockedWorkspace(null)}
              onUpgrade={handleUpgradeLockedWorkspace}
            />
          )}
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

/**
 * Chrome-only portion of {@link AdaptiveShellLayout} loaded lazily by
 * {@link AdaptiveShellPlaceholder} around an already-mounted `<main id="nexus-content">`
 * so route `children` never unmount or lose state while the shell chunk loads.
 */
export function AdaptiveShellChrome({
  workspace,
  transitionBridge,
  breadcrumbSlot,
  canvasRef,
  onShellMetaChange,
}: AdaptiveShellChromeProps) {
  const { language, t } = useI18n();
  const pathname = usePathname() ?? "/";
  const router = useRouter();
  const permissions = useOptionalPermissions();
  const queryClient = useOptionalQueryClient();
  const breadcrumbOverride = useNavigationStore((s) => s.breadcrumbOverride);

  const [searchOpen, setSearchOpen] = useState(false);
  const [contextSwitcherOpen, setContextSwitcherOpen] = useState(false);
  const [lockedWorkspace, setLockedWorkspace] = useState<WorkspaceGroup | null>(null);
  const [navigatingFromPath, setNavigatingFromPath] = useState<string | null>(null);

  const mobileToggleRef = useRef<HTMLButtonElement>(null);
  const sidebarToggleRef = useRef<HTMLButtonElement>(null);
  const focusExitRef = useRef<HTMLButtonElement>(null);
  const chromeBackgroundRef = useRef<HTMLDivElement>(null);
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

  const workspaceGroups = workspace?.workspaceGroups ?? [];
  const activeWorkspace = workspace?.activeWorkspace ?? null;
  const rootMenuItems = workspace?.rootMenuItems ?? [];

  const canAccessRoute = permissions ? permissions.canAccessPage : undefined;
  const navNodes = buildAdaptiveNavTree(rootMenuItems, {
    language,
    canAccessRoute,
  });

  const activeRoute = resolveAdaptiveActiveRoute(navNodes, pathname);
  const shellState = useAdaptiveShellState({ activeRoute, pathname });

  useEffect(() => {
    onShellMetaChange({
      navMode: shellState.effectiveInlineMode,
      viewportBand: shellState.viewportBand,
      drawerOpen: shellState.drawerOpen,
      isNavigating,
    });
  }, [
    onShellMetaChange,
    shellState.effectiveInlineMode,
    shellState.viewportBand,
    shellState.drawerOpen,
    isNavigating,
  ]);

  // Apply native `inert` to chrome & canvas when overlay drawer is open (R-5)
  useEffect(() => {
    const chromeEl = chromeBackgroundRef.current;
    const canvasEl = canvasRef.current;
    if (shellState.drawerOpen) {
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
  }, [shellState.drawerOpen, canvasRef]);

  const workspaceTitle = activeWorkspace ? activeWorkspace.getLocalizedName(language) : BRAND.name;
  const workspaceSubtitle = activeWorkspace
    ? activeWorkspace.isModuleWorkspace
      ? t("chrome.section.module")
      : t("chrome.section.platform")
    : t("chrome.section.workspace");
  const workspaceIcon = activeWorkspace?.workspaceIcon || "Layers";
  const workspaceHref =
    activeWorkspace?.effectiveHomeRoute ??
    activeWorkspace?.homeRoute ??
    activeWorkspace?.platformHomeRoute ??
    "/hub";

  const breadcrumbs = resolveAdaptiveBreadcrumbs({
    workspaceLabel: activeWorkspace ? workspaceTitle : null,
    workspaceHref,
    activeRoute,
    pathname,
    breadcrumbOverride,
    fallbackDetailsLabel: t("common.details"),
  });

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

  const breadcrumbNav =
    breadcrumbs.length > 0 ? (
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

  const renderChrome = (copilotTrigger: React.ReactNode, copilotPanel: React.ReactNode) => (
    <TooltipProvider delayDuration={200}>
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
        aria-hidden={shellState.drawerOpen ? "true" : undefined}
        className="contents"
      >
        <AdaptiveTopbar
          workspaces={workspaceGroups}
          activeWorkspace={activeWorkspace}
          onSwitchWorkspace={(key) => transitionBridge.switchWorkspace(key)}
          onSelectLockedWorkspace={setLockedWorkspace}
          isFocusMode={shellState.effectiveInlineMode === "focus"}
          onExitFocusMode={shellState.exitFocusMode}
          isDrawerOpen={shellState.drawerOpen}
          onOpenDrawer={handleOpenDrawer}
          mobileToggleRef={mobileToggleRef}
          onOpenSearch={() => setSearchOpen(true)}
          permissions={permissions}
          hasQueryClient={Boolean(queryClient)}
          extraActions={copilotTrigger}
          contextSwitcherOpen={contextSwitcherOpen}
          onContextSwitcherOpenChange={setContextSwitcherOpen}
          focusExitRef={focusExitRef}
        />

        <AdaptiveSidebar
          nodes={navNodes}
          workspaceTitle={workspaceTitle}
          workspaceSubtitle={workspaceSubtitle}
          workspaceIcon={workspaceIcon}
          workspaceColorHue={activeWorkspace?.colorHue}
          workspaceColorChroma={activeWorkspace?.colorChroma}
          activeRoute={activeRoute}
          mode={shellState.effectiveInlineMode}
          isFocusMode={shellState.effectiveInlineMode === "focus"}
          isGroupExpanded={shellState.isGroupExpanded}
          onToggleGroup={shellState.toggleGroupExpanded}
          activeDrillDownId={shellState.activeDrillDownId}
          onEnterDrillDown={shellState.enterDrillDown}
          onExitDrillDown={shellState.exitDrillDown}
          onToggleNavigation={shellState.toggleNavigation}
          onToggleFocusMode={shellState.toggleFocusMode}
          toggleButtonRef={sidebarToggleRef}
        />

        {copilotPanel}
      </div>

      {breadcrumbSlot && breadcrumbNav ? createPortal(breadcrumbNav, breadcrumbSlot) : null}

      <AdaptiveMobileDrawer
        open={shellState.drawerOpen}
        onClose={handleCloseDrawer}
        returnFocusRef={drawerReturnFocusRef}
        fallbackFocusRef={focusExitRef}
      >
        <AdaptiveSidebar
          nodes={navNodes}
          workspaceTitle={workspaceTitle}
          workspaceSubtitle={workspaceSubtitle}
          workspaceIcon={workspaceIcon}
          workspaceColorHue={activeWorkspace?.colorHue}
          workspaceColorChroma={activeWorkspace?.colorChroma}
          activeRoute={activeRoute}
          mode="drawer"
          isFocusMode={shellState.effectiveInlineMode === "focus"}
          isGroupExpanded={shellState.isGroupExpanded}
          onToggleGroup={shellState.toggleGroupExpanded}
          activeDrillDownId={shellState.activeDrillDownId}
          onEnterDrillDown={shellState.enterDrillDown}
          onExitDrillDown={shellState.exitDrillDown}
          onToggleNavigation={handleCloseDrawer}
          onToggleFocusMode={shellState.toggleFocusMode}
          onNavigate={handleCloseDrawer}
          drawerWorkspaceHeader={
            workspaceGroups.length > 0 ? (
              <AdaptiveWorkspaceSwitcher
                workspaces={workspaceGroups}
                activeWorkspace={activeWorkspace}
                onSwitchWorkspace={(key) => transitionBridge.switchWorkspace(key)}
                onSelectLockedWorkspace={setLockedWorkspace}
                compact
                onNavigate={handleCloseDrawer}
              />
            ) : undefined
          }
        />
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

/**
 * Self-contained lazy host for {@link AdaptiveShellChrome} consumed by
 * {@link AdaptiveShellPlaceholder} so the placeholder chunk carries zero heavy provider imports.
 */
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
