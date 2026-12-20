import { describe, expect, it } from "vitest";
import {
  WORKSPACE_CHROMA_DEFAULT,
  WORKSPACE_CHROMA_MAX,
  WORKSPACE_CHROMA_MIN,
  WORKSPACE_DARK_CHROME_BADGE_FALLBACK,
  clampWorkspaceChroma,
  normalizeWorkspaceHue,
  resolveWorkspaceIdentityTokens,
} from "../workspace-identity";

describe("workspace-identity (SCRIPE-816)", () => {
  it("normalizes hue angles into [0, 360) and returns null for unset/non-finite", () => {
    expect(normalizeWorkspaceHue(null)).toBeNull();
    expect(normalizeWorkspaceHue(undefined)).toBeNull();
    expect(normalizeWorkspaceHue(Number.NaN)).toBeNull();
    expect(normalizeWorkspaceHue(-30)).toBe(330);
    expect(normalizeWorkspaceHue(725)).toBe(5);
    expect(normalizeWorkspaceHue(145)).toBe(145);
  });

  it("clamps chroma to [0.04, 0.18] and defaults to 0.14", () => {
    expect(clampWorkspaceChroma(null)).toBe(WORKSPACE_CHROMA_DEFAULT);
    expect(clampWorkspaceChroma(undefined)).toBe(WORKSPACE_CHROMA_DEFAULT);
    expect(clampWorkspaceChroma(0.01)).toBe(WORKSPACE_CHROMA_MIN);
    expect(clampWorkspaceChroma(0.24)).toBe(WORKSPACE_CHROMA_MAX);
    expect(clampWorkspaceChroma(0.12)).toBe(0.12);
  });

  it("returns neutral tokens (zero 270/262 violet/indigo fallback) when colorHue is null", () => {
    const tokens = resolveWorkspaceIdentityTokens({ colorHue: null, colorChroma: null });
    expect(tokens.hasCustomHue).toBe(false);
    expect(tokens.hue).toBeNull();
    expect(tokens.accent).toBe("var(--nx-ink-2)");
    expect(tokens.surfaceWash).toBe("var(--nx-raised)");
    expect(tokens.borderTint).toBe("var(--nx-line-hi)");
    expect(tokens.darkChromeBadgeBg).toBe(WORKSPACE_DARK_CHROME_BADGE_FALLBACK);
    expect(JSON.stringify(tokens)).not.toMatch(/\b(262|270)\b/);
  });

  it("uses L=0.46 in Light mode and L=0.68 in Dark mode with clamped chroma", () => {
    const light = resolveWorkspaceIdentityTokens({
      colorHue: 145,
      colorChroma: 0.25,
      isDark: false,
    });
    expect(light.hasCustomHue).toBe(true);
    expect(light.chroma).toBe(0.18);
    expect(light.accent).toBe("oklch(0.46 0.18 145)");
    expect(light.surfaceWash).toBe("oklch(0.46 0.18 145 / 0.08)");
    expect(light.borderTint).toBe("oklch(0.46 0.18 145 / 0.26)");
    expect(light.darkChromeBadgeBg).toBe("oklch(0.36 0.18 145)");

    const dark = resolveWorkspaceIdentityTokens({ colorHue: 145, colorChroma: 0.14, isDark: true });
    expect(dark.accent).toBe("oklch(0.68 0.14 145)");
    expect(dark.darkChromeBadgeBg).toBe("oklch(0.36 0.14 145)");
  });
});
