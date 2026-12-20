"use client";

/**
 * AdaptiveRailFlyout — Collapsed 64px Icon Rail Item & Temporary Flyout (`SCRIPE-823`).
 *
 * Implements V02 `05-light-flyout.png` & V04 `04-rail-flyout.png`:
 *  - Direct leaf (`page`) renders an icon `<Link>` with inline-end Tooltip.
 *  - Parent nodes (`group`, `linked-parent`, `drill-down`) open a flush inline-end dark
 *    charcoal flyout menu on hover, click, or keyboard activation (`Enter`/`Space`/arrow),
 *    prepending the parent overview link when `linked-parent` has its own `href`.
 *  - Supports bounded `ArrowDown`/`ArrowUp`/`Home`/`End` traversal, `Escape` dismissal
 *    returning focus to the rail trigger, and `<bdi dir="ltr">` keyboard hints.
 */

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "@core/routing/link";
import { usePathname, useRouter } from "@core/routing/navigation";
import { ChevronRight, Home } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@core/ui/popover";
import { Tooltip, TooltipContent, TooltipTrigger } from "@core/ui/tooltip";
import { DynamicIcon } from "@core/ui/layout/shared/dynamic-icon";
import { useI18n } from "@core/providers/i18n-provider";
import { startRoutingProgress } from "@core/ui/routing-progress-bar";
import { cn } from "@core/common/utils";
import {
  isInTabRouteNavigation,
  normalizeAdaptivePath,
  prefetchAdaptiveRoute,
  type AdaptiveNavNode,
} from "./adaptive-nav-model";
import styles from "./scripe-main-layout.module.css";

export interface AdaptiveRailFlyoutProps {
  node: AdaptiveNavNode;
  activeNodeId: string | null;
  ancestorIds: readonly string[];
  customStartPageHref?: string | null;
  startPageIndicatorLabel?: string;
  onEnterDrillDown?: (nodeId: string) => void;
  onNavigate?: () => void;
}

export function AdaptiveRailFlyout({
  node,
  activeNodeId,
  ancestorIds,
  customStartPageHref,
  startPageIndicatorLabel,
  onEnterDrillDown,
  onNavigate,
}: AdaptiveRailFlyoutProps) {
  const { direction, t } = useI18n();
  const pathname = usePathname() ?? "/";
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const hoverCloseTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const prefetchedRoutesRef = useRef<Set<string>>(new Set());

  const isExactActive = activeNodeId === node.id;
  const isAncestor = ancestorIds.includes(node.id);
  const isRTL = direction === "rtl";
  const flyoutSide = isRTL ? "left" : "right";

  const clearHoverCloseTimer = useCallback(() => {
    if (hoverCloseTimerRef.current) {
      clearTimeout(hoverCloseTimerRef.current);
      hoverCloseTimerRef.current = null;
    }
  }, []);

  useEffect(() => clearHoverCloseTimer, [clearHoverCloseTimer]);

  const scheduleHoverClose = useCallback(() => {
    clearHoverCloseTimer();
    hoverCloseTimerRef.current = setTimeout(() => {
      setOpen(false);
    }, 160);
  }, [clearHoverCloseTimer]);

  const handleFlyoutKeyDown = useCallback((event: React.KeyboardEvent<HTMLDivElement>) => {
    const container = contentRef.current;
    if (!container) return;

    if (event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      setOpen(false);
      triggerRef.current?.focus();
      return;
    }

    const items = Array.from(
      container.querySelectorAll<HTMLElement>('[data-flyout-option="true"]'),
    );
    if (items.length === 0) return;

    const currentIndex = items.findIndex((el) => el === document.activeElement);
    if (event.key === "ArrowDown") {
      event.preventDefault();
      const next = items[(currentIndex + 1 + items.length) % items.length];
      next?.focus();
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      const prev = items[(currentIndex - 1 + items.length) % items.length];
      prev?.focus();
    } else if (event.key === "Home") {
      event.preventDefault();
      items[0]?.focus();
    } else if (event.key === "End") {
      event.preventDefault();
      items[items.length - 1]?.focus();
    }
  }, []);

  const normalizedStartHref = customStartPageHref
    ? normalizeAdaptivePath(customStartPageHref)
    : null;

  // Direct leaf item -> icon Link + Tooltip
  if (node.kind === "page" && node.href) {
    const pageHref = node.href;
    return (
      <Tooltip>
        <TooltipTrigger asChild>
          <Link
            href={pageHref}
            aria-label={node.label}
            aria-current={isExactActive ? "page" : undefined}
            onMouseEnter={() =>
              prefetchAdaptiveRoute(router, pageHref, pathname, prefetchedRoutesRef.current)
            }
            onFocus={() =>
              prefetchAdaptiveRoute(router, pageHref, pathname, prefetchedRoutesRef.current)
            }
            onClick={(event) => {
              if (isInTabRouteNavigation(event, pageHref, pathname)) {
                startRoutingProgress();
                onNavigate?.();
              }
            }}
            className={cn(styles.railItemBtn, isExactActive && styles.railItemActive)}
          >
            <DynamicIcon name={node.icon} className="h-5 w-5" />
          </Link>
        </TooltipTrigger>
        <TooltipContent side={flyoutSide} sideOffset={8}>
          {node.label}
        </TooltipContent>
      </Tooltip>
    );
  }

  // Flatten child entries for the rail flyout, prepending linked parent overview when available
  const flyoutItems: Array<{
    id: string;
    label: string;
    href: string | null;
    icon: string;
    isDrillTarget?: boolean;
  }> = [];

  if (node.href) {
    flyoutItems.push({
      id: `${node.id}-overview`,
      label: t("chrome.adaptiveShell.sectionOverview", { section: node.label }),
      href: node.href,
      icon: node.icon,
    });
  }

  // Recursively flatten descendants so linked parents preserve both their own href
  // AND their nested children, while group-only nodes never invent links.
  const collectDescendants = (items: readonly AdaptiveNavNode[], prefix?: string) => {
    for (const child of items) {
      if (child.kind === "section-heading") {
        collectDescendants(child.children, prefix);
        continue;
      }

      const qualifiedLabel = prefix ? `${prefix} / ${child.label}` : child.label;

      if (child.href) {
        flyoutItems.push({
          id: child.id,
          label: qualifiedLabel,
          href: child.href,
          icon: child.icon,
        });
      }

      if (child.children.length > 0) {
        collectDescendants(child.children, qualifiedLabel);
      }
    }
  };

  collectDescendants(node.children);

  if (node.supportsDrillDown && onEnterDrillDown) {
    flyoutItems.push({
      id: `${node.id}-drill-in`,
      label: t("chrome.adaptiveShell.openSection", { section: node.label }),
      href: null,
      icon: "ChevronRight",
      isDrillTarget: true,
    });
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          ref={triggerRef}
          type="button"
          aria-label={node.label}
          aria-expanded={open}
          aria-haspopup="menu"
          data-testid={`adaptive-rail-item-${node.slug}`}
          onMouseEnter={() => {
            clearHoverCloseTimer();
            setOpen(true);
          }}
          onMouseLeave={scheduleHoverClose}
          onKeyDown={(e) => {
            const openKey = isRTL ? "ArrowLeft" : "ArrowRight";
            if (e.key === openKey) {
              e.preventDefault();
              setOpen(true);
            }
          }}
          className={cn(styles.railItemBtn, isAncestor && styles.railItemActive)}
        >
          <DynamicIcon name={node.icon} className="h-5 w-5" />
        </button>
      </PopoverTrigger>
      <PopoverContent
        ref={contentRef}
        side={flyoutSide}
        align="start"
        sideOffset={8}
        data-nav-chrome="dark"
        data-testid={`adaptive-rail-flyout-${node.slug}`}
        role="menu"
        aria-label={node.label}
        onMouseEnter={clearHoverCloseTimer}
        onMouseLeave={scheduleHoverClose}
        onKeyDown={handleFlyoutKeyDown}
        onCloseAutoFocus={(e) => {
          e.preventDefault();
          triggerRef.current?.focus();
        }}
        className={cn(styles.flyoutPanel, styles.darkChrome, "p-1.5")}
      >
        <div className={styles.flyoutTitle}>{node.label}</div>
        <div className="flex flex-col gap-0.5">
          {flyoutItems.map((entry) => {
            const isEntryActive =
              entry.id === activeNodeId || (entry.id === `${node.id}-overview` && isExactActive);
            const isCustomStart = Boolean(
              normalizedStartHref &&
              entry.href &&
              normalizeAdaptivePath(entry.href) === normalizedStartHref,
            );

            if (entry.isDrillTarget) {
              return (
                <button
                  key={entry.id}
                  type="button"
                  role="menuitem"
                  data-flyout-option="true"
                  onClick={() => {
                    setOpen(false);
                    onEnterDrillDown?.(node.id);
                  }}
                  className={styles.flyoutOption}
                >
                  <span className="min-w-0 flex-1 truncate">{entry.label}</span>
                  <ChevronRight
                    className="ms-auto h-4 w-4 shrink-0 rtl:rotate-180"
                    aria-hidden="true"
                  />
                </button>
              );
            }

            if (!entry.href) return null;

            return (
              <Link
                key={entry.id}
                href={entry.href}
                role="menuitem"
                data-flyout-option="true"
                aria-current={isEntryActive ? "page" : undefined}
                onMouseEnter={() =>
                  prefetchAdaptiveRoute(router, entry.href, pathname, prefetchedRoutesRef.current)
                }
                onFocus={() =>
                  prefetchAdaptiveRoute(router, entry.href, pathname, prefetchedRoutesRef.current)
                }
                onClick={(event) => {
                  if (isInTabRouteNavigation(event, entry.href!, pathname)) {
                    setOpen(false);
                    startRoutingProgress();
                    onNavigate?.();
                  }
                }}
                className={cn(styles.flyoutOption, isEntryActive && styles.flyoutOptionActive)}
              >
                <DynamicIcon name={entry.icon} className="h-4 w-4 shrink-0" />
                <span className="min-w-0 flex-1 truncate">{entry.label}</span>
                {isCustomStart && (
                  <span title={startPageIndicatorLabel} aria-hidden="true" className="ms-auto">
                    <Home className="h-3.5 w-3.5 shrink-0 opacity-75" />
                  </span>
                )}
              </Link>
            );
          })}
        </div>
        <div className={styles.flyoutFooterHint}>
          <bdi>{t("chrome.adaptiveShell.keyboardNavHint")}</bdi>
        </div>
      </PopoverContent>
    </Popover>
  );
}
