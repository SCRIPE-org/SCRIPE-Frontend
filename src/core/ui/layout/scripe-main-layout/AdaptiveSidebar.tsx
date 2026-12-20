"use client";

/**
 * AdaptiveSidebar — Single Adaptive Sidebar (`SCRIPE-823`).
 *
 * Implements V02 S00 -> V03 S01 -> V04 S02 single-sidebar grammar (`ZERO` 2nd permanent sidebar!):
 *  - Modes: `expanded` (260px), `rail` (64px with `AdaptiveRailFlyout`), `focus` (hidden),
 *    and `drawer` (rendered inside opaque `AdaptiveMobileDrawer` on tablet/mobile).
 *  - Supports all 5 node kinds:
 *      1. `page`            — direct navigable `<Link aria-current="page">`
 *      2. `group`           — group-only disclosure `<button aria-expanded>`
 *      3. `linked-parent`   — sibling `<Link>` + separate disclosure `<button aria-expanded>`
 *                             (NEVER a button nested inside an anchor!)
 *      4. `section-heading` — non-interactive section heading
 *      5. `drill-down`      — contextual single-sidebar drill-down with `< Back to workspace`
 *  - Pinned footer tools menu uses Radix `DropdownMenu` (`z-dropdown: 1050` > drawer `1000`),
 *    offering Focus Mode toggle, Workspace Hub link, Preferences, and Back to Admin action.
 */

import React, { useEffect, useRef } from "react";
import Link from "@core/routing/link";
import { usePathname } from "@core/routing/navigation";
import {
  ArrowLeft,
  Check,
  ChevronDown,
  ChevronRight,
  Compass,
  Eye,
  EyeOff,
  Home,
  Layers,
  Lock,
  MoreHorizontal,
  PanelLeftClose,
  PanelLeftOpen,
  RotateCcw,
  SlidersHorizontal,
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@core/ui/dropdown-menu";
import { LoadingRegion } from "@core/ui/loading-region";
import { Skeleton } from "@core/ui/skeleton";
import { DynamicIcon } from "@core/ui/layout/shared/dynamic-icon";
import { useI18n } from "@core/providers/i18n-provider";
import { startRoutingProgress } from "@core/ui/routing-progress-bar";
import { cn } from "@core/common/utils";
import {
  findAdaptiveNodeById,
  isInTabRouteNavigation,
  normalizeAdaptivePath,
  type AdaptiveActiveRouteState,
  type AdaptiveNavNode,
} from "./adaptive-nav-model";
import { AdaptiveRailFlyout } from "./AdaptiveRailFlyout";
import { resolveWorkspaceIdentityTokens } from "@core/ui/tokens/workspace-identity";
import type { RailStartPageActionState } from "@core/navigation/presentation/hooks/useRailStartPageToggle";
import type { AdaptiveDesktopMode } from "./use-adaptive-shell-state";
import styles from "./scripe-main-layout.module.css";

export interface AdaptiveSidebarProps {
  /** Adapted governed navigation tree for the active workspace. */
  nodes: readonly AdaptiveNavNode[];
  /** Active workspace title shown in the sidebar header. */
  workspaceTitle: string;
  /** Optional subtitle shown below the workspace title. */
  workspaceSubtitle: string;
  /** Lucide icon name for the active workspace badge. */
  workspaceIcon: string;
  /** Optional contextual OKLCH hue (0-360) for the active workspace badge. */
  workspaceColorHue?: number | null;
  /** Optional contextual OKLCH chroma (clamped to [0.04, 0.18]) for the active workspace badge. */
  workspaceColorChroma?: number | null;
  /** Active route & ancestry resolution (supports F5 deep links). */
  activeRoute: AdaptiveActiveRouteState;
  /** Current visual presentation mode. */
  mode: AdaptiveDesktopMode | "drawer";
  /** Whether Focus Mode is active. */
  isFocusMode: boolean;
  /** Checks whether a group node is currently expanded. */
  isGroupExpanded: (groupId: string) => boolean;
  /** Toggles expansion of a group or linked-parent node. */
  onToggleGroup: (groupId: string) => void;
  /** Active contextual drill-down node ID (`null` when at workspace root). */
  activeDrillDownId: string | null;
  /** Enters contextual drill-down inside this same single sidebar. */
  onEnterDrillDown: (nodeId: string) => void;
  /** Returns to workspace root navigation from contextual drill-down. */
  onExitDrillDown: () => void;
  /** Collapses/expands sidebar or closes overlay drawer. */
  onToggleNavigation: () => void;
  /** Toggles Focus Mode. */
  onToggleFocusMode: () => void;
  /** Called after navigating to a route (used by drawer to auto-close). */
  onNavigate?: () => void;
  /** Whether the inline desktop collapse toggle should be available (`settings.collapsibleSidebar`). */
  canCollapseSidebar?: boolean;
  /** Personal custom start-page href for the active workspace (shows subtle Home badge). */
  customStartPageHref?: string | null;
  /** Accessible title for the custom start-page indicator badge. */
  startPageIndicatorLabel?: string;
  /** Contextual in-sidebar action state from `useRailStartPageToggle`. */
  startPageAction?: RailStartPageActionState;
  /** True when inside a non-primary module workspace with an accessible Admin workspace. */
  canGoBackToAdmin?: boolean;
  /** Navigates back to the user's primary Admin workspace. */
  onGoBackToAdmin?: () => void;
  /** Optional toggle button ref for focus restoration. */
  toggleButtonRef?: React.Ref<HTMLButtonElement>;
  /** Optional workspace switcher slot rendered inside mobile/tablet drawers. */
  drawerWorkspaceHeader?: React.ReactNode;
  /** True while workspace menu navigation items are loading. */
  isLoading?: boolean;
}

const SIDEBAR_ROW_WIDTHS = ["w-4/5", "w-3/5", "w-11/12", "w-2/3", "w-3/4", "w-3/5"] as const;

function flattenRailNodes(list: readonly AdaptiveNavNode[]): AdaptiveNavNode[] {
  const flat: AdaptiveNavNode[] = [];
  for (const item of list) {
    if (item.kind === "section-heading") {
      if (item.children.length > 0) {
        flat.push(...flattenRailNodes(item.children));
      }
    } else {
      flat.push(item);
    }
  }
  return flat;
}

export function AdaptiveSidebar({
  nodes,
  workspaceTitle,
  workspaceSubtitle,
  workspaceIcon,
  workspaceColorHue,
  workspaceColorChroma,
  activeRoute,
  mode,
  isFocusMode,
  isGroupExpanded,
  onToggleGroup,
  activeDrillDownId,
  onEnterDrillDown,
  onExitDrillDown,
  onToggleNavigation,
  onToggleFocusMode,
  onNavigate,
  canCollapseSidebar = true,
  customStartPageHref,
  startPageIndicatorLabel,
  startPageAction,
  canGoBackToAdmin = false,
  onGoBackToAdmin,
  toggleButtonRef,
  drawerWorkspaceHeader,
  isLoading = false,
}: AdaptiveSidebarProps) {
  const { t } = useI18n();
  const pathname = usePathname() ?? "/";
  const navTreeRef = useRef<HTMLElement>(null);
  const drillBackBtnRef = useRef<HTMLButtonElement>(null);
  const pendingDrillFocusRef = useRef<{ type: "enter" } | { type: "exit"; nodeId: string } | null>(
    null,
  );

  const isDrawer = mode === "drawer";
  const isRail = mode === "rail";
  const showSkeleton = isLoading && nodes.length === 0;
  const showCollapseToggle = isDrawer || canCollapseSidebar;
  const drillDownNode = activeDrillDownId ? findAdaptiveNodeById(nodes, activeDrillDownId) : null;
  const railNodes = isRail ? flattenRailNodes(nodes) : [];
  const normalizedStartHref = customStartPageHref
    ? normalizeAdaptivePath(customStartPageHref)
    : null;
  const isCustomStartHref = (href: string | null | undefined): boolean =>
    Boolean(normalizedStartHref && href && normalizeAdaptivePath(href) === normalizedStartHref);

  const handleLinkClick = (event: React.MouseEvent<HTMLAnchorElement>, href: string) => {
    if (isInTabRouteNavigation(event, href, pathname)) {
      startRoutingProgress();
      onNavigate?.();
    }
  };

  // Restore focus when contextual drill-down swaps the active nav controls
  useEffect(() => {
    const pending = pendingDrillFocusRef.current;
    if (!pending) return;

    if (pending.type === "enter" && drillDownNode) {
      pendingDrillFocusRef.current = null;
      drillBackBtnRef.current?.focus();
    } else if (pending.type === "exit" && !drillDownNode) {
      pendingDrillFocusRef.current = null;
      const escapedId =
        typeof CSS !== "undefined" && typeof CSS.escape === "function"
          ? CSS.escape(pending.nodeId)
          : pending.nodeId.replace(/"/g, '\\"');
      const trigger = navTreeRef.current?.querySelector<HTMLButtonElement>(
        `[data-drill-node-id="${escapedId}"]`,
      );
      trigger?.focus();
    }
  }, [drillDownNode]);

  const toggleLabel = isDrawer
    ? t("chrome.adaptiveShell.closeNavigation")
    : isRail
      ? t("chrome.adaptiveShell.expandSidebar")
      : t("chrome.adaptiveShell.collapseSidebar");

  const renderExpandedNode = (node: AdaptiveNavNode): React.ReactNode => {
    const isExactActive = activeRoute.activeNodeId === node.id;
    const isAncestor = activeRoute.ancestorIds.includes(node.id);
    const expanded = isGroupExpanded(node.id);
    const childrenRegionId = `adaptive-nav-group-${node.id}`;

    // 1. Section heading
    if (node.kind === "section-heading") {
      return (
        <div key={node.id} data-nav-kind="section-heading">
          <div role="presentation" className={styles.sectionHeading}>
            {node.label}
          </div>
          {node.children.length > 0 && (
            <div>{node.children.map((child) => renderExpandedNode(child))}</div>
          )}
        </div>
      );
    }

    // 2. Direct page leaf
    if (node.kind === "page" && node.href) {
      const pageHref = node.href;
      const isCustomStart = isCustomStartHref(pageHref);
      return (
        <Link
          key={node.id}
          href={pageHref}
          data-nav-kind="page"
          aria-current={isExactActive ? "page" : undefined}
          onClick={(event) => handleLinkClick(event, pageHref)}
          className={cn(styles.navItem, isExactActive && styles.navItemActive)}
        >
          <DynamicIcon name={node.icon} className="h-4 w-4 shrink-0" />
          <span className={styles.navItemLabel}>{node.label}</span>
          {isCustomStart && (
            <span title={startPageIndicatorLabel} aria-hidden="true" className="ms-auto">
              <Home className="h-3.5 w-3.5 shrink-0 opacity-75" />
            </span>
          )}
        </Link>
      );
    }

    // 3. Contextual drill-down node (when at workspace root level)
    if (node.kind === "drill-down" && !drillDownNode) {
      if (node.href) {
        const drillHref = node.href;
        const isCustomStart = isCustomStartHref(drillHref);
        return (
          <div key={node.id} data-nav-kind="drill-down" className={styles.linkedParentRow}>
            <Link
              href={drillHref}
              aria-current={isExactActive ? "page" : undefined}
              onClick={(event) => handleLinkClick(event, drillHref)}
              className={cn(
                styles.navItem,
                isExactActive && styles.navItemActive,
                !isExactActive && isAncestor && styles.navAncestorCollapsed,
              )}
            >
              <DynamicIcon name={node.icon} className="h-4 w-4 shrink-0" />
              <span className={styles.navItemLabel}>{node.label}</span>
              {isCustomStart && (
                <span title={startPageIndicatorLabel} aria-hidden="true" className="ms-auto">
                  <Home className="h-3.5 w-3.5 shrink-0 opacity-75" />
                </span>
              )}
            </Link>
            <button
              type="button"
              aria-label={t("chrome.adaptiveShell.openSection", { section: node.label })}
              data-drill-node-id={node.id}
              data-testid={`adaptive-drill-trigger-${node.slug}`}
              onClick={() => {
                pendingDrillFocusRef.current = { type: "enter" };
                onEnterDrillDown(node.id);
              }}
              className={styles.disclosureBtn}
            >
              <ChevronRight className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
            </button>
          </div>
        );
      }

      return (
        <button
          key={node.id}
          type="button"
          data-nav-kind="drill-down"
          data-drill-node-id={node.id}
          data-testid={`adaptive-drill-trigger-${node.slug}`}
          onClick={() => {
            pendingDrillFocusRef.current = { type: "enter" };
            onEnterDrillDown(node.id);
          }}
          className={cn(styles.navParentBtn, isAncestor && styles.navAncestorCollapsed)}
        >
          <DynamicIcon name={node.icon} className="h-4 w-4 shrink-0" />
          <span className={styles.navItemLabel}>{node.label}</span>
          <ChevronRight
            className={cn("ms-auto h-4 w-4 shrink-0 rtl:rotate-180", styles.navMutedIcon)}
            aria-hidden="true"
          />
        </button>
      );
    }

    // 4. Independently linked parent + separate sibling disclosure button (NEVER button in <a>)
    if (node.kind === "linked-parent" && node.href) {
      const parentHref = node.href;
      const isCustomStart = isCustomStartHref(parentHref);
      return (
        <div key={node.id} data-nav-kind="linked-parent">
          <div className={styles.linkedParentRow}>
            <Link
              href={parentHref}
              aria-current={isExactActive ? "page" : undefined}
              onClick={(event) => handleLinkClick(event, parentHref)}
              className={cn(
                styles.navItem,
                isExactActive && styles.navItemActive,
                !isExactActive && !expanded && isAncestor && styles.navAncestorCollapsed,
              )}
            >
              <DynamicIcon name={node.icon} className="h-4 w-4 shrink-0" />
              <span className={styles.navItemLabel}>{node.label}</span>
              {isCustomStart && (
                <span title={startPageIndicatorLabel} aria-hidden="true" className="ms-auto">
                  <Home className="h-3.5 w-3.5 shrink-0 opacity-75" />
                </span>
              )}
            </Link>
            <button
              type="button"
              aria-expanded={expanded}
              aria-controls={childrenRegionId}
              aria-label={t("chrome.adaptiveShell.toggleSubmenu", { name: node.label })}
              data-testid={`adaptive-disclosure-${node.slug}`}
              onClick={() => onToggleGroup(node.id)}
              className={styles.disclosureBtn}
            >
              {expanded ? (
                <ChevronDown className="h-4 w-4" aria-hidden="true" />
              ) : (
                <ChevronRight className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
              )}
            </button>
          </div>
          {expanded && (
            <div id={childrenRegionId} className={styles.navChildren}>
              {node.children.map((child) => renderExpandedNode(child))}
            </div>
          )}
        </div>
      );
    }

    // 5. Group-only disclosure parent (no invented overview destination)
    return (
      <div key={node.id} data-nav-kind="group">
        <button
          type="button"
          aria-expanded={expanded}
          aria-controls={childrenRegionId}
          data-testid={`adaptive-group-${node.slug}`}
          onClick={() => onToggleGroup(node.id)}
          className={cn(
            styles.navParentBtn,
            !expanded && isAncestor && styles.navAncestorCollapsed,
          )}
        >
          <DynamicIcon name={node.icon} className="h-4 w-4 shrink-0" />
          <span className={styles.navItemLabel}>{node.label}</span>
          {expanded ? (
            <ChevronDown className="ms-auto h-4 w-4 shrink-0" aria-hidden="true" />
          ) : (
            <ChevronRight className="ms-auto h-4 w-4 shrink-0 rtl:rotate-180" aria-hidden="true" />
          )}
        </button>
        {expanded && (
          <div id={childrenRegionId} className={styles.navChildren}>
            {node.children.map((child) => renderExpandedNode(child))}
          </div>
        )}
      </div>
    );
  };

  return (
    <aside
      data-adaptive-sidebar="true"
      data-nav-chrome="dark"
      data-nav-mode={isDrawer ? "expanded" : mode}
      aria-label={t("chrome.adaptiveShell.workspaceNavigation")}
      className={cn(styles.sidebar, isDrawer && styles.sidebarDrawerMode)}
    >
      {/* Top workspace summary & collapse/close trigger */}
      <div className={styles.sidebarTopRow}>
        {isRail && showCollapseToggle && (
          <button
            ref={toggleButtonRef}
            type="button"
            aria-label={toggleLabel}
            title={toggleLabel}
            data-testid="adaptive-sidebar-toggle"
            onClick={onToggleNavigation}
            className={styles.collapseToggle}
          >
            <PanelLeftOpen className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
          </button>
        )}

        {showSkeleton ? (
          <>
            <Skeleton
              shape="block"
              data-testid="adaptive-sidebar-badge-skeleton"
              className={styles.workspaceBadge}
            />
            {!isRail && (
              <>
                <div className={styles.workspaceCopy}>
                  <Skeleton shape="title" className="h-4 w-32" />
                  <Skeleton shape="text" className="mt-1.5 h-3 w-20" />
                </div>
                {showCollapseToggle && (
                  <button
                    ref={toggleButtonRef}
                    type="button"
                    aria-label={toggleLabel}
                    title={toggleLabel}
                    data-testid="adaptive-sidebar-toggle"
                    onClick={onToggleNavigation}
                    className={styles.collapseToggle}
                  >
                    <PanelLeftClose className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
                  </button>
                )}
              </>
            )}
          </>
        ) : (
          <>
            <span
              className={styles.workspaceBadge}
              aria-hidden="true"
              style={
                workspaceColorHue != null
                  ? ({
                      "--adaptive-workspace-badge": resolveWorkspaceIdentityTokens({
                        colorHue: workspaceColorHue,
                        colorChroma: workspaceColorChroma,
                      }).darkChromeBadgeBg,
                    } as React.CSSProperties)
                  : undefined
              }
            >
              <DynamicIcon name={workspaceIcon} className="h-5 w-5" />
            </span>

            {!isRail && (
              <>
                <div className={styles.workspaceCopy}>
                  <strong className={styles.workspaceTitle}>{workspaceTitle}</strong>
                  <span className={styles.workspaceSubtitle}>{workspaceSubtitle}</span>
                </div>
                {showCollapseToggle && (
                  <button
                    ref={toggleButtonRef}
                    type="button"
                    aria-label={toggleLabel}
                    title={toggleLabel}
                    data-testid="adaptive-sidebar-toggle"
                    onClick={onToggleNavigation}
                    className={styles.collapseToggle}
                  >
                    <PanelLeftClose className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
                  </button>
                )}
              </>
            )}
          </>
        )}
      </div>

      {/* Optional mobile/tablet workspace switcher inside drawer */}
      {isDrawer && drawerWorkspaceHeader && (
        <div className={styles.drawerWorkspaceSlot}>{drawerWorkspaceHeader}</div>
      )}

      {/* Scrollable Navigation Region */}
      <div className={styles.navScroll}>
        {showSkeleton ? (
          <LoadingRegion loading={true} label={t("common.loading")} testId="adaptive-nav-skeleton">
            {isRail ? (
              <div aria-hidden="true" className={styles.railList}>
                {SIDEBAR_ROW_WIDTHS.map((_, index) => (
                  <Skeleton
                    key={index}
                    shape="block"
                    data-testid="adaptive-nav-rail-skeleton-item"
                    className={styles.railSkeletonItem}
                  />
                ))}
              </div>
            ) : (
              <div aria-hidden="true" className={styles.navSkeletonGroup}>
                <div className={styles.navSkeletonHeading}>
                  <Skeleton shape="text" className="h-3 w-24" />
                </div>
                {SIDEBAR_ROW_WIDTHS.map((widthClass, index) => (
                  <div
                    key={index}
                    data-testid="adaptive-nav-row-skeleton"
                    className={styles.navSkeletonRow}
                  >
                    <Skeleton shape="block" className="h-4 w-4 shrink-0 rounded-sm" />
                    <Skeleton shape="text" className={cn("h-3.5", widthClass)} />
                  </div>
                ))}
              </div>
            )}
          </LoadingRegion>
        ) : isRail ? (
          <nav
            ref={navTreeRef}
            aria-label={t("chrome.adaptiveShell.workspaceNavigation")}
            className={styles.railList}
          >
            {railNodes.map((node) => (
              <AdaptiveRailFlyout
                key={node.id}
                node={node}
                activeNodeId={activeRoute.activeNodeId}
                ancestorIds={activeRoute.ancestorIds}
                customStartPageHref={customStartPageHref}
                startPageIndicatorLabel={startPageIndicatorLabel}
                onEnterDrillDown={onEnterDrillDown}
                onNavigate={onNavigate}
              />
            ))}
          </nav>
        ) : drillDownNode ? (
          <nav
            ref={navTreeRef}
            aria-label={drillDownNode.label}
            data-testid="adaptive-drilldown-nav"
          >
            <div className={styles.drillHeader}>
              <button
                ref={drillBackBtnRef}
                type="button"
                data-testid="adaptive-drill-back"
                onClick={() => {
                  pendingDrillFocusRef.current = { type: "exit", nodeId: drillDownNode.id };
                  onExitDrillDown();
                }}
                className={styles.drillBackBtn}
              >
                <ArrowLeft className="h-4 w-4 shrink-0 rtl:rotate-180" aria-hidden="true" />
                <span>
                  {t("chrome.adaptiveShell.backToWorkspace", { workspace: workspaceTitle })}
                </span>
              </button>
              <div className={styles.drillTitle}>{drillDownNode.label}</div>
              <div className={styles.drillPath}>
                {workspaceTitle} / {drillDownNode.label}
              </div>
            </div>

            {drillDownNode.href && (
              <Link
                href={drillDownNode.href}
                aria-current={activeRoute.activeNodeId === drillDownNode.id ? "page" : undefined}
                onClick={(event) => handleLinkClick(event, drillDownNode.href!)}
                className={cn(
                  styles.navItem,
                  activeRoute.activeNodeId === drillDownNode.id && styles.navItemActive,
                )}
              >
                <DynamicIcon name={drillDownNode.icon} className="h-4 w-4 shrink-0" />
                <span className={styles.navItemLabel}>
                  {t("chrome.adaptiveShell.sectionOverview", { section: drillDownNode.label })}
                </span>
              </Link>
            )}

            <div role="presentation" className={styles.sectionHeading}>
              {t("chrome.adaptiveShell.sectionNavigation")}
            </div>
            {drillDownNode.children.map((child) => renderExpandedNode(child))}
          </nav>
        ) : (
          <nav
            ref={navTreeRef}
            aria-label={t("chrome.adaptiveShell.workspaceNavigation")}
            data-testid="adaptive-nav-tree"
          >
            {nodes.map((node) => renderExpandedNode(node))}
          </nav>
        )}
      </div>

      {/* Footer Shell Tools Card (z-dropdown: 1050 layers above overlay drawer per R-3) */}
      <div className={styles.footerCard}>
        {showSkeleton ? (
          <div aria-hidden="true" className={styles.footerBtn}>
            <Skeleton shape="block" className={styles.footerIconBox} />
            {!isRail && (
              <div className={styles.footerCopy}>
                <Skeleton shape="title" className="h-3.5 w-24" />
                <Skeleton shape="text" className="mt-1.5 h-2.5 w-16" />
              </div>
            )}
          </div>
        ) : (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                aria-label={t("chrome.adaptiveShell.shellTools")}
                data-testid="adaptive-footer-tools"
                className={styles.footerBtn}
              >
                <span className={styles.footerIconBox} aria-hidden="true">
                  <Layers className="h-4 w-4" />
                </span>
                {!isRail && (
                  <>
                    <span className={styles.footerCopy}>
                      <strong className={styles.footerTitle}>{workspaceTitle}</strong>
                      <span className={styles.footerSub}>
                        {t("chrome.adaptiveShell.shellTools")}
                      </span>
                    </span>
                    <MoreHorizontal className="ms-auto h-4 w-4 shrink-0" aria-hidden="true" />
                  </>
                )}
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent
              data-nav-chrome="dark"
              side="top"
              align="start"
              sideOffset={8}
              className="w-60"
            >
              <DropdownMenuItem
                onSelect={() => {
                  onToggleFocusMode();
                }}
              >
                {isFocusMode ? (
                  <Eye className="me-2 h-4 w-4" aria-hidden="true" />
                ) : (
                  <EyeOff className="me-2 h-4 w-4" aria-hidden="true" />
                )}
                <span>
                  {isFocusMode
                    ? t("chrome.adaptiveShell.exitFocusMode")
                    : t("chrome.adaptiveShell.enterFocusMode")}
                </span>
              </DropdownMenuItem>
              <DropdownMenuItem asChild>
                <Link href="/hub" onClick={(event) => handleLinkClick(event, "/hub")}>
                  <Compass className="me-2 h-4 w-4" aria-hidden="true" />
                  <span>{t("chrome.hub")}</span>
                </Link>
              </DropdownMenuItem>
              {canGoBackToAdmin && onGoBackToAdmin && (
                <DropdownMenuItem
                  data-testid="adaptive-footer-back-to-admin"
                  onSelect={() => {
                    onNavigate?.();
                    onGoBackToAdmin();
                  }}
                >
                  <ArrowLeft className="me-2 h-4 w-4 rtl:rotate-180" aria-hidden="true" />
                  <span>{t("chrome.backToAdmin")}</span>
                </DropdownMenuItem>
              )}
              {startPageAction && startPageAction.kind !== "hidden" && (
                <>
                  <DropdownMenuSeparator />
                  {startPageAction.kind === "settable" && (
                    <DropdownMenuItem
                      disabled={startPageAction.isPending}
                      data-testid="adaptive-set-start-page"
                      onSelect={() => {
                        void startPageAction.onSetAsStartPage();
                      }}
                    >
                      <Home className="me-2 h-4 w-4" aria-hidden="true" />
                      <span>
                        {t("chrome.setAsStartPage", { workspace: startPageAction.workspaceName })}
                      </span>
                    </DropdownMenuItem>
                  )}
                  {startPageAction.kind === "current_custom" && (
                    <>
                      <div
                        data-testid="adaptive-start-page-status"
                        className="flex items-center gap-2 px-2 py-1.5 text-xs font-medium text-nx-ink-2"
                      >
                        <Check className="h-3.5 w-3.5 shrink-0 text-nx-accent" aria-hidden="true" />
                        <span>{t("chrome.currentStartPage")}</span>
                      </div>
                      <DropdownMenuItem
                        disabled={startPageAction.isPending}
                        data-testid="adaptive-reset-start-page"
                        onSelect={() => {
                          void startPageAction.onResetStartPage();
                        }}
                      >
                        <RotateCcw className="me-2 h-4 w-4" aria-hidden="true" />
                        <span>{t("chrome.resetStartPage")}</span>
                      </DropdownMenuItem>
                    </>
                  )}
                  {startPageAction.kind === "current_default" && (
                    <div
                      data-testid="adaptive-start-page-status"
                      className="flex items-center gap-2 px-2 py-1.5 text-xs font-medium text-nx-ink-2"
                    >
                      <Check className="h-3.5 w-3.5 shrink-0 text-nx-ink-3" aria-hidden="true" />
                      <span>{t("chrome.currentStartPage")}</span>
                    </div>
                  )}
                  {startPageAction.kind === "locked" && (
                    <div
                      data-testid="adaptive-start-page-locked"
                      className="flex items-start gap-2 px-2 py-1.5 text-xs"
                    >
                      <Lock
                        className="mt-0.5 h-3.5 w-3.5 shrink-0 text-nx-ink-3"
                        aria-hidden="true"
                      />
                      <div className="min-w-0 flex-1 space-y-0.5">
                        <div className="font-medium text-nx-ink">{t("chrome.startPageLocked")}</div>
                        <div className="text-[11px] text-nx-ink-3">
                          {startPageAction.enforcingRoleName
                            ? t("chrome.startPageEnforcedTooltip", {
                                role: startPageAction.enforcingRoleName,
                              })
                            : t("chrome.startPageEnforcedGenericTooltip")}
                        </div>
                      </div>
                    </div>
                  )}
                </>
              )}
              <DropdownMenuItem asChild>
                <Link
                  href="/account/preferences"
                  onClick={(event) => handleLinkClick(event, "/account/preferences")}
                >
                  <SlidersHorizontal className="me-2 h-4 w-4" aria-hidden="true" />
                  <span>{t("chrome.manageStartPages")}</span>
                </Link>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        )}
      </div>
    </aside>
  );
}
