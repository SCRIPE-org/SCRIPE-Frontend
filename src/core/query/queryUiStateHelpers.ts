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

const COLLECTION_ENVELOPE_KEYS = new Set<string>([
  "items",
  "pagination",
  "totalCount",
  "itemsCount",
  "page",
  "pageSize",
  "pagesCount",
  "hasNext",
  "hasPrevious",
]);

function isCollectionEnvelopeRecord(record: Record<string, unknown>): boolean {
  if (!("items" in record) || !Array.isArray(record.items)) {
    return false;
  }

  // Detail entities carry an entity `id` or non-envelope domain fields alongside an optional `items` list
  // (even when carrying nested pagination metadata) and must remain `ready` rather than `confirmed-empty`.
  if ("id" in record) {
    return false;
  }

  if (
    "pagination" in record &&
    typeof record.pagination === "object" &&
    record.pagination !== null
  ) {
    return true;
  }

  const keys = Object.keys(record);
  return keys.length > 0 && keys.every((key) => COLLECTION_ENVELOPE_KEYS.has(key));
}

/**
 * Default payload emptiness detector covering `null`/`undefined`, arrays, blank strings,
 * `Map`/`Set`, and `PaginatedResult` / collection envelopes (`{ items: [] }`, `{ items: [], totalCount: 0 }`)
 * without misclassifying single-entity detail records that carry an optional nested `items` sub-collection.
 */
export function defaultIsQueryPayloadEmpty(data: unknown): boolean {
  if (data === null || data === undefined) return true;
  if (Array.isArray(data)) return data.length === 0;
  if (typeof data === "string") return data.trim().length === 0;
  if (data instanceof Map || data instanceof Set) return data.size === 0;
  if (typeof data === "object") {
    const record = data as Record<string, unknown>;
    if (isCollectionEnvelopeRecord(record)) {
      return (record.items as unknown[]).length === 0;
    }
  }
  return false;
}

const SCOPE_METADATA_FIELDS = ["scopeKey", "tenantScope", "tenantId"] as const;

type ExtractedBuiltInScope =
  | { readonly status: "found"; readonly value: unknown }
  | { readonly status: "conflict" }
  | { readonly status: "none" };

function extractBuiltInQueryScope(queryKey: readonly unknown[]): ExtractedBuiltInScope {
  let hasScope = false;
  let resolvedScope: unknown;

  const recordScope = (candidate: unknown): boolean => {
    if (!hasScope) {
      hasScope = true;
      resolvedScope = candidate;
      return true;
    }
    return Object.is(resolvedScope, candidate);
  };

  for (let i = 0; i < queryKey.length; i++) {
    const segment = queryKey[i];
    if (segment === "__scope" || segment === "__tenant") {
      if (i < queryKey.length - 1) {
        if (!recordScope(queryKey[i + 1])) {
          return { status: "conflict" };
        }
        i += 1;
      }
      continue;
    }

    if (typeof segment === "object" && segment !== null && !Array.isArray(segment)) {
      const rec = segment as Record<string, unknown>;
      for (const field of SCOPE_METADATA_FIELDS) {
        if (field in rec && rec[field] !== undefined) {
          if (!recordScope(rec[field])) {
            return { status: "conflict" };
          }
        }
      }
    }
  }

  return hasScope ? { status: "found", value: resolvedScope } : { status: "none" };
}

/**
 * Checks whether a TanStack `queryKey` explicitly identifies `scopeKey` via a custom
 * extractor, explicit `__scope` / `__tenant` markers, or parameter-object scope metadata
 * (`scopeKey`, `tenantScope`, `tenantId`) with zero conflicting scope declarations.
 * Rejects coincidental bare positional strings to prevent shared resource/filter collisions.
 */
export function doesQueryKeyIdentifyScope(
  queryKey: readonly unknown[],
  scopeKey: string | null | undefined,
  extractScopeKey?: (key: readonly unknown[]) => unknown,
): boolean {
  if (scopeKey === undefined) {
    return false;
  }

  if (extractScopeKey) {
    return Object.is(extractScopeKey(queryKey), scopeKey);
  }

  const extracted = extractBuiltInQueryScope(queryKey);
  return extracted.status === "found" && Object.is(extracted.value, scopeKey);
}

/**
 * Scope-safe replacement for TanStack Query's unconditional `keepPreviousData`.
 * Retains `previousData` strictly when the previous query's extracted security scope
 * carries zero conflicting declarations and matches `currentScopeKey`; otherwise returns `undefined`.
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

    let previousScope: unknown;
    if (extractScopeKey) {
      previousScope = extractScopeKey(previousQuery.queryKey);
    } else {
      const extracted = extractBuiltInQueryScope(previousQuery.queryKey);
      if (extracted.status !== "found") {
        return undefined;
      }
      previousScope = extracted.value;
    }

    if (previousScope === null || previousScope === undefined) {
      return undefined;
    }

    return Object.is(previousScope, currentScopeKey) ? previousData : undefined;
  };
}
