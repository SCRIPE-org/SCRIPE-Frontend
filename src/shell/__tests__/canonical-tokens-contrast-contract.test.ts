import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const GLOBALS_CSS_PATH = resolve(process.cwd(), "src/shell/globals.css");
const GLOBALS_CSS = readFileSync(GLOBALS_CSS_PATH, "utf8");

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.trim().replace("#", "");
  if (clean.length === 3) {
    return [
      parseInt(clean[0] + clean[0], 16),
      parseInt(clean[1] + clean[1], 16),
      parseInt(clean[2] + clean[2], 16),
    ];
  }
  return [
    parseInt(clean.slice(0, 2), 16),
    parseInt(clean.slice(2, 4), 16),
    parseInt(clean.slice(4, 6), 16),
  ];
}

function hslToRgb(h: number, sPercent: number, lPercent: number): [number, number, number] {
  const s = sPercent / 100;
  const l = lPercent / 100;
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = l - c / 2;
  let r = 0;
  let g = 0;
  let b = 0;
  if (h < 60) [r, g, b] = [c, x, 0];
  else if (h < 120) [r, g, b] = [x, c, 0];
  else if (h < 180) [r, g, b] = [0, c, x];
  else if (h < 240) [r, g, b] = [0, x, c];
  else if (h < 300) [r, g, b] = [x, 0, c];
  else [r, g, b] = [c, 0, x];
  return [Math.round((r + m) * 255), Math.round((g + m) * 255), Math.round((b + m) * 255)];
}

function relativeLuminance([r, g, b]: [number, number, number]): number {
  const channel = (v: number) => {
    const s = v / 255;
    return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

function contrastRatio(a: [number, number, number], b: [number, number, number]): number {
  const l1 = relativeLuminance(a);
  const l2 = relativeLuminance(b);
  const hi = Math.max(l1, l2);
  const lo = Math.min(l1, l2);
  return (hi + 0.05) / (lo + 0.05);
}

function mixHex(aHex: string, weightA: number, bHex: string): [number, number, number] {
  const a = hexToRgb(aHex);
  const b = hexToRgb(bHex);
  const wb = 1 - weightA;
  return [
    Math.round(a[0] * weightA + b[0] * wb),
    Math.round(a[1] * weightA + b[1] * wb),
    Math.round(a[2] * weightA + b[2] * wb),
  ];
}

function parseHexToken(block: string, token: string): [number, number, number] {
  const match = block.match(new RegExp(`${token}:\\s*(#[0-9a-fA-F]{3,6})`));
  if (!match) {
    throw new Error(`Missing hex token ${token}`);
  }
  return hexToRgb(match[1]);
}

function parseColorMixHexToken(block: string, token: string): [number, number, number] {
  const match = block.match(
    new RegExp(
      `${token}:\\s*color-mix\\(\\s*in srgb,\\s*(#[0-9a-fA-F]{3,6})\\s+([\\d.]+)%,\\s*(#[0-9a-fA-F]{3,6})\\s*\\)`,
    ),
  );
  if (!match) {
    throw new Error(`Missing color-mix hex token ${token}`);
  }
  return mixHex(match[1], Number(match[2]) / 100, match[3]);
}

function parseHslToken(block: string, token: string): [number, number, number] {
  const match = block.match(new RegExp(`${token}:\\s*([\\d.]+)\\s+([\\d.]+)%\\s+([\\d.]+)%;`));
  if (!match) {
    throw new Error(`Missing HSL token ${token}`);
  }
  return hslToRgb(Number(match[1]), Number(match[2]), Number(match[3]));
}

function extractBlock(marker: string, startIndex = 0): string {
  const idx = GLOBALS_CSS.indexOf(marker, startIndex);
  if (idx === -1) throw new Error(`Missing CSS block: ${marker}`);
  const open = GLOBALS_CSS.indexOf("{", idx);
  let depth = 0;
  for (let i = open; i < GLOBALS_CSS.length; i += 1) {
    if (GLOBALS_CSS[i] === "{") depth += 1;
    else if (GLOBALS_CSS[i] === "}") {
      depth -= 1;
      if (depth === 0) return GLOBALS_CSS.slice(open + 1, i);
    }
  }
  throw new Error(`Unclosed CSS block: ${marker}`);
}

describe("canonical-tokens-contrast-contract (SCRIPE-816)", () => {
  it("keeps @import tailwindcss source directive and existing --scripe-ease-* curves", () => {
    expect(GLOBALS_CSS).toContain('@import "tailwindcss" source("../");');
    expect(GLOBALS_CSS).toContain("--scripe-ease-out: cubic-bezier(0.16, 1, 0.3, 1);");
    expect(GLOBALS_CSS).toContain("--scripe-ease-in-out: cubic-bezier(0.77, 0, 0.175, 1);");
  });

  it("clamps --workspace-chroma initial value and :root default to 0.14", () => {
    const propBlock = extractBlock("@property --workspace-chroma");
    expect(propBlock).toContain("initial-value: 0.14;");
    expect(GLOBALS_CSS).toContain("--workspace-chroma: 0.14;");
    expect(GLOBALS_CSS).not.toContain("--workspace-chroma: 0.21;");
  });

  it("exposes subtle status washes, pressed/active states, surface-subtle alias, CTA border/hover, and chart-1..8 in @theme inline", () => {
    const themeBlock = extractBlock("@theme inline");
    for (const token of [
      "--color-nx-active:",
      "--color-nx-accent-fill-border:",
      "--color-nx-accent-fill-hover:",
      "--color-nx-accent-fill-active:",
      "--color-nx-surface-subtle: var(--scripe-surface-subtle, var(--nx-raised));",
      "--color-nx-success-bg:",
      "--color-nx-success-border:",
      "--color-nx-warning-bg:",
      "--color-nx-warning-border:",
      "--color-nx-danger-bg:",
      "--color-nx-danger-border:",
      "--color-nx-info-bg:",
      "--color-nx-info-border:",
      "--color-chart-1: hsl(var(--chart-1));",
      "--color-chart-8: hsl(var(--chart-8));",
    ]) {
      expect(themeBlock).toContain(token);
    }
  });

  it("satisfies WCAG 2.2 AA contrast for Light workspace, Light lime states, Dark True Black ladder, and status washes", () => {
    const scripeLightStart = GLOBALS_CSS.indexOf("--scripe-signal:");
    const scripeLightBlock = extractBlock(
      ":root {",
      GLOBALS_CSS.lastIndexOf(":root {", scripeLightStart),
    );
    const scripeDarkBlock = extractBlock(".dark {", scripeLightStart);
    const nxDarkStart = GLOBALS_CSS.indexOf("true black dark ladder");
    const nxDarkBlock = extractBlock(":root {", GLOBALS_CSS.lastIndexOf(":root {", nxDarkStart));
    const nxLightStart = GLOBALS_CSS.indexOf("mineral paper light ladder");
    const nxLightBlock = extractBlock(
      ":root:not(.dark) {",
      GLOBALS_CSS.lastIndexOf(":root:not(.dark) {", nxLightStart),
    );
    const adaptiveDarkBlock = extractBlock(
      'html.dark[data-shell="adaptive"]:not([data-high-contrast="true"])',
    );
    const adaptiveLightBlock = extractBlock(
      'html[data-shell="adaptive"]:not(.dark):not([data-high-contrast="true"])',
    );

    // Preserved warm Light workspace surfaces
    expect(scripeLightBlock).toMatch(/--scripe-bg:\s*#f7f8f5;/i);
    expect(scripeLightBlock).toMatch(/--scripe-surface:\s*#ffffff;/i);

    // Light Lime interactive ladder with #101010 ink
    const lightLimeInk = parseHexToken(adaptiveLightBlock, "--nx-on-fill");
    expect(lightLimeInk).toEqual(hexToRgb("#101010"));
    expect(adaptiveLightBlock).toMatch(/--nx-accent-fill-hover:\s*#d7ff49;/i);
    expect(adaptiveLightBlock).toMatch(/--nx-accent-fill-active:\s*#b4e600;/i);
    expect(nxLightBlock).toMatch(/--nx-accent-fill-hover:\s*#d7ff49;/i);
    expect(nxLightBlock).toMatch(/--nx-accent-fill-active:\s*#b4e600;/i);
    expect(contrastRatio(lightLimeInk, hexToRgb("#c6ff00"))).toBeGreaterThanOrEqual(15.0);
    expect(contrastRatio(lightLimeInk, hexToRgb("#d7ff49"))).toBeGreaterThanOrEqual(16.0);
    expect(contrastRatio(lightLimeInk, hexToRgb("#b4e600"))).toBeGreaterThanOrEqual(12.9);

    // Dark True Black ladder & two-tone focus ring
    const darkBg = parseHexToken(scripeDarkBlock, "--scripe-bg");
    const darkSurface = parseHexToken(scripeDarkBlock, "--scripe-surface");
    const darkRaised = parseHexToken(scripeDarkBlock, "--scripe-surface-raised");
    const darkHover = parseHexToken(adaptiveDarkBlock, "--nx-hover");
    const darkPressed = parseHexToken(adaptiveDarkBlock, "--nx-active");
    const darkText = parseHexToken(scripeDarkBlock, "--scripe-text");
    const darkMuted = parseHexToken(scripeDarkBlock, "--scripe-text-muted");
    const darkFaint = parseHexToken(scripeDarkBlock, "--scripe-text-faint");
    const darkBorderStrong = parseHexToken(scripeDarkBlock, "--scripe-border-strong");
    const darkLimeInk = parseHexToken(adaptiveDarkBlock, "--nx-on-fill");

    expect(darkBg).toEqual(hexToRgb("#000000"));
    expect(darkSurface).toEqual(hexToRgb("#000000"));
    expect(darkRaised).toEqual(hexToRgb("#0a0a0a"));
    expect(darkHover).toEqual(hexToRgb("#141414"));
    expect(darkPressed).toEqual(hexToRgb("#1f1f1f"));
    expect(scripeDarkBlock).toMatch(/--scripe-surface-subtle:\s*#000000;/i);
    expect(scripeDarkBlock).toMatch(/--scripe-border:\s*#292929;/i);
    expect(darkBorderStrong).toEqual(hexToRgb("#808080"));
    expect(darkText).toEqual(hexToRgb("#f5f5f5"));
    expect(darkMuted).toEqual(hexToRgb("#c2c2c2"));
    expect(darkFaint).toEqual(hexToRgb("#a3a3a3"));
    expect(darkLimeInk).toEqual(hexToRgb("#101010"));
    expect(adaptiveDarkBlock).toMatch(/--nx-popover:\s*#0a0a0a;/i);
    expect(adaptiveDarkBlock).toMatch(/--nx-accent-fill:\s*#c6ff00;/i);
    expect(adaptiveDarkBlock).toMatch(/--nx-accent-fill-hover:\s*#e1ff80;/i);
    expect(adaptiveDarkBlock).toMatch(/--nx-accent-fill-active:\s*#bde63d;/i);
    expect(adaptiveDarkBlock).toContain("--nx-focus: 0 0 0 2px #000000, 0 0 0 4px #ffffff;");
    expect(GLOBALS_CSS).toMatch(/1000px\s+#000000/);

    const lightSurface = parseHexToken(scripeLightBlock, "--scripe-surface");
    const lightRaised = parseHexToken(scripeLightBlock, "--scripe-surface-subtle");

    // Light ink, borders & CTA perimeter parsed directly from globals.css
    expect(
      contrastRatio(parseHexToken(scripeLightBlock, "--scripe-text"), lightSurface),
    ).toBeGreaterThanOrEqual(19.0);
    expect(
      contrastRatio(parseHexToken(scripeLightBlock, "--scripe-text-muted"), lightSurface),
    ).toBeGreaterThanOrEqual(8.0);
    expect(
      contrastRatio(parseHexToken(scripeLightBlock, "--scripe-text-faint"), lightSurface),
    ).toBeGreaterThanOrEqual(6.1);
    expect(
      contrastRatio(parseHexToken(scripeLightBlock, "--scripe-text-faint"), lightRaised),
    ).toBeGreaterThanOrEqual(5.3);
    expect(
      contrastRatio(parseHexToken(scripeLightBlock, "--scripe-border-strong"), lightSurface),
    ).toBeGreaterThanOrEqual(4.2);
    expect(
      contrastRatio(parseHexToken(scripeLightBlock, "--scripe-accent-text"), lightSurface),
    ).toBeGreaterThanOrEqual(6.8);
    expect(
      contrastRatio(parseColorMixHexToken(nxLightBlock, "--nx-accent-fill-border"), lightSurface),
    ).toBeGreaterThanOrEqual(5.9);

    // Dark True Black ink, control edges & lime fills across rest, hover, and pressed
    for (const bg of [darkSurface, darkRaised, darkHover, darkPressed]) {
      expect(contrastRatio(darkText, bg)).toBeGreaterThanOrEqual(14.0);
      expect(contrastRatio(darkMuted, bg)).toBeGreaterThanOrEqual(9.0);
      expect(contrastRatio(darkFaint, bg)).toBeGreaterThanOrEqual(6.0);
      expect(contrastRatio(darkBorderStrong, bg)).toBeGreaterThanOrEqual(3.0);
    }
    expect(contrastRatio(darkLimeInk, hexToRgb("#c6ff00"))).toBeGreaterThanOrEqual(15.0);
    expect(contrastRatio(darkLimeInk, hexToRgb("#e1ff80"))).toBeGreaterThanOrEqual(17.0);
    expect(contrastRatio(darkLimeInk, hexToRgb("#bde63d"))).toBeGreaterThanOrEqual(13.1);

    // Light & Dark status washes parsed directly from globals.css
    expect(
      contrastRatio(
        parseHexToken(scripeLightBlock, "--scripe-success"),
        parseHexToken(nxLightBlock, "--nx-success-bg"),
      ),
    ).toBeGreaterThanOrEqual(5.5);
    expect(
      contrastRatio(
        parseHexToken(scripeLightBlock, "--scripe-warning"),
        parseHexToken(nxLightBlock, "--nx-warning-bg"),
      ),
    ).toBeGreaterThanOrEqual(6.0);
    expect(
      contrastRatio(
        parseHexToken(scripeLightBlock, "--scripe-destructive"),
        parseHexToken(nxLightBlock, "--nx-danger-bg"),
      ),
    ).toBeGreaterThanOrEqual(5.6);
    expect(
      contrastRatio(
        parseHexToken(scripeLightBlock, "--scripe-info"),
        parseHexToken(nxLightBlock, "--nx-info-bg"),
      ),
    ).toBeGreaterThanOrEqual(6.3);

    expect(
      contrastRatio(
        parseHexToken(scripeDarkBlock, "--scripe-success"),
        parseHexToken(nxDarkBlock, "--nx-success-bg"),
      ),
    ).toBeGreaterThanOrEqual(9.0);
    expect(
      contrastRatio(
        parseHexToken(scripeDarkBlock, "--scripe-warning"),
        parseHexToken(nxDarkBlock, "--nx-warning-bg"),
      ),
    ).toBeGreaterThanOrEqual(9.9);
    expect(
      contrastRatio(
        parseHexToken(scripeDarkBlock, "--scripe-destructive"),
        parseHexToken(nxDarkBlock, "--nx-danger-bg"),
      ),
    ).toBeGreaterThanOrEqual(6.2);
    expect(
      contrastRatio(
        parseHexToken(scripeDarkBlock, "--scripe-info"),
        parseHexToken(nxDarkBlock, "--nx-info-bg"),
      ),
    ).toBeGreaterThanOrEqual(9.7);
  });

  it("ensures every Light and Dark --chart-1..8 token clears SC 1.4.11 (>= 3.0:1)", () => {
    const lightIdx = GLOBALS_CSS.indexOf("/* Light theme colors");
    const darkIdx = GLOBALS_CSS.indexOf("DARK THEME BASE COLORS");
    const lightRoot = GLOBALS_CSS.slice(lightIdx, darkIdx);
    const darkBlock = GLOBALS_CSS.slice(darkIdx, darkIdx + 3500);
    const lightSurface = hexToRgb("#ffffff");
    const darkSurface = hexToRgb("#000000");

    for (let slot = 1; slot <= 8; slot += 1) {
      const token = `--chart-${slot}`;
      expect(contrastRatio(parseHslToken(lightRoot, token), lightSurface)).toBeGreaterThanOrEqual(
        3.0,
      );
      expect(contrastRatio(parseHslToken(darkBlock, token), darkSurface)).toBeGreaterThanOrEqual(
        3.0,
      );
    }
  });

  it("locks Adaptive Shell after legacy themes, preserves HC supremacy, and scopes gradient !important", () => {
    expect(GLOBALS_CSS).toContain(
      'html:not([data-shell="adaptive"])[data-bg-mode="gradient"] body',
    );
    expect(GLOBALS_CSS).not.toMatch(/^html\[data-bg-mode="gradient"\] body/m);

    const legacyNxIdx = GLOBALS_CSS.indexOf(":root:not(.dark) {");
    const adaptiveLightIdx = GLOBALS_CSS.indexOf(
      'html[data-shell="adaptive"]:not(.dark):not([data-high-contrast="true"])',
    );
    const adaptiveDarkIdx = GLOBALS_CSS.indexOf(
      'html.dark[data-shell="adaptive"]:not([data-high-contrast="true"])',
    );
    expect(adaptiveLightIdx).toBeGreaterThan(legacyNxIdx);
    expect(adaptiveDarkIdx).toBeGreaterThan(adaptiveLightIdx);

    const adaptiveLightBlock = extractBlock(
      'html[data-shell="adaptive"]:not(.dark):not([data-high-contrast="true"])',
    );
    expect(adaptiveLightBlock).toContain("--nx-glow: none;");
    expect(adaptiveLightBlock).toContain("--hover-glow: none;");
    expect(adaptiveLightBlock).toContain("--nx-raised: var(--scripe-surface-subtle);");
    expect(adaptiveLightBlock).toContain("--nx-raised-2: var(--scripe-surface-raised-2);");

    const hcLightBlock = extractBlock('html:root:not(.dark)[data-high-contrast="true"]');
    expect(hcLightBlock).toContain("--nx-accent-fill-border: #2b2e2b;");

    // Zero banned substring selectors
    expect(GLOBALS_CSS).not.toContain('[class*="bg-nx-accent"]');
  });
});
