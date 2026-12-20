import { BRAND } from "@core/config/branding";
import type { TenantBranding } from "../../../../domain/entities/TenantBranding";

/** Minimal branding identity slice shared by pre-auth and authenticated surfaces. */
export type BrandingDisplaySubject = Pick<
  TenantBranding,
  "displayName" | "companyName" | "name" | "logoUrl" | "darkLogoUrl"
>;

const DEFAULT_AUTH_LOGO = "/brand/app-logo.svg";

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
 * Validates tenant-provided legal document URLs strictly (`http:` / `https:` only).
 * Rejects `javascript:`, `data:`, `vbscript:`, protocol-relative `//`, and malformed strings.
 */
export function resolveSafeLegalUrl(
  rawUrl: string | null | undefined,
  fallbackPath: string,
): { href: string; external: boolean } {
  if (!rawUrl || typeof rawUrl !== "string") {
    return { href: fallbackPath, external: false };
  }
  const trimmed = rawUrl.trim();
  if (!trimmed || trimmed.startsWith("//")) {
    return { href: fallbackPath, external: false };
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === "https:" || parsed.protocol === "http:") {
      return { href: parsed.toString(), external: true };
    }
  } catch {
    // Reject non-URL strings and fall back to first-party route
  }
  return { href: fallbackPath, external: false };
}
