/**
 * Domain models and safe URL/path helpers for per-key unlocked endpoint discovery.
 */
import { isApiKeyEnvironment } from "./ApiKeyMetadata";

export const API_KEY_DEFAULT_WHOAMI_PATH = "/api/v1/integrations/connect/whoami";
export const API_KEY_DEFAULT_OPENAPI_PATH = "/swagger/v1/swagger.json";

export interface ApiKeyUnlockedEndpoint {
  readonly method: string;
  readonly path: string;
  readonly module: string;
  readonly requiredScope: string | null;
  readonly summary: string;
}

export interface ApiKeyErrorReferenceEntry {
  readonly status: number;
  readonly code: string;
  readonly meaning: string;
}

export interface ApiKeyUnlockedEndpoints {
  readonly canonicalApiBaseUrl: string;
  readonly whoamiPath: string;
  readonly openApiSpecPath: string | null;
  readonly isScopesRestricted: boolean;
  readonly totalUnlockedCount: number;
  readonly endpoints: readonly ApiKeyUnlockedEndpoint[];
  readonly errorReference: readonly ApiKeyErrorReferenceEntry[];
}

export const API_KEY_DEFAULT_ERROR_REFERENCE: readonly ApiKeyErrorReferenceEntry[] = [
  {
    status: 401,
    code: "ApiKey.Unauthorized",
    meaning: "Missing, invalid, expired, or revoked X-API-Key header.",
  },
  {
    status: 403,
    code: "ApiKey.EnvironmentOrScopeForbidden",
    meaning: "Key environment mismatch or missing required scope.",
  },
  {
    status: 429,
    code: "RateLimit.Exceeded",
    meaning: "Per-minute rate limit or monthly quota exceeded; inspect Retry-After.",
  },
  {
    status: 503,
    code: "Service.Unavailable",
    meaning: "Transient backend unavailability; retry with bounded backoff.",
  },
];

/** Normalizes a root-relative API path, rejecting protocol-relative, traversal, or control chars. */
export function resolveSafeApiRelativePath(
  raw: string | null | undefined,
  fallback: string,
): string {
  const trimmed = raw?.trim();
  if (!trimmed) return fallback;
  if (
    !trimmed.startsWith("/") ||
    trimmed.startsWith("//") ||
    trimmed.includes("..") ||
    trimmed.includes("\\") ||
    /[\s\r\n?#]/.test(trimmed)
  ) {
    return fallback;
  }
  return trimmed;
}

export const API_KEY_FALLBACK_BASE_URL = "https://api.your-scripe-host.example/api";

/** Resolves a safe HTTPS API base URL stripped of userinfo, query, and hash. */
export function resolveSafeApiBaseUrl(raw?: string | null): string {
  const trimmed = raw?.trim();
  if (!trimmed) return API_KEY_FALLBACK_BASE_URL;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "https:" || parsed.username || parsed.password) {
      return API_KEY_FALLBACK_BASE_URL;
    }
    const cleanPath = parsed.pathname.replace(/\/+$/, "");
    return `${parsed.origin}${cleanPath || "/api"}`;
  } catch {
    return API_KEY_FALLBACK_BASE_URL;
  }
}

/** Builds the full HTTPS `whoami` target URL without duplicating `/api` prefixes. */
export function buildApiKeyTargetUrl(baseUrl?: string | null, whoamiPath?: string | null): string {
  const safeBase = resolveSafeApiBaseUrl(baseUrl);
  const safePath = resolveSafeApiRelativePath(whoamiPath, API_KEY_DEFAULT_WHOAMI_PATH);
  return `${new URL(safeBase).origin}${safePath}`;
}

export { isApiKeyEnvironment };
