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
 *    offering Focus Mode toggle, Workspace Hub link, Preferences, and instant rollback to
 *    Legacy Nexus (`UX-DEC-06`).
 */

import React, { useEffect, useRef } from "react";
import Link from "@core/routing/link";
import { usePathname } from "@core/routing/navigation";
import {
  ArrowLeft,
  ChevronDown,
  ChevronRight,
  Compass,
  Eye,
  EyeOff,
  History,
  Layers,
  MoreHorizontal,
  PanelLeftClose,
  PanelLeftOpen,
  SlidersHorizontal,
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@core/ui/dropdown-menu";
import { DynamicIcon } from "@core/ui/layout/shared/dynamic-icon";
import { writeClientShellPreference } from "@core/ui/layout/shared/shell-switch-config";
import { useI18n } from "@core/providers/i18n-provider";
import { startRoutingProgress } from "@core/ui/routing-progress-bar";
import { cn } from "@core/common/utils";
import {
  findAdaptiveNodeById,
  isInTabRouteNavigation,
  type AdaptiveActiveRouteState,
  type AdaptiveNavNode,
} from "./adaptive-nav-model";
import { AdaptiveRailFlyout } from "./AdaptiveRailFlyout";
import { resolveWorkspaceIdentityTokens } from "@core/ui/tokens/workspace-identity";
import type { AdaptiveDesktopMode } from "./use-adaptive-shell-state";
import styles from "./adaptive-shell.module.css";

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
  /** Optional toggle button ref for focus restoration. */
  toggleButtonRef?: React.Ref<HTMLButtonElement>;
  /** Optional workspace switcher slot rendered inside mobile/tablet drawers. */
  drawerWorkspaceHeader?: React.ReactNode;
}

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
  toggleButtonRef,
  drawerWorkspaceHeader,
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
  const drillDownNode = activeDrillDownId ? findAdaptiveNodeById(nodes, activeDrillDownId) : null;
  const railNodes = isRail ? flattenRailNodes(nodes) : [];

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
        </Link>
      );
    }

    // 3. Contextual drill-down node (when at workspace root level)
    if (node.kind === "drill-down" && !drillDownNode) {
      if (node.href) {
        const drillHref = node.href;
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
        {isRail && (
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
          </>
        )}
      </div>

      {/* Optional mobile/tablet workspace switcher inside drawer */}
      {isDrawer && drawerWorkspaceHeader && (
        <div className={styles.drawerWorkspaceSlot}>{drawerWorkspaceHeader}</div>
      )}

      {/* Scrollable Navigation Region */}
      <div className={styles.navScroll}>
        {isRail ? (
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
                    <span className={styles.footerSub}>{t("chrome.adaptiveShell.shellTools")}</span>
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
            <DropdownMenuItem asChild>
              <Link
                href="/account/preferences"
                onClick={(event) => handleLinkClick(event, "/account/preferences")}
              >
                <SlidersHorizontal className="me-2 h-4 w-4" aria-hidden="true" />
                <span>{t("chrome.manageStartPages")}</span>
              </Link>
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              onSelect={() => {
                writeClientShellPreference("legacy-nexus");
              }}
            >
              <History className="me-2 h-4 w-4" aria-hidden="true" />
              <span>{t("chrome.adaptiveShell.switchToLegacyNexus")}</span>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </aside>
  );
}
