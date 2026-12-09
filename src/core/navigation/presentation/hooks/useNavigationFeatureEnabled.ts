"use client";

import { useAppStore } from "@core/store/useAppStore";
import { useNavigationStore } from "../../store/useNavigationStore";
import {
  resolveNavigationFeatureAvailability,
  type NavigationFeatureCheckOptions,
} from "../../domain/utils/module-capabilities";

/**
 * Reactively checks whether a modular feature/workspace is enabled for the active
 * tenant/session based on hydrated navigation descriptors and workspace groups.
 */
export function useNavigationFeatureEnabled(options: NavigationFeatureCheckOptions): boolean {
  const routesLoaded = useNavigationStore((state) => state.routesLoaded);
  const workspaceGroups = useNavigationStore((state) => state.workspaceGroups);
  const routeDescriptors = useNavigationStore((state) => state.routeDescriptors);
  const isAuthenticated = useAppStore((state) => state.isAuthenticated);

  return resolveNavigationFeatureAvailability(
    {
      routesLoaded,
      workspaceGroups,
      routeDescriptors,
      isAuthenticated,
    },
    options,
  );
}
