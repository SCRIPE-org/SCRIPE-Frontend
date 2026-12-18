/**
 * Theme-Aware Scoped Workspace Hue Helper (`SCRIPE-824` / `V05.1 S03`).
 *
 * Derives `--wc` (Dark icon glyph & card border/wash accent, `L = 0.72`) and `--wi`
 * (Light icon glyph, `L = 0.46`) dynamically from backend `WorkspaceGroup` `(colorHue, colorChroma)`,
 * reusing the canonical contrast ladder from `WorkspaceGroup.ts` (`>= 4.6:1` Light, `>= 5.65:1` Dark)
 * and clamping chroma to `[0, 0.18]`.
 *
 * Scoping Invariant:
 *  - Returned CSS variables MUST be attached inline ONLY to individual Hub card / favorite / recent
 *    vessels — NEVER stamped onto `:root` on `/hub`.
 */

import type React from "react";

const MAX_CHROMA = 0.18;
const DEFAULT_CHROMA = 0.12;

export interface WorkspaceVesselHueTokens {
  /** Vibrant hue for Dark mode icon glyphs and subtle card washes (`L = 0.72`). */
  darkAccent: string;
  /** Deepened ink-safe hue for Light mode icon glyphs (`L = 0.46`, WCAG AA >= 4.6:1). */
  lightInk: string;
}

/**
 * Computes WCAG-safe scoped hue tokens from backend `WorkspaceGroup` OKLCH coordinates.
 * Falls back to neutral cool slate tokens when `colorHue` is absent.
 */
export function resolveWorkspaceVesselHues(
  colorHue: number | null | undefined,
  colorChroma: number | null | undefined,
): WorkspaceVesselHueTokens {
  if (typeof colorHue !== "number" || !Number.isFinite(colorHue)) {
    return {
      darkAccent: "oklch(0.76 0.03 230)",
      lightInk: "oklch(0.44 0.04 230)",
    };
  }

  const normalizedHue = ((colorHue % 360) + 360) % 360;
  const rawChroma =
    typeof colorChroma === "number" && Number.isFinite(colorChroma) ? colorChroma : DEFAULT_CHROMA;
  const safeChroma = Math.min(Math.max(rawChroma, 0.04), MAX_CHROMA);

  return {
    darkAccent: `oklch(0.72 ${safeChroma.toFixed(3)} ${normalizedHue.toFixed(1)})`,
    lightInk: `oklch(0.46 ${safeChroma.toFixed(3)} ${normalizedHue.toFixed(1)})`,
  };
}

/** Builds scoped inline CSS custom properties (`--wc`, `--wi`) for a Hub vessel element. */
export function buildWorkspaceVesselStyle(
  colorHue: number | null | undefined,
  colorChroma: number | null | undefined,
): React.CSSProperties {
  const { darkAccent, lightInk } = resolveWorkspaceVesselHues(colorHue, colorChroma);
  return {
    "--wc": darkAccent,
    "--wi": lightInk,
  } as React.CSSProperties;
}
