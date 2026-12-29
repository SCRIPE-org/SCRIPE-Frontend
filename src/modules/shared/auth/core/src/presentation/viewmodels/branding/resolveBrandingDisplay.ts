import { BRAND } from "@core/config/branding";
import { tryReadPersonalThemeFromStorage } from "@core/common/theme-storage";
import type { GovernedThemeMode, TenantBranding } from "../../../../domain/entities/TenantBranding";

/** Minimal branding identity slice shared by pre-auth and authenticated surfaces. */
export type BrandingDisplaySubject = Pick<
  TenantBranding,
  "displayName" | "companyName" | "name" | "logoUrl" | "darkLogoUrl"
>;

const DEFAULT_AUTH_LOGO = "/brand/app-logo.svg";

function hasUnsafeControlOrBackslash(value: string): boolean {
  for (let i = 0; i < value.length; i += 1) {
    const code = value.charCodeAt(i);
    if (code <= 0x1f || code === 0x7f || code === 0x5c) {
      return true;
    }
  }
  return false;
}

/**
 * Resolves whether auth surfaces should render dark-mode logo/assets, honoring the
 * backend `governedThemeMode` default whenever no explicit local `theme` override exists.
 */
export function resolveEffectiveAuthDarkMode(
  governedThemeMode: GovernedThemeMode | undefined,
  resolvedTheme: "light" | "dark",
  isPreviewMode = false,
): boolean {
  if (!isPreviewMode && (governedThemeMode === "light" || governedThemeMode === "dark")) {
    const stored = tryReadPersonalThemeFromStorage();
    if (stored.available && !stored.value) {
      return governedThemeMode === "dark";
    }
  }
  return resolvedTheme === "dark";
}

/** Resolves the governed tenant display name with deterministic platform fallback. */
export function resolveBrandingDisplayName(
  branding:
    | Partial<Pick<BrandingDisplaySubject, "displayName" | "companyName" | "name">>
    | null
    | undefined,
  fallback: string = BRAND.name,
): string {
  const candidate = branding?.displayName ?? branding?.companyName ?? branding?.name ?? "";
  const trimmed = candidate.trim();
  return trimmed.length > 0 ? trimmed : fallback;
}

/**
 * Picks the appropriate raw logo asset URL for the active color mode (`darkLogoUrl`
 * when in Dark mode if provided, otherwise `logoUrl`). Returns `null` when unset.
 */
export function selectBrandingLogoCandidate(
  branding: Partial<Pick<BrandingDisplaySubject, "logoUrl" | "darkLogoUrl">> | null | undefined,
  isDark: boolean,
): string | null {
  if (!branding) return null;
  if (isDark && branding.darkLogoUrl && branding.darkLogoUrl.trim().length > 0) {
    return branding.darkLogoUrl.trim();
  }
  if (branding.logoUrl && branding.logoUrl.trim().length > 0) {
    return branding.logoUrl.trim();
  }
  return null;
}

/** Resolves a finalized logo `src` after passing the raw candidate through `useResolvedFileUrl`. */
export function finalizeBrandingLogoSrc(
  rawCandidate: string | null | undefined,
  resolvedUrl: string | null | undefined,
  fallback: string = DEFAULT_AUTH_LOGO,
): string {
  if (!rawCandidate) return fallback;
  return resolvedUrl && resolvedUrl.trim().length > 0 ? resolvedUrl : fallback;
}

/**
 * Validates tenant-provided legal document URLs matching backend `TenantSettingsUrlRules.IsSafePublicUrl`:
 * - External absolute URLs: **`https:` only** (no credentials, backslashes, or control chars).
 * - Internal app-rooted paths: leading `/` rejecting `//`, `/\`, `\`, `..`, control chars, and `:`.
 * - Rejects `http:`, `javascript:`, `data:`, `vbscript:`, and malformed inputs to `fallbackPath`.
 */
export function resolveSafeLegalUrl(
  rawUrl: string | null | undefined,
  fallbackPath: string,
): { href: string; external: boolean } {
  if (!rawUrl || typeof rawUrl !== "string") {
    return { href: fallbackPath, external: false };
  }
  const trimmed = rawUrl.trim();
  if (!trimmed || hasUnsafeControlOrBackslash(trimmed)) {
    return { href: fallbackPath, external: false };
  }

  if (trimmed.startsWith("/")) {
    if (trimmed.startsWith("//") || trimmed.includes("..") || trimmed.includes(":")) {
      return { href: fallbackPath, external: false };
    }
    return { href: trimmed, external: false };
  }

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === "https:" && !parsed.username && !parsed.password) {
      return { href: parsed.toString(), external: true };
    }
  } catch {
    // Reject non-URL strings and fall back to first-party route
  }
  return { href: fallbackPath, external: false };
}
