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
import { useAppStore } from "@core/store/useAppStore";
import {
  readAdaptiveNavModeFromStorage,
  writeAdaptiveNavModeToStorage,
} from "@core/common/theme-storage";
import {
  SIDEBAR_PREF_HYDRATED_EVENT,
  notifyPersonalPreferenceChanged,
} from "@core/common/personal-preferences-sync";
import type { AdaptiveActiveRouteState } from "./adaptive-nav-model";

export type AdaptiveDesktopMode = "expanded" | "rail" | "focus";
export type AdaptiveViewportBand = "desktop" | "tablet" | "mobile";

const TABLET_MAX_WIDTH = 1180;
const MOBILE_MAX_WIDTH = 760;

export function resolveViewportBand(width: number): AdaptiveViewportBand {
  if (width <= MOBILE_MAX_WIDTH) return "mobile";
  if (width <= TABLET_MAX_WIDTH) return "tablet";
  return "desktop";
}

/**
 * Matches layout-invariant sidebar toggle shortcuts (`Ctrl+B` / `Cmd+B` and `Alt+B` via
 * `event.code === "KeyB"`) across both Latin and Arabic keyboard layouts (`R-4`).
 */
export function isSidebarToggleShortcut(
  event: Pick<KeyboardEvent, "altKey" | "ctrlKey" | "metaKey" | "shiftKey" | "code" | "key">,
): boolean {
  if (event.shiftKey) {
    return false;
  }
  const isAltOnly = event.altKey && !event.ctrlKey && !event.metaKey;
  const isPrimaryModOnly = (event.ctrlKey || event.metaKey) && !event.altKey;
  if (!isAltOnly && !isPrimaryModOnly) {
    return false;
  }
  if (event.code) {
    return event.code === "KeyB";
  }
  return typeof event.key === "string" && event.key.toLowerCase() === "b";
}

/**
 * Matches layout-invariant `Ctrl+\` / `Cmd+\` (`event.code === "Backslash"`) for toggling
 * Focus Mode across both Latin and Arabic keyboard layouts.
 */
export function isFocusModeShortcut(
  event: Pick<KeyboardEvent, "altKey" | "ctrlKey" | "metaKey" | "shiftKey" | "code" | "key">,
): boolean {
  if (!(event.ctrlKey || event.metaKey) || event.altKey || event.shiftKey) {
    return false;
  }
  if (event.code) {
    return event.code === "Backslash";
  }
  return event.key === "\\";
}

function readStoredDesktopMode(): "expanded" | "rail" {
  return readAdaptiveNavModeFromStorage();
}

function writeStoredDesktopMode(mode: "expanded" | "rail"): void {
  writeAdaptiveNavModeToStorage(mode);
}

export function isEditableKeyboardTarget(target: EventTarget | null): boolean {
  if (!target || !(target instanceof Element)) return false;
  if (target.matches("input, textarea, select")) return true;
  if (target instanceof HTMLElement) {
    if (
      target.isContentEditable ||
      target.contentEditable === "true" ||
      target.contentEditable === "plaintext-only"
    ) {
      return true;
    }
  }
  const editableAncestor = target.closest("[contenteditable]");
  if (editableAncestor) {
    return editableAncestor.getAttribute("contenteditable") !== "false";
  }
  return false;
}

export interface UseAdaptiveShellStateOptions {
  activeRoute: AdaptiveActiveRouteState;
  pathname?: string;
  initialMode?: AdaptiveDesktopMode;
  collapsibleSidebar?: boolean;
}

export function useAdaptiveShellState({
  activeRoute,
  pathname = "",
  initialMode,
  collapsibleSidebar = true,
}: UseAdaptiveShellStateOptions) {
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

  // Monotonic route-visit counter so transient collapsed-group & drill-down overrides
  // persist across rerenders of the same visit and expire cleanly on every pathname transition.
  const [routeVisit, setRouteVisit] = useState<{ pathname: string; visit: number }>({
    pathname,
    visit: 0,
  });
  if (routeVisit.pathname !== pathname) {
    setRouteVisit({ pathname, visit: routeVisit.visit + 1 });
  }

  // Expanded/collapsed group overrides scoped to the current route visit so F5 / deep links
  // auto-expand ancestors without needing setState-in-effect.
  const [userExpandedIds, setUserExpandedIds] = useState<Set<string>>(() => new Set());
  const [collapsedState, setCollapsedState] = useState<{
    visitKey: string;
    ids: Set<string>;
  }>({ visitKey: `0:${activeRoute.activeNodeId ?? ""}`, ids: new Set() });

  // Contextual single-sidebar drill-down node ID (`null` = workspace root level)
  const [drillDownOverride, setDrillDownOverride] = useState<{
    visitKey: string;
    nodeId: string | null;
  } | null>(null);

  const activeNodeKey = activeRoute.activeNodeId ?? "";
  const collapsedVisitKey = `${routeVisit.visit}:${activeNodeKey}`;
  const drillVisitKey = `${routeVisit.visit}:${activeNodeKey}:${activeRoute.drillDownNodeId ?? ""}`;
  const activeDrillDownId =
    drillDownOverride && drillDownOverride.visitKey === drillVisitKey
      ? drillDownOverride.nodeId
      : activeRoute.drillDownNodeId;

  const userCollapsedIds =
    collapsedState.visitKey === collapsedVisitKey ? collapsedState.ids : null;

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
          const base = prev.visitKey === collapsedVisitKey ? prev.ids : new Set<string>();
          const next = new Set(base);
          next.add(groupId);
          return { visitKey: collapsedVisitKey, ids: next };
        });
      } else {
        setCollapsedState((prev) => {
          if (prev.visitKey !== collapsedVisitKey) {
            return { visitKey: collapsedVisitKey, ids: new Set<string>() };
          }
          const next = new Set(prev.ids);
          next.delete(groupId);
          return { visitKey: collapsedVisitKey, ids: next };
        });
        setUserExpandedIds((prev) => {
          const next = new Set(prev);
          next.add(groupId);
          return next;
        });
      }
    },
    [isGroupExpanded, collapsedVisitKey],
  );

  const enterDrillDown = useCallback(
    (nodeId: string) => {
      setDrillDownOverride({ visitKey: drillVisitKey, nodeId });
      // When drilling down from collapsed rail on desktop, expand so sub-links are readable
      if (viewportBand === "desktop" && desktopMode === "rail") {
        setDesktopMode("expanded");
        writeStoredDesktopMode("expanded");
        useAppStore.getState().setSidebarOpen(true);
        notifyPersonalPreferenceChanged("sidebarCollapsed");
      } else if (viewportBand !== "desktop" && !drawerOpen) {
        setDrawerOpen(true);
      }
    },
    [drillVisitKey, viewportBand, desktopMode, drawerOpen],
  );

  const exitDrillDown = useCallback(() => {
    setDrillDownOverride({ visitKey: drillVisitKey, nodeId: null });
  }, [drillVisitKey]);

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

    if (!collapsibleSidebar) {
      return;
    }

    setDesktopMode((prev) => {
      if (prev === "focus") {
        const restored = "expanded";
        previousNonFocusModeRef.current = restored;
        writeStoredDesktopMode(restored);
        useAppStore.getState().setSidebarOpen(true);
        notifyPersonalPreferenceChanged("sidebarCollapsed");
        return restored;
      }
      const next = prev === "expanded" ? "rail" : "expanded";
      previousNonFocusModeRef.current = next;
      writeStoredDesktopMode(next);
      useAppStore.getState().setSidebarOpen(next === "expanded");
      notifyPersonalPreferenceChanged("sidebarCollapsed");
      return next;
    });
  }, [viewportBand, desktopMode, collapsibleSidebar]);

  // Align adaptive desktop mode when server preferences hydrate sidebarCollapsedByDefault
  useEffect(() => {
    if (typeof window === "undefined") return;
    const handleSidebarHydrated = (event: Event) => {
      const collapsed = (event as CustomEvent<{ collapsed?: unknown }>).detail?.collapsed;
      if (typeof collapsed !== "boolean") return;
      const target: "expanded" | "rail" = collapsed ? "rail" : "expanded";
      previousNonFocusModeRef.current = target;
      setDesktopMode((prev) => (prev === "focus" ? prev : target));
    };
    window.addEventListener(SIDEBAR_PREF_HYDRATED_EVENT, handleSidebarHydrated);
    return () => window.removeEventListener(SIDEBAR_PREF_HYDRATED_EVENT, handleSidebarHydrated);
  }, []);

  // Global Ctrl/Cmd+B, Alt+B, and Ctrl/Cmd+\ keyboard shortcuts (skipped when already
  // handled or when focus sits inside editable inputs/textareas/selects/contentEditable).
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented || isEditableKeyboardTarget(event.target)) {
        return;
      }
      if (isSidebarToggleShortcut(event)) {
        event.preventDefault();
        toggleNavigation();
      } else if (isFocusModeShortcut(event)) {
        event.preventDefault();
        toggleFocusMode();
      }
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [toggleNavigation, toggleFocusMode]);

  // Effective rendered sidebar mode for the inline desktop/tablet track
  const effectiveInlineMode: AdaptiveDesktopMode =
    desktopMode === "focus"
      ? "focus"
      : viewportBand === "tablet"
        ? "rail"
        : collapsibleSidebar
          ? desktopMode
          : "expanded";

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
