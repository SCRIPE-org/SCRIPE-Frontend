"use client";

/**
 * useWorkspaceTransition
 *
 * Orchestrates workspace switching with:
 *  1. Immediate loader display
 *  2. JIT fetch via WorkspaceProvider.switchToModuleWorkspaceByKey
 *     (WorkspaceProvider owns the navigation to the first page)
 *  3. Loader stays visible while WorkspaceProvider.isWorkspaceLoading is true
 *  4. Once the workspace is loaded AND the pathname has settled, hide the loader
 */

import { useState, useCallback, useRef, useEffect } from "react";
import { usePathname } from "@core/routing/navigation";
import { useWorkspace } from "@core/providers/workspace-provider";
import {
  useWorkspaceActions,
  type SetActiveWorkspaceOptions,
} from "@core/providers/hooks/useWorkspaceActions";
import { useNavigationStore } from "@core/navigation/store/useNavigationStore";
import { appLogger } from "@core/common/logger";

/** How long to wait AFTER the JIT fetch + pathname settle before hiding the loader */
const SETTLE_MS = 100;
/** Minimum time the loader is shown (so very fast cache-hits still feel intentional) */
const MIN_VISIBLE_MS = 250;

export interface WorkspaceLoaderState {
  show: boolean;
  workspaceName: string;
  workspaceAbbr: string;
  accentColor: string | null;
}

export interface UseWorkspaceTransitionOptions {
  /**
   * When `false`, this instance acts as an inert fallback (used by `NexusLayout` when
   * `ShellSwitchHost` already owns the persistent transition hook above the shell branch).
   */
  enabled?: boolean;
}

export function useWorkspaceTransition(options?: UseWorkspaceTransitionOptions) {
  const enabled = options?.enabled ?? true;
  const pathname = usePathname();
  const { switchToModuleWorkspaceByKey, workspaceGroups, isWorkspaceLoading, activeWorkspace } =
    useWorkspace();

  const { setActiveWorkspace } = useWorkspaceActions();

  const [loaderState, setLoaderState] = useState<WorkspaceLoaderState>({
    show: false,
    workspaceName: "",
    workspaceAbbr: "",
    accentColor: null,
  });

  const targetKey = useRef<string | null>(null);
  const ownedTargetRoute = useRef<string | null>(null);
  const loaderStartAt = useRef<number>(0);
  const settleTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearSettle = useCallback(() => {
    if (settleTimer.current) {
      clearTimeout(settleTimer.current);
      settleTimer.current = null;
    }
  }, []);

  // Cancel any pending settle timer and clear only this departing hook's transition target on unmount.
  useEffect(() => {
    return () => {
      clearSettle();
      const departingTarget = ownedTargetRoute.current;
      if (departingTarget !== null) {
        const navStore = useNavigationStore.getState();
        if (navStore.transitionTargetRoute === departingTarget) {
          navStore.setTransitionTargetRoute(null);
        }
        ownedTargetRoute.current = null;
      }
    };
  }, [clearSettle]);

  const activeWorkspaceKey = activeWorkspace?.workspaceKey;
  const isLoaderShowing = enabled && loaderState.show;
  useEffect(() => {
    if (!isLoaderShowing) return;
    if (isWorkspaceLoading) return;
    if (!targetKey.current) return;
    if (activeWorkspaceKey !== targetKey.current) return;

    const transitionTargetRoute = useNavigationStore.getState().transitionTargetRoute;
    if (transitionTargetRoute) {
      ownedTargetRoute.current = transitionTargetRoute;
      const normPathname = pathname.toLowerCase().replace(/\/+$/, "");
      const normTarget = transitionTargetRoute.toLowerCase().replace(/\/+$/, "");

      if (normPathname !== normTarget && !normPathname.startsWith(normTarget + "/")) {
        appLogger.debug(
          `[useWorkspaceTransition] Pathname (${normPathname}) does not match target (${normTarget}) yet. Keeping loader visible.`,
        );
        return () => clearSettle();
      }

      useNavigationStore.getState().setTransitionTargetRoute(null);
      ownedTargetRoute.current = null;
    }

    const elapsed = Date.now() - loaderStartAt.current;
    const remaining = Math.max(0, MIN_VISIBLE_MS - elapsed);

    clearSettle();
    settleTimer.current = setTimeout(() => {
      setLoaderState((s) => ({ ...s, show: false }));
      targetKey.current = null;
      ownedTargetRoute.current = null;
    }, remaining + SETTLE_MS);

    return () => clearSettle();
  }, [isWorkspaceLoading, activeWorkspaceKey, pathname, isLoaderShowing, clearSettle]);

  useEffect(() => {
    if (!isLoaderShowing) return;

    const handleRoutingStop = () => {
      if (!isWorkspaceLoading) {
        const elapsed = Date.now() - loaderStartAt.current;
        const remaining = Math.max(0, MIN_VISIBLE_MS - elapsed);

        clearSettle();
        settleTimer.current = setTimeout(() => {
          useNavigationStore.getState().setTransitionTargetRoute(null);
          setLoaderState((s) => ({ ...s, show: false }));
          targetKey.current = null;
          ownedTargetRoute.current = null;
        }, remaining + SETTLE_MS);
      }
    };

    window.addEventListener("routing-progress-stop", handleRoutingStop);
    return () => {
      window.removeEventListener("routing-progress-stop", handleRoutingStop);
      clearSettle();
    };
  }, [isLoaderShowing, isWorkspaceLoading, clearSettle]);

  const SAFETY_TIMEOUT_MS = 3000;
  useEffect(() => {
    if (!isLoaderShowing) return;
    const timeout = setTimeout(() => {
      appLogger.warn(
        "[useWorkspaceTransition] Safety timeout reached (3000ms). Forcing loader dismissal.",
      );
      useNavigationStore.getState().setTransitionTargetRoute(null);
      setLoaderState((s) => ({ ...s, show: false }));
      targetKey.current = null;
      ownedTargetRoute.current = null;
    }, SAFETY_TIMEOUT_MS);
    return () => clearTimeout(timeout);
  }, [isLoaderShowing]);

  const showLoader = useCallback(
    (name: string, abbr: string, accent: string | null, key: string) => {
      clearSettle();
      targetKey.current = key;
      loaderStartAt.current = Date.now();
      setLoaderState({ show: true, workspaceName: name, workspaceAbbr: abbr, accentColor: accent });
    },
    [clearSettle],
  );

  const switchWorkspace = useCallback(
    (workspaceKey: string, switchOptions?: SetActiveWorkspaceOptions) => {
      const target = workspaceGroups.find((ws) => ws.workspaceKey === workspaceKey);
      const name = target?.workspaceNameEn || workspaceKey;
      const abbr = target?.abbreviation ?? workspaceKey.slice(0, 2).toUpperCase();
      const accent = target?.accentColor ?? null;

      showLoader(name, abbr, accent, workspaceKey);
      switchToModuleWorkspaceByKey(workspaceKey, switchOptions);
      ownedTargetRoute.current = useNavigationStore.getState().transitionTargetRoute;
    },
    [workspaceGroups, switchToModuleWorkspaceByKey, showLoader],
  );

  const goBackWorkspace = useCallback(() => {
    const adminWs = workspaceGroups
      .filter((ws) => ws.isAdminWorkspace)
      .sort((a, b) => a.workspaceSortOrder - b.workspaceSortOrder)[0];

    if (!adminWs) return;

    const name = adminWs.workspaceNameEn || adminWs.workspaceKey;
    const abbr = adminWs.abbreviation ?? "AD";
    const accent = adminWs.accentColor ?? null;
    const key = adminWs.workspaceKey;

    showLoader(name, abbr, accent, key);
    setActiveWorkspace(key, true);
    ownedTargetRoute.current = useNavigationStore.getState().transitionTargetRoute;
  }, [workspaceGroups, showLoader, setActiveWorkspace]);

  return {
    loaderState,
    switchWorkspace,
    goBackWorkspace,
  };
}
