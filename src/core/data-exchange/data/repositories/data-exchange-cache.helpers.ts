import { STORAGE_KEYS } from "@core/config/storage-keys";
import { useAppStore } from "@core/store/useAppStore";
import type { DataExchangeArtifactKind, DataExchangeEntitySummaryDto } from "../../domain/types";

export const POSITIVE_CACHE_TTL_MS = 30_000;
export const NEGATIVE_CACHE_TTL_MS = 30_000;

/**
 * Extracts an HTTP numeric status code from common API/Axios/Fetch error envelopes.
 */
export function extractHttpStatus(error: unknown): number | undefined {
  if (!error || typeof error !== "object") return undefined;
  const err = error as Record<string, unknown>;
  if (typeof err.status === "number") return err.status;
  if (typeof err.statusCode === "number") return err.statusCode;
  const response = err.response as Record<string, unknown> | undefined;
  if (response && typeof response.status === "number") return response.status;
  const details = err.details as Record<string, unknown> | undefined;
  if (details && typeof details.statusCode === "number") return details.statusCode;
  if (details && typeof details.status === "number") return details.status;
  return undefined;
}

/**
 * Resolves the file extension for downloaded Data Exchange artifact blobs.
 */
export function resolveArtifactExtension(
  blob: Blob,
  artifactKind: DataExchangeArtifactKind,
): string {
  if (artifactKind === "rejected") return "xlsx";
  const mime = (blob?.type || "").toLowerCase();
  if (mime.includes("tab-separated-values") || mime.includes("tsv")) return "tsv";
  if (mime.includes("csv")) return "csv";
  return "xlsx";
}

function computeAuthScopeSuffix(
  state: ReturnType<typeof useAppStore.getState> | undefined,
): string {
  let isImpersonating = false;
  if (typeof window !== "undefined") {
    try {
      isImpersonating = sessionStorage.getItem(STORAGE_KEYS.IMPERSONATING) === "true";
    } catch {
      isImpersonating = false;
    }
  }
  if (!state?.isAuthenticated && !isImpersonating) return "";

  const perms = Array.isArray(state?.permissions) ? [...state.permissions].sort().join(",") : "";
  const fls =
    state?.restrictedFields && typeof state.restrictedFields === "object"
      ? Object.entries(state.restrictedFields)
          .sort(([a], [b]) => a.localeCompare(b))
          .map(([k, v]) => `${k}=${Array.isArray(v) ? [...v].sort().join("|") : ""}`)
          .join(";")
      : "";
  const payload = `${perms}#${fls}`;
  let hash = 2166136261;
  for (let i = 0; i < payload.length; i += 1) {
    hash ^= payload.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return `:${isImpersonating ? "imp1" : "imp0"}:${(hash >>> 0).toString(36)}`;
}

/**
 * Resolves the tenant + actor + auth-capability cache partition key for Data Exchange repository caching.
 */
export function resolveDataExchangeContextKey(contextKeyProvider?: () => string): string {
  let state: ReturnType<typeof useAppStore.getState> | undefined;
  try {
    state = useAppStore?.getState?.();
  } catch {
    state = undefined;
  }
  const authSuffix = computeAuthScopeSuffix(state);

  let baseKey: string | null = null;
  if (contextKeyProvider) {
    try {
      const provided = contextKeyProvider();
      if (provided) baseKey = provided;
    } catch {
      // Fall back cleanly
    }
  }

  if (!baseKey) {
    try {
      let sessionTenant: string | null = null;
      if (typeof window !== "undefined") {
        try {
          const raw = sessionStorage.getItem(STORAGE_KEYS.tenant_context);
          if (raw) {
            const parsed = JSON.parse(raw) as { id?: unknown } | null;
            if (typeof parsed?.id === "string" && parsed.id.trim().length > 0) {
              sessionTenant = parsed.id;
            }
          }
        } catch {
          sessionTenant = null;
        }
      }
      const tenant =
        sessionTenant ??
        state?.user?.tenantId ??
        (state?.user === undefined ? state?.tenantCode : null) ??
        "platform";
      baseKey = `${tenant}:${state?.user?.id ?? "anon"}`;
    } catch {
      return `default${authSuffix}`;
    }
  }

  return `${baseKey}${authSuffix}`;
}

/**
 * Checks warm full/slim entity caches and negative 403/400 error caches.
 */
export function lookupEntitiesCacheOrThrow(
  entitiesCache: Map<string, { data: DataExchangeEntitySummaryDto[]; expiresAt: number }>,
  entitiesErrorCache: Map<string, { error: unknown; expiresAt: number }>,
  fullKey: string,
  effectiveKey: string,
  includeQuotas: boolean,
): DataExchangeEntitySummaryDto[] | null {
  const now = Date.now();
  if (!includeQuotas) {
    const warmFull = entitiesCache.get(fullKey);
    if (warmFull && warmFull.expiresAt > now) return warmFull.data;
  }
  const cached = entitiesCache.get(effectiveKey);
  if (cached && cached.expiresAt > now) return cached.data;
  const directError = entitiesErrorCache.get(effectiveKey);
  const fallbackError =
    !directError && !includeQuotas ? entitiesErrorCache.get(fullKey) : undefined;
  const cachedError = directError ?? fallbackError;
  if (cachedError && cachedError.expiresAt > now) {
    throw cachedError.error;
  }
  if (directError) {
    entitiesErrorCache.delete(effectiveKey);
  }
  if (fallbackError) {
    entitiesErrorCache.delete(fullKey);
  }
  return null;
}
