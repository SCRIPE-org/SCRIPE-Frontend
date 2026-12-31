/**
 * Closed API Key flagship metadata allowlists, environment helpers, and origin validators.
 *
 * Mirrors the locked backend allowlists so UI selections and live validation match
 * server-side enforcement without exposing arbitrary CSS, SVG, or URL inputs.
 */

export const API_KEY_ENVIRONMENTS = ["Production", "Staging", "Development"] as const;
export type ApiKeyEnvironment = (typeof API_KEY_ENVIRONMENTS)[number];

export const API_KEY_USE_CASES = [
  "system_integration",
  "mobile_app",
  "analytics",
  "automation",
  "connector",
  "testing",
  "custom",
] as const;
export type ApiKeyUseCase = (typeof API_KEY_USE_CASES)[number];

export const API_KEY_ICON_KEYS = [
  "server",
  "smartphone",
  "bar-chart-3",
  "zap",
  "plug",
  "flask-conical",
  "key-round",
  "shield",
  "globe",
  "database",
  "webhook",
  "code-2",
  "cpu",
  "layers",
] as const;
export type ApiKeyIconKey = (typeof API_KEY_ICON_KEYS)[number];

export const API_KEY_ICON_COLORS = [
  "lime",
  "sky",
  "violet",
  "amber",
  "emerald",
  "rose",
  "slate",
] as const;
export type ApiKeyIconColor = (typeof API_KEY_ICON_COLORS)[number];

export const API_KEY_SCOPE_PRESETS = ["read_only", "standard", "integrations", "custom"] as const;
export type ApiKeyScopePreset = (typeof API_KEY_SCOPE_PRESETS)[number];

export const API_KEY_RATE_LIMIT_PROFILE_IDS = [
  "conservative",
  "standard",
  "high_volume",
  "platform_default",
  "custom",
] as const;
export type ApiKeyRateLimitProfileId = (typeof API_KEY_RATE_LIMIT_PROFILE_IDS)[number];

export interface ApiKeyRateLimitProfile {
  readonly id: ApiKeyRateLimitProfileId;
  readonly requestsPerMinute: number | null;
}

export const API_KEY_RATE_LIMIT_PROFILES: readonly ApiKeyRateLimitProfile[] = [
  { id: "conservative", requestsPerMinute: 60 },
  { id: "standard", requestsPerMinute: 300 },
  { id: "high_volume", requestsPerMinute: 1000 },
  { id: "platform_default", requestsPerMinute: null },
  { id: "custom", requestsPerMinute: null },
] as const;

export interface ApiKeyUseCaseDefault {
  readonly iconKey: ApiKeyIconKey;
  readonly iconColor: ApiKeyIconColor;
  readonly recommendedPreset: ApiKeyScopePreset;
  readonly recommendedRateLimit: number | null;
}

export const API_KEY_USE_CASE_DEFAULTS: Record<ApiKeyUseCase, ApiKeyUseCaseDefault> = {
  system_integration: {
    iconKey: "layers",
    iconColor: "sky",
    recommendedPreset: "standard",
    recommendedRateLimit: 300,
  },
  automation: {
    iconKey: "zap",
    iconColor: "lime",
    recommendedPreset: "standard",
    recommendedRateLimit: 300,
  },
  mobile_app: {
    iconKey: "smartphone",
    iconColor: "emerald",
    recommendedPreset: "read_only",
    recommendedRateLimit: 300,
  },
  analytics: {
    iconKey: "bar-chart-3",
    iconColor: "amber",
    recommendedPreset: "read_only",
    recommendedRateLimit: 1000,
  },
  connector: {
    iconKey: "plug",
    iconColor: "violet",
    recommendedPreset: "integrations",
    recommendedRateLimit: 300,
  },
  testing: {
    iconKey: "flask-conical",
    iconColor: "slate",
    recommendedPreset: "read_only",
    recommendedRateLimit: 60,
  },
  custom: {
    iconKey: "key-round",
    iconColor: "slate",
    recommendedPreset: "custom",
    recommendedRateLimit: null,
  },
};

export const API_KEY_ALLOWED_ORIGINS_MAX_ENTRIES = 50;
export const API_KEY_ALLOWED_ORIGINS_MAX_LENGTH = 2000;

export const API_KEY_ENVIRONMENT_PREFIX: Record<ApiKeyEnvironment, string> = {
  Production: "sc_live_",
  Staging: "sc_stage_",
  Development: "sc_dev_",
};

const ENVIRONMENT_SET: ReadonlySet<string> = new Set(API_KEY_ENVIRONMENTS);
const USE_CASE_SET: ReadonlySet<string> = new Set(API_KEY_USE_CASES);
const ICON_KEY_SET: ReadonlySet<string> = new Set(API_KEY_ICON_KEYS);
const ICON_COLOR_SET: ReadonlySet<string> = new Set(API_KEY_ICON_COLORS);

export function isApiKeyEnvironment(value: unknown): value is ApiKeyEnvironment {
  return typeof value === "string" && ENVIRONMENT_SET.has(value);
}

export function isApiKeyUseCase(value: unknown): value is ApiKeyUseCase {
  return typeof value === "string" && USE_CASE_SET.has(value);
}

export function isApiKeyIconKey(value: unknown): value is ApiKeyIconKey {
  return typeof value === "string" && ICON_KEY_SET.has(value);
}

export function isApiKeyIconColor(value: unknown): value is ApiKeyIconColor {
  return typeof value === "string" && ICON_COLOR_SET.has(value);
}

/**
 * Formats the public key prefix for display without ever accepting or exposing a full secret.
 * Legacy rows without an explicit prefix marker keep their stored public prefix verbatim.
 */
export function formatApiKeyDisplayPrefix(prefix: string, environment?: ApiKeyEnvironment): string {
  const trimmed = prefix.trim();
  if (!trimmed) return "";
  if (
    trimmed.startsWith("sc_live_") ||
    trimmed.startsWith("sc_stage_") ||
    trimmed.startsWith("sc_dev_")
  ) {
    return trimmed;
  }
  const envPrefix = environment ? API_KEY_ENVIRONMENT_PREFIX[environment] : "";
  return envPrefix ? `${envPrefix}${trimmed}` : trimmed;
}

/**
 * Display-only compact key prefix (e.g. `sc_live…9c4e`) for dense table columns.
 * Callers must pass the full `formatApiKeyDisplayPrefix(...)` value to copy targets.
 */
export function formatCompactApiKeyPrefix(prefix: string, environment?: ApiKeyEnvironment): string {
  const full = formatApiKeyDisplayPrefix(prefix, environment);
  if (full.length <= 11) return full;
  const envMatch = full.match(/^(sc_(?:live|stage|dev))_/);
  const head = envMatch ? envMatch[1] : full.slice(0, 6);
  const tail = full.slice(-4);
  return `${head}…${tail}`;
}

export function resolveRateLimitProfileId(
  rateLimitPerMinute: number | null | undefined,
): ApiKeyRateLimitProfileId {
  if (rateLimitPerMinute == null) return "platform_default";
  if (rateLimitPerMinute === 60) return "conservative";
  if (rateLimitPerMinute === 300) return "standard";
  if (rateLimitPerMinute === 1000) return "high_volume";
  return "custom";
}

export function resolveApiKeyOwnerInitials(displayName?: string | null): string {
  const trimmed = displayName?.trim() ?? "";
  if (!trimmed) return "";
  const parts = trimmed.split(/\s+/).filter(Boolean);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] ?? ""}${parts[parts.length - 1][0] ?? ""}`.toUpperCase();
}

export type AllowedOriginErrorCode =
  | "originInvalid"
  | "originHttpsRequired"
  | "originWildcardForbidden"
  | "originPathForbidden"
  | "originUserInfoForbidden"
  | "originDuplicate"
  | "originMaxCount"
  | "originLength";

export type AllowedOriginValidationResult =
  | { ok: true; origin: string }
  | { ok: false; code: AllowedOriginErrorCode };

/**
 * Validates and canonicalizes a single browser Origin against the key's environment policy.
 * Production & Staging require `https://`; Development also permits `http://localhost[:port]`
 * and `http://127.0.0.1[:port]`. Paths, queries, fragments, wildcards, userinfo, `null`,
 * and IPv6 zone IDs are strictly rejected.
 */
export function validateAllowedOrigin(
  rawOrigin: string,
  environment: ApiKeyEnvironment = "Production",
): AllowedOriginValidationResult {
  const trimmed = rawOrigin.trim();
  if (!trimmed || trimmed.toLowerCase() === "null") {
    return { ok: false, code: "originInvalid" };
  }
  if (trimmed.includes("*")) {
    return { ok: false, code: "originWildcardForbidden" };
  }
  if (/\s/.test(trimmed) || trimmed.includes("%")) {
    return { ok: false, code: "originInvalid" };
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return { ok: false, code: "originInvalid" };
  }

  if (parsed.username || parsed.password) {
    return { ok: false, code: "originUserInfoForbidden" };
  }
  if (
    parsed.search ||
    parsed.hash ||
    trimmed.includes("?") ||
    trimmed.includes("#") ||
    (parsed.pathname && parsed.pathname !== "/")
  ) {
    return { ok: false, code: "originPathForbidden" };
  }

  const scheme = parsed.protocol.toLowerCase();
  const hostname = parsed.hostname.toLowerCase();
  if (!hostname || hostname.includes("%")) {
    return { ok: false, code: "originInvalid" };
  }

  if (scheme === "https:") {
    return { ok: true, origin: parsed.origin.toLowerCase() };
  }

  if (scheme === "http:") {
    const isLoopback = hostname === "localhost" || hostname === "127.0.0.1";
    if (environment === "Development" && isLoopback) {
      return { ok: true, origin: parsed.origin.toLowerCase() };
    }
    return { ok: false, code: "originHttpsRequired" };
  }

  return { ok: false, code: "originInvalid" };
}

export interface AllowedOriginIssue {
  readonly entry: string;
  readonly code: AllowedOriginErrorCode;
}

export interface NormalizedAllowedOriginsResult {
  readonly origins: string[];
  readonly serialized: string | null;
  readonly errors: AllowedOriginIssue[];
}

export function splitAllowedOriginsInput(value: string | readonly string[]): string[] {
  const rawList =
    typeof value === "string" ? value.split(/[,،][ \t]*(?:\r\n?|\n)?|\r\n?|\n/) : value;
  return rawList.map((entry) => entry.trim()).filter(Boolean);
}

/**
 * Normalizes and validates an Allowed Origins list into a canonical comma-separated header value.
 */
export function normalizeAllowedOrigins(
  input: string | readonly string[],
  environment: ApiKeyEnvironment = "Production",
): NormalizedAllowedOriginsResult {
  const entries = splitAllowedOriginsInput(input);
  const origins: string[] = [];
  const seen = new Set<string>();
  const errors: AllowedOriginIssue[] = [];

  for (const entry of entries) {
    const check = validateAllowedOrigin(entry, environment);
    if (!check.ok) {
      errors.push({ entry, code: check.code });
      continue;
    }
    if (seen.has(check.origin)) {
      errors.push({ entry, code: "originDuplicate" });
      continue;
    }
    seen.add(check.origin);
    origins.push(check.origin);
  }

  if (origins.length > API_KEY_ALLOWED_ORIGINS_MAX_ENTRIES) {
    errors.push({ entry: "", code: "originMaxCount" });
  }

  const serialized = origins.length > 0 ? origins.join(",") : null;
  if (serialized && serialized.length > API_KEY_ALLOWED_ORIGINS_MAX_LENGTH) {
    errors.push({ entry: "", code: "originLength" });
  }

  return { origins, serialized, errors };
}
