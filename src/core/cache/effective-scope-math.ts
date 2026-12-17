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

const JWT_TENANT_CLAIM_KEYS = ["tenant_id", "tid", "tenantId"] as const;

/** Safely decodes the payload of a JWT access token without throwing on malformed input. */
export function decodeJwtPayloadSafe(
  token: string | null | undefined,
): Record<string, unknown> | null {
  if (!token) return null;
  const parts = token.split(".");
  if (parts.length !== 3 || !parts[1]) return null;
  try {
    const normalized = parts[1].replace(/-/g, "+").replace(/_/g, "/");
    const padded = normalized.padEnd(normalized.length + ((4 - (normalized.length % 4)) % 4), "=");
    const json =
      typeof atob === "function" ? atob(padded) : Buffer.from(padded, "base64").toString("utf8");
    const parsed = JSON.parse(json);
    return parsed && typeof parsed === "object" ? (parsed as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

/** Extracts the immutable raw tenant GUID claim (`tenant_id` / `tid` / `tenantId`) from a JWT. */
export function readJwtTenantClaim(token: string | null | undefined): string | null {
  const claims = decodeJwtPayloadSafe(token);
  if (!claims) return null;
  for (const key of JWT_TENANT_CLAIM_KEYS) {
    const raw = claims[key];
    if (typeof raw === "string" && raw.trim().length > 0) {
      return raw.trim().toLowerCase();
    }
  }
  return null;
}

/**
 * Resolves a stable home-tenant cache segment that does not rotate when `/auth/admin/principal`
 * refreshes re-encrypt `user.tenantId` with a fresh AES-GCM IV, while preserving drill-down
 * (`contextTenantId`) and genuine tenant-switch isolation.
 */
export function resolveStableTenantScopeSegment(input: {
  contextTenantId: string | null;
  userTenantId: string | null;
  jwtToken?: string | null;
  tenantCode?: string | null;
}): string | null {
  if (input.contextTenantId) {
    return input.contextTenantId;
  }
  if (!input.userTenantId) {
    return null;
  }
  const jwtTenantId = readJwtTenantClaim(input.jwtToken);
  if (jwtTenantId) {
    return jwtTenantId;
  }
  if (typeof input.tenantCode === "string" && input.tenantCode.trim().length > 0) {
    return input.tenantCode.trim().toLowerCase();
  }
  return input.userTenantId;
}

type RoleInput = string | { roleId?: string; roleName?: string; roleCode?: string };
const roleToken = (r: RoleInput) =>
  typeof r === "string" ? r : r.roleCode || r.roleId || r.roleName || "";

/** Safely extracts a boolean slice when tests mock `useAppStore` without honoring selectors. */
export function unwrapStoreSelectorBool(value: unknown, key: string): boolean {
  if (typeof value === "boolean") return value;
  if (value && typeof value === "object" && !Array.isArray(value)) {
    const raw = (value as Record<string, unknown>)[key];
    if (typeof raw === "boolean") return raw;
  }
  return false;
}

/** Safely extracts an array slice when tests mock `useAppStore` without honoring selectors. */
export function unwrapStoreSelectorArray<T>(value: unknown, key: string): readonly T[] {
  if (Array.isArray(value)) return value as readonly T[];
  if (value && typeof value === "object" && !Array.isArray(value)) {
    const raw = (value as Record<string, unknown>)[key];
    if (Array.isArray(raw)) return raw as readonly T[];
  }
  return [];
}

/**
 * Derives platform readiness from `useOptionalTenantContext()` using real `TenantContextType`
 * (`!isInTenantWorld && !currentTenant?.id`), honoring explicit `isPlatform` / `contextType`
 * fields only when explicitly supplied by mocked tests.
 */
export function deriveTenantContextPlatformInfo(ctx: unknown): {
  hasOptionalHook: boolean;
  contextType: string | null;
  isPlatform: boolean;
  isLoading: boolean;
} {
  if (!ctx || typeof ctx !== "object") {
    return { hasOptionalHook: false, contextType: null, isPlatform: false, isLoading: false };
  }
  const c = ctx as {
    currentTenant?: { id?: string | null } | null;
    isInTenantWorld?: boolean;
    contextType?: string | null;
    isPlatform?: boolean;
    isLoading?: boolean;
  };
  const isPlatform =
    typeof c.isPlatform === "boolean"
      ? c.isPlatform
      : typeof c.contextType === "string"
        ? c.contextType === "platform"
        : !c.isInTenantWorld && !c.currentTenant?.id;
  return {
    hasOptionalHook: true,
    contextType: typeof c.contextType === "string" ? c.contextType : isPlatform ? "platform" : null,
    isPlatform,
    isLoading: Boolean(c.isLoading),
  };
}

/** Safely extracts a record-of-string-arrays slice even if a test ignores Zustand selectors. */
export function unwrapStoreSelectorRecord(
  value: unknown,
  key: string,
): Record<string, readonly string[]> | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const obj = value as Record<string, unknown>;
  if (key in obj) {
    const nested = obj[key];
    return nested && typeof nested === "object" && !Array.isArray(nested)
      ? (nested as Record<string, readonly string[]>)
      : null;
  }
  if ("user" in obj || "isAuthenticated" in obj || "_hasHydrated" in obj) return null;
  return obj as Record<string, readonly string[]>;
}

/** Safely extracts actor ID (`username || email || id`) even if a test ignores Zustand selectors. */
export function unwrapStoreActorId(value: unknown): string | null {
  if (typeof value === "string") return value.trim() || null;
  if (value && typeof value === "object" && "user" in value) {
    const u = (value as { user?: { username?: unknown; email?: unknown; id?: unknown } | null })
      .user;
    if (typeof u?.username === "string" && u.username.trim()) return u.username.trim();
    if (typeof u?.email === "string" && u.email.trim()) return u.email.trim();
    if (typeof u?.id === "string" && u.id.trim()) return u.id.trim();
  }
  return null;
}

/** Deterministic FNV-1a fingerprint of permissions, roles, and FLS restricted-field maps. */
export function computePermissionFingerprint(
  permissions?: readonly string[] | null,
  roles?: readonly RoleInput[] | null,
  restrictedFields?: Record<string, readonly string[]> | null,
): string {
  const permPart =
    Array.isArray(permissions) && permissions.length ? [...permissions].sort().join(",") : "";
  const rolePart =
    Array.isArray(roles) && roles.length ? roles.map(roleToken).sort().join(",") : "";
  const resKeys =
    restrictedFields && typeof restrictedFields === "object" && !Array.isArray(restrictedFields)
      ? Object.keys(restrictedFields).sort()
      : [];
  const flsPart = resKeys
    .flatMap((r) => {
      const raw = (restrictedFields as Record<string, unknown>)[r];
      const arr = Array.isArray(raw) ? raw : raw instanceof Set ? Array.from(raw) : null;
      return arr !== null ? [`${r}:${[...arr].map(String).sort().join(",")}`] : [];
    })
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
