/**
 * sanitizeBrandingCss — Strict CSS value, URL, and numeric token sanitizers
 * for dynamic tenant login-page branding & accessibility style injection.
 *
 * Delegates asset URL, declaration value, and CSS rule sanitization to
 * `@core/common/sanitize-css` so allowlisted origins, escape normalization,
 * and dangerous CSS vector stripping live in a single hardened implementation.
 */

import {
  sanitizeBrandingCss as coreSanitizeBrandingCss,
  sanitizeCssAssetUrl,
  sanitizeCssDeclarationValue,
} from "@core/common/sanitize-css";

const SAFE_CSS_LENGTH_REGEX = /^\d+(?:\.\d+)?(?:px|rem|em)$/;

const ALLOWED_FOCUS_STYLES = new Set(["solid", "dashed", "dotted", "double", "none"]);
const ALLOWED_TEXT_ALIGNS = new Set([
  "inherit",
  "left",
  "center",
  "right",
  "start",
  "end",
  "justify",
]);

/**
 * Sanitizes author-supplied branding CSS rules, stripping `@import`, `javascript:`,
 * `expression()`, `</style>`, `behavior:`, CSS escape sequences, and untrusted `url(...)`.
 */
export function sanitizeBrandingCss(raw: string | undefined): string {
  return coreSanitizeBrandingCss(raw);
}

/**
 * Validates and returns a safe background/image URL for CSS `url(...)`, or `null` if unsafe.
 * Only permits approved SCRIPE media/API origins, local `/brand/` or `/api/files/` assets,
 * and verified raster `data:image/*;base64,...` URIs.
 */
export function sanitizeCssUrl(raw: string | undefined): string | null {
  return sanitizeCssAssetUrl(raw);
}

/**
 * Sanitizes a CSS property value before interpolation into `:root` / `.dark` / a11y rules.
 * Fails closed (`""`) on declaration/rule breakout characters, `\` escapes, `image-set()`,
 * `cross-fade()`, `url(...)`, or legacy script vectors.
 */
export function sanitizeCssValue(raw: string | undefined): string {
  return sanitizeCssDeclarationValue(raw);
}

/** Validates and clamps a CSS length token (`px`, `rem`, `em`) to safe fallback bounds. */
export function sanitizeCssLength(raw: string | undefined, fallback: string): string {
  const cleaned = sanitizeCssValue(raw);
  return SAFE_CSS_LENGTH_REGEX.test(cleaned) ? cleaned : fallback;
}

/** Sanitizes an outline/border line-style token against an allowlist. */
export function sanitizeCssLineStyle(raw: string | undefined, fallback: string): string {
  const cleaned = sanitizeCssValue(raw).toLowerCase();
  return ALLOWED_FOCUS_STYLES.has(cleaned) ? cleaned : fallback;
}

/** Sanitizes a CSS `text-align` token against allowed alignment keywords. */
export function sanitizeCssTextAlign(raw: string | undefined): string {
  const cleaned = sanitizeCssValue(raw).toLowerCase();
  return ALLOWED_TEXT_ALIGNS.has(cleaned) ? cleaned : "inherit";
}

/** Parses and clamps a numeric branding token within `[min, max]`, returning fallback if invalid. */
export function parseClampedNumber(
  raw: string | undefined,
  fallback: number,
  min: number,
  max: number,
  integer = false,
): number {
  if (!raw || typeof raw !== "string") return fallback;
  const num = integer ? parseInt(raw, 10) : parseFloat(raw);
  if (!Number.isFinite(num)) return fallback;
  return Math.min(max, Math.max(min, num));
}
