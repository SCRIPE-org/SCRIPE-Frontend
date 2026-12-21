/**
 * Runtime CSS-Variable Color Resolver for Canvas 2D (`echarts/core`).
 *
 * `CanvasRenderingContext2D.fillStyle` cannot parse `var(--token)` or
 * `hsl(var(--token))` and silently renders black (`#000000`). This helper
 * resolves tokens (including nested fallbacks like `hsl(var(--success, 142 76% 36%))`
 * and alpha modifiers like `hsl(var(--chart-1) / 0.5)`) via `getComputedStyle`.
 */

import { stripAsciiControlChars } from "@core/common/sanitize-css";

const SAFE_HEX_COLOR_RE = /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/;
const SAFE_KEYWORD_COLOR_RE = /^(?:transparent|currentColor|inherit)$/i;
const SAFE_CSS_VAR_RE = /^var\(\s*(--[A-Za-z0-9_-]+)(?:\s*,\s*([^)]+))?\s*\)$/;
const SAFE_SIMPLE_FUNC_RE =
  /^(?:rgba?|hsla?|oklch|oklab)\(\s*(?:var\(\s*--[A-Za-z0-9_-]+(?:\s*,\s*[^)]+)?\s*\)|[0-9A-Za-z.%+\-/, \t])+\)$/i;
const SAFE_COLOR_MIX_RE =
  /^color-mix\(\s*(?:var\(\s*--[A-Za-z0-9_-]+(?:\s*,\s*[^)]+)?\s*\)|[0-9A-Za-z.%+\-/, \t])+\)$/i;
const UNSAFE_CSS_TOKEN_RE =
  /[;{}<>\\]|\/\*|\*\/|@import|@charset|@namespace|(?:url|expression|image-set|-webkit-image-set|cross-fade)\s*\(|(?:javascript|vbscript)\s*:/i;

const DEFAULT_CANVAS_FALLBACK = "#64748b";

/**
 * Strictly validates a CSS color or token value before emitting CSS rules in
 * `<ChartStyle />` or passing token strings into the Canvas resolver.
 */
export function isSafeChartColorValue(raw: unknown): raw is string {
  if (typeof raw !== "string") return false;
  const cleaned = stripAsciiControlChars(raw).trim();
  if (!cleaned || cleaned !== raw.trim()) return false;
  if (UNSAFE_CSS_TOKEN_RE.test(cleaned)) return false;

  return (
    SAFE_HEX_COLOR_RE.test(cleaned) ||
    SAFE_KEYWORD_COLOR_RE.test(cleaned) ||
    SAFE_CSS_VAR_RE.test(cleaned) ||
    SAFE_SIMPLE_FUNC_RE.test(cleaned) ||
    SAFE_COLOR_MIX_RE.test(cleaned)
  );
}

function readCustomProperty(varName: string, element?: Element | null): string {
  if (typeof window === "undefined" || typeof getComputedStyle !== "function") {
    return "";
  }
  const target = element ?? document.documentElement;
  if (!target) return "";
  try {
    return getComputedStyle(target).getPropertyValue(varName).trim();
  } catch {
    return "";
  }
}

function resolveVarExpressions(
  input: string,
  element: Element | null | undefined,
  depth: number,
): string {
  if (depth > 4 || !input.includes("var(")) {
    return input;
  }

  return input.replace(/var\(\s*(--[A-Za-z0-9_-]+)(?:\s*,\s*([^)]+))?\s*\)/g, (_m, name, fb) => {
    const computed = readCustomProperty(name, element);
    if (computed) {
      return resolveVarExpressions(computed, element, depth + 1);
    }
    if (typeof fb === "string" && fb.trim().length > 0) {
      return resolveVarExpressions(fb.trim(), element, depth + 1);
    }
    return "";
  });
}

function normalizeBareChannels(value: string): string {
  const trimmed = value.trim();
  // Raw HSL channel triplets such as "213 68% 50%" or "142 76% 36%"
  if (
    /^\d+(?:\.\d+)?(?:deg)?\s+\d+(?:\.\d+)?%\s+\d+(?:\.\d+)?%(?:\s*\/\s*[\d.]+%?)?$/.test(trimmed)
  ) {
    return `hsl(${trimmed})`;
  }
  return trimmed;
}

/**
 * Resolves any design-token color string into a Canvas 2D–safe literal color.
 * Never returns an unresolved `var(...)` expression.
 */
export function resolveCanvasColor(
  raw: string | undefined | null,
  element?: Element | null,
  fallback: string = DEFAULT_CANVAS_FALLBACK,
): string {
  if (typeof raw !== "string") return fallback;
  const cleaned = stripAsciiControlChars(raw).trim();
  if (!cleaned || UNSAFE_CSS_TOKEN_RE.test(cleaned)) return fallback;

  if (SAFE_HEX_COLOR_RE.test(cleaned) || SAFE_KEYWORD_COLOR_RE.test(cleaned)) {
    return cleaned;
  }

  const expanded = resolveVarExpressions(cleaned, element, 0).trim();
  if (!expanded || expanded.includes("var(") || UNSAFE_CSS_TOKEN_RE.test(expanded)) {
    return fallback;
  }

  // Handle nested `hsl(hsl(...))` produced when a CSS variable already contains `hsl(...)`
  const unwrapped = expanded
    .replace(/^hsla?\(\s*(hsla?\([^)]+\))\s*\)$/i, "$1")
    .replace(/^rgba?\(\s*(rgba?\([^)]+\))\s*\)$/i, "$1")
    // Handle `hsl(142 76% 36%)` or `hsl(142, 76%, 36%)` safely
    .replace(
      /^hsl\(\s*(\d+(?:\.\d+)?)\s+(\d+(?:\.\d+)?%)\s+(\d+(?:\.\d+)?%)\s*\)$/i,
      "hsl($1, $2, $3)",
    );

  // Handle `hsl(142 76% 36% / 0.5)` -> `hsla(142, 76%, 36%, 0.5)`
  const hslSlash = unwrapped.match(
    /^hsl\(\s*(\d+(?:\.\d+)?)\s+(\d+(?:\.\d+)?%)\s+(\d+(?:\.\d+)?%)\s*\/\s*([\d.]+)(%?)\s*\)$/i,
  );
  if (hslSlash) {
    const rawAlpha = Number.parseFloat(hslSlash[4]);
    const alpha = hslSlash[5] === "%" ? rawAlpha / 100 : rawAlpha;
    if (Number.isFinite(alpha)) {
      const clamped = Math.min(1, Math.max(0, alpha));
      return `hsla(${hslSlash[1]}, ${hslSlash[2]}, ${hslSlash[3]}, ${clamped})`;
    }
  }

  const normalized = normalizeBareChannels(unwrapped);
  const commaHsl = normalized.match(
    /^hsl\(\s*(\d+(?:\.\d+)?)\s+(\d+(?:\.\d+)?%)\s+(\d+(?:\.\d+)?%)\s*\)$/i,
  );
  if (commaHsl) {
    return `hsl(${commaHsl[1]}, ${commaHsl[2]}, ${commaHsl[3]})`;
  }

  // If `hsl(current-empty)` or `rgb()` ended up hollow, return fallback
  if (/^(?:rgba?|hsla?|oklch|oklab)\(\s*\)$/i.test(normalized)) {
    return fallback;
  }

  return normalized;
}

/**
 * Applies an explicit alpha (`0..1`) to a resolved Canvas 2D color literal
 * (hex, rgb/rgba, or hsl/hsla) for linear gradients and translucent area fills.
 */
export function withAlpha(color: string, alpha: number): string {
  const clamped = Math.min(1, Math.max(0, Number.isFinite(alpha) ? alpha : 1));
  const trimmed = color.trim();

  if (SAFE_HEX_COLOR_RE.test(trimmed)) {
    let hex = trimmed.slice(1);
    if (hex.length === 3 || hex.length === 4) {
      hex = hex
        .slice(0, 3)
        .split("")
        .map((c) => `${c}${c}`)
        .join("");
    }
    const r = Number.parseInt(hex.slice(0, 2), 16);
    const g = Number.parseInt(hex.slice(2, 4), 16);
    const b = Number.parseInt(hex.slice(4, 6), 16);
    return `rgba(${r}, ${g}, ${b}, ${clamped})`;
  }

  const rgbMatch = trimmed.match(
    /^rgba?\(\s*(\d+(?:\.\d+)?)[,\s]+(\d+(?:\.\d+)?)[,\s]+(\d+(?:\.\d+)?)(?:[,/\s]+[\d.]+%?)?\s*\)$/i,
  );
  if (rgbMatch) {
    return `rgba(${rgbMatch[1]}, ${rgbMatch[2]}, ${rgbMatch[3]}, ${clamped})`;
  }

  const hslMatch = trimmed.match(
    /^hsla?\(\s*(\d+(?:\.\d+)?)[,\s]+(\d+(?:\.\d+)?%)[,\s]+(\d+(?:\.\d+)?%)(?:[,/\s]+[\d.]+%?)?\s*\)$/i,
  );
  if (hslMatch) {
    return `hsla(${hslMatch[1]}, ${hslMatch[2]}, ${hslMatch[3]}, ${clamped})`;
  }

  return trimmed;
}

/**
 * Observes light/dark, color-theme, accent, and direction attribute mutations on
 * `<html>` so Canvas charts re-resolve tokens without manual reloads.
 */
export function observeChartThemeChanges(onChange: () => void): () => void {
  if (typeof window === "undefined" || typeof MutationObserver === "undefined") {
    return () => {};
  }
  const root = document.documentElement;
  if (!root) return () => {};

  const observer = new MutationObserver(() => {
    onChange();
  });
  observer.observe(root, {
    attributes: true,
    attributeFilter: ["class", "data-theme", "data-accent", "dir"],
  });

  return () => {
    observer.disconnect();
  };
}
