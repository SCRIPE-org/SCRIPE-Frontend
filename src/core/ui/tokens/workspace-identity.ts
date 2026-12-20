/**
 * Unified Contextual Workspace OKLCH Identity (`SCRIPE-816` / `UX-DEC-07-A/B`).
 *
 * Single source of truth for workspace-scoped accent color tokens across:
 *  - `WorkspaceHubCard` & `HubAppSquircle` (removes banned 270/262 violet/indigo fallbacks)
 *  - `AdaptiveSidebar` / `AdaptiveWorkspaceSwitcher` active workspace badge
 *  - `WorkspaceGroup.accentColor` (clamps chroma to [0.04, 0.18])
 *  - `workspace-provider.tsx` (`--workspace-chroma` clamp)
 *
 * Keeps Light (L=0.46 -> >= 5.67:1 vs #fff at C=0.18 across 0..360°) and Dark
 * (L=0.68 -> >= 5.62:1 vs #15181c at C=0.18 across 0..360°) completely invariant
 * of `#C6FF00` Signal Lime, semantic status tokens, and `--chart-1..8`.
 */

export const WORKSPACE_CHROMA_MIN = 0.04;
export const WORKSPACE_CHROMA_MAX = 0.18;
export const WORKSPACE_CHROMA_DEFAULT = 0.14;
export const WORKSPACE_LIGHTNESS_LIGHT = 0.46;
export const WORKSPACE_LIGHTNESS_DARK = 0.68;
export const WORKSPACE_DARK_CHROME_BADGE_LIGHTNESS = 0.36;
export const WORKSPACE_DARK_CHROME_BADGE_FALLBACK = "#354c0b";

export interface WorkspaceIdentityInput {
  colorHue?: number | null;
  colorChroma?: number | null;
  isDark?: boolean;
}

export interface WorkspaceIdentityTokens {
  hasCustomHue: boolean;
  hue: number | null;
  chroma: number;
  /** Solid semantic accent for borders/icons/markers on Light (L=0.46) or Dark (L=0.68) surfaces. */
  accent: string;
  /** Subtle 8% surface wash (neutral --nx-raised when colorHue == null). */
  surfaceWash: string;
  /** Subtle 26% border tint (neutral --nx-line-hi when colorHue == null). */
  borderTint: string;
  /** Always-dark Adaptive nav chrome workspace badge background (>= 8.05:1 with #f6f7f8 icon). */
  darkChromeBadgeBg: string;
}

/** Normalize any finite hue into `[0, 360)`. Returns `null` when unset/non-finite. */
export function normalizeWorkspaceHue(hue?: number | null): number | null {
  if (typeof hue !== "number" || !Number.isFinite(hue)) {
    return null;
  }
  return ((hue % 360) + 360) % 360;
}

/** Clamp workspace chroma into `[0.04, 0.18]`, defaulting to `0.14` when unset/non-finite. */
export function clampWorkspaceChroma(chroma?: number | null): number {
  if (typeof chroma !== "number" || !Number.isFinite(chroma)) {
    return WORKSPACE_CHROMA_DEFAULT;
  }
  return Math.min(Math.max(chroma, WORKSPACE_CHROMA_MIN), WORKSPACE_CHROMA_MAX);
}

/** Resolve deterministic, contrast-safe OKLCH tokens for a workspace without violet fallbacks. */
export function resolveWorkspaceIdentityTokens({
  colorHue,
  colorChroma,
  isDark = false,
}: WorkspaceIdentityInput): WorkspaceIdentityTokens {
  const hue = normalizeWorkspaceHue(colorHue);
  const chroma = clampWorkspaceChroma(colorChroma);

  if (hue === null) {
    return {
      hasCustomHue: false,
      hue: null,
      chroma,
      accent: "var(--nx-ink-2)",
      surfaceWash: "var(--nx-raised)",
      borderTint: "var(--nx-line-hi)",
      darkChromeBadgeBg: WORKSPACE_DARK_CHROME_BADGE_FALLBACK,
    };
  }

  const lightness = isDark ? WORKSPACE_LIGHTNESS_DARK : WORKSPACE_LIGHTNESS_LIGHT;
  const accent = `oklch(${lightness} ${chroma} ${hue})`;

  return {
    hasCustomHue: true,
    hue,
    chroma,
    accent,
    surfaceWash: `oklch(${lightness} ${chroma} ${hue} / 0.08)`,
    borderTint: `oklch(${lightness} ${chroma} ${hue} / 0.26)`,
    darkChromeBadgeBg: `oklch(${WORKSPACE_DARK_CHROME_BADGE_LIGHTNESS} ${chroma} ${hue})`,
  };
}
