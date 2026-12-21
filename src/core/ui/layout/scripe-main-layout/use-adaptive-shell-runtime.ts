"use client";

/**
 * Safe runtime context bridges for {@link ScripeMainLayout} (`SCRIPE-823` / `SCRIPE-836`).
 *
 * Ensures `ScripeMainLayout` binds 100% to live SCRIPE providers (`WorkspaceProvider`,
 * `PermissionProvider`, `QueryClientProvider`, `useWorkspaceTransition`) in production and
 * full integration suites, while degrading cleanly without throwing when mounted inside
 * minimal isolated host tests (e.g., `DashboardLayout.test.tsx`).
 */

import { useContext } from "react";
import { QueryClientContext, type QueryClient } from "@tanstack/react-query";
import { useWorkspace } from "@core/providers/workspace-provider";
import { usePermissions } from "@core/providers/permission-provider";
import {
  useWorkspaceTransition,
  type WorkspaceLoaderState,
} from "@core/ui/layout/shared/use-workspace-transition";
import type { SetActiveWorkspaceOptions } from "@core/providers/hooks/useWorkspaceActions";

export type OptionalWorkspaceContext = ReturnType<typeof useWorkspace> | null;
export type OptionalPermissionContext = ReturnType<typeof usePermissions> | null;

const EMPTY_LOADER_STATE: WorkspaceLoaderState = {
  show: false,
  workspaceName: "",
  workspaceAbbr: "",
  accentColor: null,
};

/**
 * Reads `WorkspaceProvider` context safely. `useWorkspace()` invokes a single unconditional
 * `useContext(WorkspaceContext)` call before throwing if the provider is absent, preserving
 * deterministic hook order across renders.
 */
export function useOptionalWorkspace(): OptionalWorkspaceContext {
  try {
    return useWorkspace();
  } catch {
    return null;
  }
}

/**
 * Reads `PermissionProvider` context safely without breaking hook call order.
 */
export function useOptionalPermissions(): OptionalPermissionContext {
  try {
    return usePermissions();
  } catch {
    return null;
  }
}

/** Reads `QueryClient` if `QueryClientProvider` is mounted above the shell. */
export function useOptionalQueryClient(): QueryClient | undefined {
  return useContext(QueryClientContext);
}

/**
 * Bridge wrapper mounted ONLY when `WorkspaceProvider` is present so `useWorkspaceTransition`
 * runs against live providers without failing in minimal isolated host harnesses.
 */
export interface AdaptiveTransitionBridgeValue {
  loaderState: WorkspaceLoaderState;
  switchWorkspace: (key: string, options?: SetActiveWorkspaceOptions) => void;
  goBackWorkspace: () => void;
}

export const NOOP_TRANSITION_BRIDGE: AdaptiveTransitionBridgeValue = {
  loaderState: EMPTY_LOADER_STATE,
  switchWorkspace: () => {},
  goBackWorkspace: () => {},
};

export function useLiveWorkspaceTransitionBridge(): AdaptiveTransitionBridgeValue {
  return useWorkspaceTransition();
}
