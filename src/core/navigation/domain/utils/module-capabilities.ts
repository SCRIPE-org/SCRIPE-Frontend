import type { AuthorizedRouteDescriptor } from "../interfaces/INavigationRepository";
import type { WorkspaceGroup } from "../entities/WorkspaceGroup";

export interface NavigationFeatureCheckOptions {
  /** Workspace key emitted by the owning `IModuleMenuProvider` (e.g., `"venue"`, `"finance"`). */
  workspaceKey: string;
  /** Feature flag key evaluated by `MenuAccessEvaluator` (e.g., `"Venue.Enabled"`). */
  featureFlag: string;
  /** Route prefixes owned by the capability, used to inspect route descriptors accurately. */
  routePrefixes?: readonly string[];
  /**
   * Value to return when navigation has not hydrated yet (`routesLoaded === false`)
   * and no authenticated session is currently active (e.g., isolated unit test harnesses).
   */
  fallbackWhenUnloadedAndUnauthenticated?: boolean;
}

export interface NavigationFeatureSnapshot {
  routesLoaded: boolean;
  workspaceGroups: readonly WorkspaceGroup[];
  routeDescriptors: ReadonlyMap<string, AuthorizedRouteDescriptor>;
  isAuthenticated?: boolean;
}

function normalizePrefix(path: string): string {
  return path.trim().toLowerCase();
}

/**
 * Resolves whether a modular feature/workspace is enabled in the loaded backend navigation graph.
 * Fails closed (`false`) whenever navigation explicitly marks the feature disabled (`feature_disabled`
 * or `SubscriptionRequired`), or when loaded navigation omits the workspace/routes for the caller.
 */
export function resolveNavigationFeatureAvailability(
  snapshot: NavigationFeatureSnapshot,
  options: NavigationFeatureCheckOptions,
): boolean {
  if (!snapshot.routesLoaded) {
    if (snapshot.isAuthenticated) {
      return false;
    }
    return options.fallbackWhenUnloadedAndUnauthenticated ?? false;
  }

  const normalizedWsKey = options.workspaceKey.trim().toLowerCase();
  const normalizedFlag = options.featureFlag.trim().toLowerCase();
  const prefixes = (options.routePrefixes ?? []).map(normalizePrefix).filter(Boolean);

  let hasExplicitAuthorizedDescriptor = false;

  for (const descriptor of snapshot.routeDescriptors.values()) {
    const descWs = descriptor.workspaceKey?.trim().toLowerCase() ?? "";
    const descFlag = descriptor.requiredFeature?.trim().toLowerCase() ?? "";
    const descRoute = descriptor.route.trim().toLowerCase();
    const matchesPrefix = prefixes.some(
      (prefix) => descRoute === prefix || descRoute.startsWith(`${prefix}/`),
    );

    const matchesFeature = descFlag
      ? descFlag === normalizedFlag
      : descWs === normalizedWsKey || matchesPrefix;

    if (!matchesFeature) {
      continue;
    }

    if (descriptor.accessState === "feature_disabled") {
      return false;
    }

    if (descriptor.accessState === "authorized") {
      hasExplicitAuthorizedDescriptor = true;
    }
  }

  const workspace = snapshot.workspaceGroups.find(
    (group) => group.workspaceKey.trim().toLowerCase() === normalizedWsKey,
  );
  if (workspace) {
    if (workspace.isLocked && workspace.lockReason === "SubscriptionRequired") {
      return false;
    }
    if (!workspace.isLocked) {
      return true;
    }
  }

  return hasExplicitAuthorizedDescriptor;
}
