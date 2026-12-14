/**
 * Pure Helper Predicates & Scope-Safe Placeholder Utility (`UX-DEC-02`)
 *
 * Isolates HTTP 403 refusal classification, default emptiness detection, and
 * same-scope `keepPreviousDataWithinScope` guards used by {@link resolveQueryUiState}.
 */

import { ERROR_CODES } from "@core/common/error-handler";

const FORBIDDEN_ERROR_CODES = new Set<string>([
  ERROR_CODES.AUTH_FORBIDDEN,
  ERROR_CODES.TENANT_ISOLATION_VIOLATION,
  "FORBIDDEN",
  "PERMISSION_DENIED",
  "Identity.PermissionDenied",
]);

function readRecordProp(value: unknown, key: string): unknown {
  if (typeof value !== "object" || value === null) return undefined;
  return (value as Record<string, unknown>)[key];
}

function hasForbiddenStatusOrCode(candidate: unknown, depth: number): boolean {
  if (typeof candidate !== "object" || candidate === null || depth > 2) {
    return false;
  }

  const status = readRecordProp(candidate, "status");
  const statusCode = readRecordProp(candidate, "statusCode");
  if (status === 403 || statusCode === 403) {
    return true;
  }

  for (const codeKey of ["code", "errorCode", "error"]) {
    const rawCode = readRecordProp(candidate, codeKey);
    if (typeof rawCode === "string" && FORBIDDEN_ERROR_CODES.has(rawCode)) {
      return true;
    }
  }

  const response = readRecordProp(candidate, "response");
  if (readRecordProp(response, "status") === 403) {
    return true;
  }

  const details = readRecordProp(candidate, "details");
  if (hasForbiddenStatusOrCode(details, depth + 1)) {
    return true;
  }

  const cause = readRecordProp(candidate, "cause");
  return cause !== undefined && hasForbiddenStatusOrCode(cause, depth + 1);
}

/**
 * Identifies whether a query failure represents an authoritative HTTP 403 / RBAC /
 * tenant-isolation refusal (matching `ApiService` rejection wrappers and axios errors).
 * Deliberately excludes 401 session-expiry errors and generic network/validation failures.
 */
export function isQueryForbiddenError(error: unknown): boolean {
  return hasForbiddenStatusOrCode(error, 0);
}

/**
 * Default payload emptiness detector covering `null`/`undefined`, arrays, blank strings,
 * `Map`/`Set`, and `PaginatedResult` wrappers (`{ items: [] }`) without misclassifying
 * single-entity detail records that carry an optional nested `items` sub-collection.
 */
export function defaultIsQueryPayloadEmpty(data: unknown): boolean {
  if (data === null || data === undefined) return true;
  if (Array.isArray(data)) return data.length === 0;
  if (typeof data === "string") return data.trim().length === 0;
  if (data instanceof Map || data instanceof Set) return data.size === 0;
  if (typeof data === "object") {
    const record = data as Record<string, unknown>;
    if ("items" in record && Array.isArray(record.items)) {
      const keyCount = Object.keys(record).length;
      if ("pagination" in record || keyCount <= 2) {
        return record.items.length === 0;
      }
    }
  }
  return false;
}

function extractMarkerQueryScope(queryKey: readonly unknown[]): unknown {
  for (let i = 0; i < queryKey.length - 1; i++) {
    const segment = queryKey[i];
    if (segment === "__scope" || segment === "__tenant") {
      return queryKey[i + 1];
    }
  }
  return undefined;
}

/**
 * Scope-safe replacement for TanStack Query's unconditional `keepPreviousData`.
 * Retains `previousData` strictly when the previous query's extracted security scope
 * matches `currentScopeKey`; otherwise fails closed and returns `undefined`.
 */
export function keepPreviousDataWithinScope<TData, TScope = string | null>(
  currentScopeKey: TScope,
  extractScopeKey?: (queryKey: readonly unknown[]) => unknown,
): (
  previousData: TData | undefined,
  previousQuery?: { readonly queryKey?: readonly unknown[] },
) => TData | undefined {
  return (previousData, previousQuery) => {
    if (
      previousData === undefined ||
      currentScopeKey === null ||
      currentScopeKey === undefined ||
      !previousQuery?.queryKey
    ) {
      return undefined;
    }

    const previousScope = extractScopeKey
      ? extractScopeKey(previousQuery.queryKey)
      : extractMarkerQueryScope(previousQuery.queryKey);

    if (previousScope === null || previousScope === undefined) {
      return undefined;
    }

    return Object.is(previousScope, currentScopeKey) ? previousData : undefined;
  };
}
