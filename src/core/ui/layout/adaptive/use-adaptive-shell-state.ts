"use client";

/**
 * Adaptive Shell Responsive & Keyboard State Machine (`SCRIPE-823`).
 *
 * Implements V02 S00 -> V03 S01 -> V04 S02 repairs:
 *  - Viewport bands: `desktop` (>1180px), `tablet` (761..1180px), `mobile` (<=760px).
 *  - Desktop modes: `expanded` (260px), `rail` (64px), `focus` (0px).
 *  - Tablet defaults to `rail` (64px) and expands into an opaque overlay drawer (`R-2`).
 *  - Mobile collapses inline sidebar and toggles full-height opaque overlay drawer (`R-1`).
 *  - Layout-invariant `Alt+B` (`e.code === "KeyB"`) works across EN and AR keyboards (`R-4`).
 *  - Resize band-crossing cleanup automatically dismisses drawers & clears stale `inert` (`R-5`).
 *  - Deterministic F5 / deep-link sync of expanded ancestor groups & contextual drill-down.
 */

import { useCallback, useEffect, useRef, useState } from "react";
import type { AdaptiveActiveRouteState } from "./adaptive-nav-model";

export type AdaptiveDesktopMode = "expanded" | "rail" | "focus";
export type AdaptiveViewportBand = "desktop" | "tablet" | "mobile";

const NAV_MODE_STORAGE_KEY = "scripe_adaptive_nav_mode";
const TABLET_MAX_WIDTH = 1180;
const MOBILE_MAX_WIDTH = 760;

export function resolveViewportBand(width: number): AdaptiveViewportBand {
  if (width <= MOBILE_MAX_WIDTH) return "mobile";
  if (width <= TABLET_MAX_WIDTH) return "tablet";
  return "desktop";
}

/**
 * Matches layout-invariant `Alt+B` (`event.code === "KeyB"`) for toggling navigation
 * across both Latin and Arabic keyboard layouts (`R-4`).
 */
export function isSidebarToggleShortcut(
  event: Pick<KeyboardEvent, "altKey" | "ctrlKey" | "metaKey" | "shiftKey" | "code" | "key">,
): boolean {
  if (!event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) {
    return false;
  }
  if (event.code) {
    return event.code === "KeyB";
  }
  return typeof event.key === "string" && event.key.toLowerCase() === "b";
}

function readStoredDesktopMode(): "expanded" | "rail" {
  if (typeof window === "undefined") return "expanded";
  try {
    const raw = window.localStorage.getItem(NAV_MODE_STORAGE_KEY);
    return raw === "rail" ? "rail" : "expanded";
  } catch {
    return "expanded";
  }
}

function writeStoredDesktopMode(mode: "expanded" | "rail"): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(NAV_MODE_STORAGE_KEY, mode);
  } catch {
    /* ignore storage errors in restricted contexts */
  }
}

export interface UseAdaptiveShellStateOptions {
  activeRoute: AdaptiveActiveRouteState;
  initialMode?: AdaptiveDesktopMode;
}

export function useAdaptiveShellState({ activeRoute, initialMode }: UseAdaptiveShellStateOptions) {
  const [viewportBand, setViewportBand] = useState<AdaptiveViewportBand>(() => {
    if (typeof window === "undefined") return "desktop";
    return resolveViewportBand(window.innerWidth);
  });

  const [desktopMode, setDesktopMode] = useState<AdaptiveDesktopMode>(
    () => initialMode ?? readStoredDesktopMode(),
  );
  const previousNonFocusModeRef = useRef<"expanded" | "rail">(
    initialMode === "rail" ? "rail" : "expanded",
  );
  const [drawerOpen, setDrawerOpen] = useState(false);

  // Expanded/collapsed group overrides scoped cleanly to the active route so F5 / deep links
  // auto-expand ancestors without needing setState-in-effect.
  const [userExpandedIds, setUserExpandedIds] = useState<Set<string>>(() => new Set());
  const [collapsedState, setCollapsedState] = useState<{
    activeNodeKey: string;
    ids: Set<string>;
  }>({ activeNodeKey: activeRoute.activeNodeId ?? "", ids: new Set() });

  // Contextual single-sidebar drill-down node ID (`null` = workspace root level)
  const [drillDownOverride, setDrillDownOverride] = useState<{
    pathnameKey: string;
    nodeId: string | null;
  } | null>(null);

  const activeNodeKey = activeRoute.activeNodeId ?? "";
  const routeKey = `${activeNodeKey}:${activeRoute.drillDownNodeId ?? ""}`;
  const activeDrillDownId =
    drillDownOverride && drillDownOverride.pathnameKey === routeKey
      ? drillDownOverride.nodeId
      : activeRoute.drillDownNodeId;

  const userCollapsedIds =
    collapsedState.activeNodeKey === activeNodeKey ? collapsedState.ids : null;

  // Effective expanded set: active ancestors stay expanded unless user explicitly collapsed them
  const isGroupExpanded = useCallback(
    (groupId: string): boolean => {
      if (userCollapsedIds?.has(groupId)) return false;
      if (userExpandedIds.has(groupId)) return true;
      return activeRoute.expandedGroupIds.includes(groupId);
    },
    [userCollapsedIds, userExpandedIds, activeRoute.expandedGroupIds],
  );

  const toggleGroupExpanded = useCallback(
    (groupId: string) => {
      const currentlyOpen = isGroupExpanded(groupId);
      if (currentlyOpen) {
        setUserExpandedIds((prev) => {
          const next = new Set(prev);
          next.delete(groupId);
          return next;
        });
        setCollapsedState((prev) => {
          const base = prev.activeNodeKey === activeNodeKey ? prev.ids : new Set<string>();
          const next = new Set(base);
          next.add(groupId);
          return { activeNodeKey, ids: next };
        });
      } else {
        setCollapsedState((prev) => {
          if (prev.activeNodeKey !== activeNodeKey) {
            return { activeNodeKey, ids: new Set<string>() };
          }
          const next = new Set(prev.ids);
          next.delete(groupId);
          return { activeNodeKey, ids: next };
        });
        setUserExpandedIds((prev) => {
          const next = new Set(prev);
          next.add(groupId);
          return next;
        });
      }
    },
    [isGroupExpanded, activeNodeKey],
  );

  const enterDrillDown = useCallback(
    (nodeId: string) => {
      setDrillDownOverride({ pathnameKey: routeKey, nodeId });
      // When drilling down from collapsed rail on desktop, expand so sub-links are readable
      if (viewportBand === "desktop" && desktopMode === "rail") {
        setDesktopMode("expanded");
        writeStoredDesktopMode("expanded");
      } else if (viewportBand !== "desktop" && !drawerOpen) {
        setDrawerOpen(true);
      }
    },
    [routeKey, viewportBand, desktopMode, drawerOpen],
  );

  const exitDrillDown = useCallback(() => {
    setDrillDownOverride({ pathnameKey: routeKey, nodeId: null });
  }, [routeKey]);

  // Resize band-crossing cleanup (R-5: dismiss drawer & clear stale inert on band switch)
  const lastBandRef = useRef<AdaptiveViewportBand>(viewportBand);
  useEffect(() => {
    if (typeof window === "undefined") return;
    const handleResize = () => {
      const nextBand = resolveViewportBand(window.innerWidth);
      if (nextBand !== lastBandRef.current) {
        lastBandRef.current = nextBand;
        setViewportBand(nextBand);
        setDrawerOpen(false);
      }
    };
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  const enterFocusMode = useCallback(() => {
    if (desktopMode !== "focus") {
      previousNonFocusModeRef.current = desktopMode;
    }
    setDrawerOpen(false);
    setDesktopMode("focus");
  }, [desktopMode]);

  const exitFocusMode = useCallback(() => {
    setDesktopMode(previousNonFocusModeRef.current);
  }, []);

  const toggleFocusMode = useCallback(() => {
    if (desktopMode === "focus") {
      exitFocusMode();
    } else {
      enterFocusMode();
    }
  }, [desktopMode, enterFocusMode, exitFocusMode]);

  const toggleNavigation = useCallback(() => {
    if (viewportBand !== "desktop") {
      if (desktopMode === "focus") {
        setDesktopMode(previousNonFocusModeRef.current);
      }
      setDrawerOpen((prev) => !prev);
      return;
    }

    setDesktopMode((prev) => {
      if (prev === "focus") {
        const restored = "expanded";
        previousNonFocusModeRef.current = restored;
        writeStoredDesktopMode(restored);
        return restored;
      }
      const next = prev === "expanded" ? "rail" : "expanded";
      previousNonFocusModeRef.current = next;
      writeStoredDesktopMode(next);
      return next;
    });
  }, [viewportBand, desktopMode]);

  // Global Alt+B keyboard shortcut (R-4: works across desktop, tablet, and mobile)
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (isSidebarToggleShortcut(event)) {
        event.preventDefault();
        toggleNavigation();
      }
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [toggleNavigation]);

  // Effective rendered sidebar mode for the inline desktop/tablet track
  const effectiveInlineMode: AdaptiveDesktopMode =
    desktopMode === "focus" ? "focus" : viewportBand === "tablet" ? "rail" : desktopMode;

  return {
    viewportBand,
    desktopMode,
    effectiveInlineMode,
    drawerOpen,
    setDrawerOpen,
    toggleNavigation,
    enterFocusMode,
    exitFocusMode,
    toggleFocusMode,
    isGroupExpanded,
    toggleGroupExpanded,
    activeDrillDownId,
    enterDrillDown,
    exitDrillDown,
  };
}
