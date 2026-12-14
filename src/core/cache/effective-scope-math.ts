/**
 * Pure 5-Plane Effective Query Scope Calculations & Fencing Helpers (`UX-DEC-04` / `FE-041`)
 *
 * Framework-free, SSR-safe deterministic helpers shared between client hooks
 * (`useEffectiveQueryScope`), `query-client.ts` context-isolation listeners, and unit tests.
 */
import type { Query } from "@tanstack/react-query";
import { getContextCacheEpoch } from "./context-epoch-fence";

/** Canonical 5-plane security tuple governing cache isolation. */
export interface EffectiveQueryScope {
  readonly tenantScope: string;
  readonly actorId: string | null;
  readonly orgScope: string | null;
  readonly permissionFingerprint: string;
  readonly isImpersonating: boolean;
}

/** Resolved hook snapshot returned by `useEffectiveQueryScope`. */
export interface EffectiveQueryScopeState {
  readonly scope: EffectiveQueryScope | null;
  readonly scopeKey: string;
  readonly tenantSegment: string;
  readonly isReady: boolean;
  readonly epoch: number;
}

/** Options controlling optional dimensions inside `useEffectiveQueryScope`. */
export interface EffectiveQueryScopeOptions {
  readonly orgScope?: string | null;
  readonly includePermissions?: boolean;
  readonly requireAuth?: boolean;
}

export const UNRESOLVED_SCOPE_SEGMENT = "__unresolved__";

type RoleInput = string | { roleId?: string; roleName?: string; roleCode?: string };
const roleToken = (r: RoleInput) =>
  typeof r === "string" ? r : r.roleCode || r.roleId || r.roleName || "";

/** Deterministic FNV-1a fingerprint of permissions, roles, and FLS restricted-field maps. */
export function computePermissionFingerprint(
  permissions?: readonly string[] | null,
  roles?: readonly RoleInput[] | null,
  restrictedFields?: Record<string, readonly string[]> | null,
): string {
  const permPart = permissions?.length ? [...permissions].sort().join(",") : "";
  const rolePart = roles?.length ? roles.map(roleToken).sort().join(",") : "";
  const resKeys = restrictedFields ? Object.keys(restrictedFields).sort() : [];
  const flsPart = resKeys
    .map((r) => `${r}:${[...(restrictedFields![r] ?? [])].sort().join(",")}`)
    .join(";");
  const serialized = `${permPart}|${rolePart}|${flsPart}`;
  if (serialized === "||") return "0";

  let hash = 0x811c9dc5;
  for (let i = 0; i < serialized.length; i += 1) {
    hash ^= serialized.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return hash.toString(36);
}

/** Formats an {@link EffectiveQueryScope} into a compact, collision-free string token. */
export function formatEffectiveScopeKey(scope: EffectiveQueryScope): string {
  return `t:${scope.tenantScope}|a:${scope.actorId ?? "anon"}|o:${scope.orgScope ?? "-"}|p:${scope.permissionFingerprint}|i:${scope.isImpersonating ? "1" : "0"}`;
}

/** Pure resolver enabling deterministic unit tests across auth and tenant resolution edges. */
export function resolveEffectiveQueryScope(input: {
  activeTenantId: string | null;
  isTenantContextLoading?: boolean;
  isPlatformContext?: boolean;
  hasTenantContextProvider?: boolean;
  isAuthenticated: boolean;
  hasHydrated: boolean;
  isAuthTransitioning?: boolean;
  actorId: string | null;
  permissionFingerprint?: string;
  isImpersonating?: boolean;
  orgScope?: string | null;
  requireAuth?: boolean;
}): EffectiveQueryScopeState {
  const epoch = getContextCacheEpoch();
  const normalizedOrgScope = input.orgScope?.trim() ? input.orgScope.trim() : null;
  const unresolved: EffectiveQueryScopeState = {
    scope: null,
    scopeKey: UNRESOLVED_SCOPE_SEGMENT,
    tenantSegment: UNRESOLVED_SCOPE_SEGMENT,
    isReady: false,
    epoch,
  };

  if (input.isAuthTransitioning || input.isTenantContextLoading) {
    return unresolved;
  }

  const buildReady = (tenantScope: string): EffectiveQueryScopeState => {
    const scope: EffectiveQueryScope = {
      tenantScope,
      actorId: input.actorId,
      orgScope: normalizedOrgScope,
      permissionFingerprint: input.permissionFingerprint ?? "0",
      isImpersonating: Boolean(input.isImpersonating),
    };
    return {
      scope,
      scopeKey: formatEffectiveScopeKey(scope),
      tenantSegment: scope.tenantScope,
      isReady: true,
      epoch,
    };
  };

  if (input.isAuthenticated) {
    if (!input.hasHydrated || !input.actorId) {
      return unresolved;
    }

    const canUsePlatform =
      input.activeTenantId === null &&
      (input.isPlatformContext === true || input.hasTenantContextProvider === false);

    if (input.activeTenantId === null && !canUsePlatform) {
      return unresolved;
    }

    return buildReady(input.activeTenantId ?? "platform");
  }

  if (input.requireAuth) {
    return unresolved;
  }

  if (input.activeTenantId) {
    return buildReady(input.activeTenantId);
  }

  if (!input.hasTenantContextProvider) {
    return buildReady("platform");
  }

  return unresolved;
}

/**
 * Scope-safe TanStack Query v5 `placeholderData` function.
 * Keeps previous page/filter data ONLY when `previousQuery.queryKey` belongs to the
 * exact same security scope segment (blocking cross-tenant/actor/role placeholder bleed).
 */
export function keepPreviousDataWithinScope<TData>(
  currentScopeToken: string,
): (
  previousData: TData | undefined,
  previousQuery: Query<TData, Error> | undefined,
) => TData | undefined {
  return (previousData, previousQuery) => {
    if (
      !currentScopeToken ||
      currentScopeToken === UNRESOLVED_SCOPE_SEGMENT ||
      !previousQuery ||
      !Array.isArray(previousQuery.queryKey)
    ) {
      return undefined;
    }

    const key = previousQuery.queryKey as readonly unknown[];
    for (let i = 0; i < key.length - 1; i += 1) {
      if ((key[i] === "__scope" || key[i] === "__tenant") && key[i + 1] === currentScopeToken) {
        return previousData;
      }
    }
    if (key.includes(currentScopeToken)) {
      return previousData;
    }
    return undefined;
  };
}
