import { isPlatformDomain } from "@core/common/origin-routing";
import { sanitizeHttpUrl, stripAsciiControlChars } from "@core/common/sanitize-css";
import { buildUrl } from "@core/config/api-endpoints/_shared";
import { TENANTS_ENDPOINTS } from "@core/config/api-endpoints";
import type { TenantBrandingData } from "./tenant-branding-provider";

const HEX_COLOR_RE = /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/;
const SAFE_TENANT_CODE_RE = /^[A-Za-z0-9][A-Za-z0-9_-]{0,63}$/;
const SAFE_DOMAIN_HOST_RE = /^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z0-9-]{2,63}$/i;

export interface PreMfaBrandingLookup {
  readonly code?: string;
  readonly domain?: string;
  readonly scopeKey: string;
}

/**
 * Normalizes a tenant code to a strict alphanumeric/slug token, rejecting
 * whitespace, control characters, path separators, or oversized input.
 */
export function normalizeSafeTenantCode(raw: string | null | undefined): string | null {
  if (!raw || typeof raw !== "string") return null;
  if (stripAsciiControlChars(raw) !== raw) return null;
  const trimmed = raw.trim();
  if (!trimmed || !SAFE_TENANT_CODE_RE.test(trimmed)) return null;
  return trimmed.toUpperCase();
}

/**
 * Normalizes a browser hostname for public domain resolution. Rejects platform
 * root hosts (`localhost`, `admin.scripe.org`, `auth.scripe.org`) and any
 * malformed or poisoned host values.
 */
export function normalizeSafeTenantDomain(rawHost: string | null | undefined): string | null {
  if (!rawHost || typeof rawHost !== "string") return null;
  if (stripAsciiControlChars(rawHost) !== rawHost) return null;
  const cleaned = rawHost.trim().toLowerCase();
  if (!cleaned) return null;
  const withoutPort = cleaned.includes(":") ? cleaned.slice(0, cleaned.indexOf(":")) : cleaned;
  const normalized = withoutPort.replace(/\.+$/, "");
  if (!normalized || isPlatformDomain(normalized)) return null;
  if (!SAFE_DOMAIN_HOST_RE.test(normalized)) return null;
  return normalized;
}

/**
 * Resolves the safe public branding lookup target while the session is gated
 * behind a pre-MFA (`mfa_enroll=true`) or forced-password-change (`mcp=true`)
 * wall. Returns `null` when no explicit tenant code or custom tenant hostname
 * applies, causing the provider to fall back cleanly to platform `BRAND` defaults.
 */
export function resolvePreMfaBrandingLookup(params: {
  readonly tenantCode?: string | null;
  readonly hostname?: string | null;
  readonly search?: string | null;
}): PreMfaBrandingLookup | null {
  const queryCode = (() => {
    if (!params.search) return null;
    try {
      const searchParams = new URLSearchParams(params.search);
      return normalizeSafeTenantCode(searchParams.get("_tenant"));
    } catch {
      return null;
    }
  })();

  const storeCode = normalizeSafeTenantCode(params.tenantCode);
  const code = storeCode ?? queryCode;
  if (code) {
    return { code, scopeKey: `code:${code}` };
  }

  const domain = normalizeSafeTenantDomain(params.hostname);
  if (domain) {
    return { domain, scopeKey: `domain:${domain}` };
  }

  return null;
}

/**
 * Builds the `GET /v1/customization/resolve` request URL for a validated
 * pre-MFA branding lookup.
 */
export function buildPreMfaBrandingResolveUrl(lookup: PreMfaBrandingLookup): string {
  return buildUrl(TENANTS_ENDPOINTS.TENANTS.RESOLVE, {
    code: lookup.code,
    domain: lookup.domain,
  });
}

function sanitizeDisplayText(raw: unknown, maxLength = 120): string | null {
  if (typeof raw !== "string") return null;
  const cleaned = stripAsciiControlChars(raw).trim();
  if (!cleaned) return null;
  return cleaned.length > maxLength ? cleaned.slice(0, maxLength) : cleaned;
}

function sanitizeHexColor(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const cleaned = stripAsciiControlChars(raw).trim();
  return HEX_COLOR_RE.test(cleaned) ? cleaned : null;
}

function sanitizeGovernedThemeMode(raw: unknown): "light" | "dark" | "system" {
  return raw === "light" || raw === "dark" ? raw : "system";
}

function sanitizePublishedAssetUrl(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const cleaned = stripAsciiControlChars(raw).trim();
  if (!cleaned) return null;
  // Allow public download-session / brand paths and absolute http(s) URLs only.
  return sanitizeHttpUrl(cleaned, { allowRelative: true });
}

/**
 * Strictly projects ONLY allowlisted public published branding fields from
 * `GET /api/v1/customization/resolve` during pre-MFA / pre-MCP walls.
 *
 * Security invariants (`SCRIPE-1120`):
 * - Drops all unpublished draft fields (`draftBrandingJson`, etc.), policy fields
 *   (`passwordPolicy`, `authenticationMode`, `allowOwnerBreakGlassLocalLogin`),
 *   admin override metadata (`allowUserPreferenceOverride`, `allowedUserPreferencePathsJson`,
 *   legacy `allowAdminThemeOverride`, `allowedAdminSettingsJson`),
 *   dashboard layout/theme defaults (`defaultThemeMode`, `defaultLanguage`, `defaultSidebarCollapsed`,
 *   legacy `dashboardThemeJson`), and tenant status/membership
 *   fields so pre-MFA branding never mutates dashboard preferences or leaks policy.
 * - Fails closed (`null`) if the payload is missing, marked `isSafeMode`, or lacks a
 *   published tenant identifier/name.
 */
export function projectSafePublicBranding(
  raw: Record<string, unknown> | null | undefined,
): TenantBrandingData | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return null;
  }

  if (raw.isSafeMode === true) {
    return null;
  }

  const name = sanitizeDisplayText(raw.name);
  const companyName = sanitizeDisplayText(raw.companyName);
  const displayName = sanitizeDisplayText(raw.displayName);
  if (!name && !companyName && !displayName) {
    return null;
  }

  const verifiedDomain = normalizeSafeTenantDomain(
    typeof raw.verifiedDomain === "string" ? raw.verifiedDomain : null,
  );

  return {
    tenantId: typeof raw.tenantId === "string" ? stripAsciiControlChars(raw.tenantId).trim() : "",
    name: name ?? companyName ?? displayName ?? "",
    companyName,
    displayName,
    logoUrl: sanitizePublishedAssetUrl(raw.logoUrl),
    darkLogoUrl: sanitizePublishedAssetUrl(raw.darkLogoUrl),
    faviconUrl: sanitizePublishedAssetUrl(raw.faviconUrl),
    verifiedDomain,
    primaryColor: sanitizeHexColor(raw.primaryColor),
    secondaryColor: sanitizeHexColor(raw.secondaryColor),
    // Explicitly strip non-public / post-MFA / draft / policy / dashboard-override fields:
    loginBrandingJson: null,
    loginTextOverridesJson: null,
    defaultThemeMode: null,
    defaultLanguage: null,
    defaultSidebarCollapsed: null,
    dashboardThemeJson: null,
    termsOfServiceUrl: sanitizeHttpUrl(
      typeof raw.termsOfServiceUrl === "string" ? raw.termsOfServiceUrl : null,
    ),
    privacyPolicyUrl: sanitizeHttpUrl(
      typeof raw.privacyPolicyUrl === "string" ? raw.privacyPolicyUrl : null,
    ),
    governedThemeMode: sanitizeGovernedThemeMode(raw.governedThemeMode),
    isSafeMode: false,
    allowUserPreferenceOverride: true,
    allowedUserPreferencePathsJson: null,
    allowAdminThemeOverride: true,
    allowedAdminSettingsJson: null,
    settingsVersion: 0,
  };
}
