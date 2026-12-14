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

  if (
    "pagination" in record &&
    typeof record.pagination === "object" &&
    record.pagination !== null
  ) {
    return true;
  }

  // Detail entities carry an entity `id` or non-envelope domain fields alongside an optional `items` list
  // and must remain `ready` rather than being misclassified as `confirmed-empty`.
  if ("id" in record) {
    return false;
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

function findMarkerQueryScope(
  queryKey: readonly unknown[],
): { found: true; value: unknown } | { found: false } {
  for (let i = 0; i < queryKey.length - 1; i++) {
    const segment = queryKey[i];
    if (segment === "__scope" || segment === "__tenant") {
      return { found: true, value: queryKey[i + 1] };
    }
  }
  return { found: false };
}

/**
 * Checks whether a TanStack `queryKey` identifies the active security `scopeKey`
 * via explicit markers (`__scope` / `__tenant`), a custom extractor, or non-domain
 * key segments / parameter objects (`scopeKey`, `tenantScope`, `tenantId`).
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

  const marker = findMarkerQueryScope(queryKey);
  if (marker.found) {
    return Object.is(marker.value, scopeKey);
  }

  if (scopeKey === null) {
    return false;
  }

  return queryKey.some((segment, index) => {
    if (index === 0) {
      return false;
    }
    if (Object.is(segment, scopeKey)) {
      return true;
    }
    if (typeof segment === "object" && segment !== null && !Array.isArray(segment)) {
      const rec = segment as Record<string, unknown>;
      return (
        Object.is(rec.scopeKey, scopeKey) ||
        Object.is(rec.tenantScope, scopeKey) ||
        Object.is(rec.tenantId, scopeKey)
      );
    }
    return false;
  });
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

    const marker = extractScopeKey ? undefined : findMarkerQueryScope(previousQuery.queryKey);
    const previousScope = extractScopeKey
      ? extractScopeKey(previousQuery.queryKey)
      : marker?.found
        ? marker.value
        : undefined;

    if (previousScope === null || previousScope === undefined) {
      return undefined;
    }

    return Object.is(previousScope, currentScopeKey) ? previousData : undefined;
  };
}

const MAX_EQUIVALENCE_DEPTH = 12;

function areSetsEquivalent(
  left: Set<unknown>,
  right: Set<unknown>,
  depth: number,
  seen: WeakMap<object, WeakSet<object>>,
): boolean {
  if (left.size !== right.size) return false;
  const remaining = Array.from(right);
  for (const item of left) {
    const idx = remaining.findIndex((c) => areQueryValuesEquivalent(item, c, depth + 1, seen));
    if (idx === -1) return false;
    remaining.splice(idx, 1);
  }
  return true;
}

function areMapsEquivalent(
  left: Map<unknown, unknown>,
  right: Map<unknown, unknown>,
  depth: number,
  seen: WeakMap<object, WeakSet<object>>,
): boolean {
  if (left.size !== right.size) return false;
  for (const [key, val] of left.entries()) {
    if (!right.has(key) || !areQueryValuesEquivalent(val, right.get(key), depth + 1, seen)) {
      return false;
    }
  }
  return true;
}

/**
 * Bounded, cycle-safe equivalence check distinguishing genuine same-scope payload changes
 * from freshly allocated inline mock literals (preventing render loops when timestamps are absent).
 */
export function areQueryValuesEquivalent(
  left: unknown,
  right: unknown,
  depth = 0,
  seen: WeakMap<object, WeakSet<object>> = new WeakMap(),
): boolean {
  if (Object.is(left, right)) return true;
  if (left === null || right === null || typeof left !== "object" || typeof right !== "object") {
    return false;
  }
  if (depth >= MAX_EQUIVALENCE_DEPTH) return false;

  let visitedRight = seen.get(left);
  if (visitedRight?.has(right)) return true;
  if (!visitedRight) {
    visitedRight = new WeakSet<object>();
    seen.set(left, visitedRight);
  }
  visitedRight.add(right);

  if (left instanceof Date || right instanceof Date) {
    return (
      left instanceof Date && right instanceof Date && Object.is(left.getTime(), right.getTime())
    );
  }
  if (Array.isArray(left) || Array.isArray(right)) {
    return (
      Array.isArray(left) &&
      Array.isArray(right) &&
      left.length === right.length &&
      left.every((item, idx) => areQueryValuesEquivalent(item, right[idx], depth + 1, seen))
    );
  }
  if (left instanceof Map || right instanceof Map) {
    return (
      left instanceof Map && right instanceof Map && areMapsEquivalent(left, right, depth, seen)
    );
  }
  if (left instanceof Set || right instanceof Set) {
    return (
      left instanceof Set && right instanceof Set && areSetsEquivalent(left, right, depth, seen)
    );
  }
  if (left instanceof Error || right instanceof Error) {
    if (!(left instanceof Error) || !(right instanceof Error)) return false;
    if (left.name !== right.name || left.message !== right.message) return false;
  }

  const leftRec = left as Record<string, unknown>;
  const rightRec = right as Record<string, unknown>;
  const leftKeys = Object.keys(leftRec);
  const rightKeys = Object.keys(rightRec);
  return (
    leftKeys.length === rightKeys.length &&
    leftKeys.every(
      (key) =>
        Object.prototype.hasOwnProperty.call(rightRec, key) &&
        areQueryValuesEquivalent(leftRec[key], rightRec[key], depth + 1, seen),
    )
  );
}
