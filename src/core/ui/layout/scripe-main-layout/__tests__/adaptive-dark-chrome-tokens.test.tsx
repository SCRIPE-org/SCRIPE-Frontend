import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const ADAPTIVE_CSS = readFileSync(resolve(process.cwd(), "src/shell/adaptive-shell.css"), "utf8");
const ADAPTIVE_SIDEBAR = readFileSync(
  resolve(process.cwd(), "src/core/ui/layout/scripe-main-layout/AdaptiveSidebar.tsx"),
  "utf8",
);
const ADAPTIVE_RAIL_FLYOUT = readFileSync(
  resolve(process.cwd(), "src/core/ui/layout/scripe-main-layout/AdaptiveRailFlyout.tsx"),
  "utf8",
);
const ADAPTIVE_WORKSPACE_SWITCHER = readFileSync(
  resolve(process.cwd(), "src/core/ui/layout/scripe-main-layout/AdaptiveWorkspaceSwitcher.tsx"),
  "utf8",
);
const ADAPTIVE_MOBILE_DRAWER = readFileSync(
  resolve(process.cwd(), "src/core/ui/layout/scripe-main-layout/AdaptiveMobileDrawer.tsx"),
  "utf8",
);
const ADAPTIVE_TOPBAR = readFileSync(
  resolve(process.cwd(), "src/core/ui/layout/scripe-main-layout/AdaptiveTopbar.tsx"),
  "utf8",
);
const ADAPTIVE_MODULE_CSS = readFileSync(
  resolve(process.cwd(), "src/core/ui/layout/scripe-main-layout/scripe-main-layout.module.css"),
  "utf8",
);

const SKELETON_COMPOSITES = readFileSync(
  resolve(process.cwd(), "src/core/ui/skeleton-composites.tsx"),
  "utf8",
);

describe("adaptive-dark-chrome-tokens (SCRIPE-1130 Light Forest Green / Dark True Black)", () => {
  it("defines Light Forest Green rail tokens, two-tone focus ring, and Light #ffffff popover surface", () => {
    expect(ADAPTIVE_CSS).toContain('html[data-shell="adaptive"] [data-nav-chrome="dark"]');
    expect(ADAPTIVE_CSS).not.toContain(
      'html[data-shell="adaptive"]:not([data-high-contrast="true"]) [data-nav-chrome="dark"]',
    );
    expect(ADAPTIVE_CSS).toContain("--nx-popover: #ffffff;");
    expect(ADAPTIVE_CSS).toContain("--nx-surface: #203824;");
    expect(ADAPTIVE_CSS).toContain("--nx-raised: #2b452f;");
    expect(ADAPTIVE_CSS).toContain("--nx-hover: #2b452f;");
    expect(ADAPTIVE_CSS).toContain("--nx-ink: #ffffff;");
    expect(ADAPTIVE_CSS).toContain("--nx-ink-2: #dce8de;");
    expect(ADAPTIVE_CSS).toContain("--nx-ink-3: #b9cdbd;");
    expect(ADAPTIVE_CSS).toContain("--nx-line-hi: #91ab95;");
    expect(ADAPTIVE_CSS).toContain("--nx-focus: 0 0 0 2px #203824, 0 0 0 4px #ffffff;");

    expect(ADAPTIVE_MODULE_CSS).toContain("--adaptive-nav-bg: #203824;");
    expect(ADAPTIVE_MODULE_CSS).toContain("--adaptive-nav-hover: #2b452f;");
    expect(ADAPTIVE_MODULE_CSS).toContain("--adaptive-nav-active: #36523a;");
    expect(ADAPTIVE_MODULE_CSS).toContain("--adaptive-nav-ink: #ffffff;");
    expect(ADAPTIVE_MODULE_CSS).toContain("--adaptive-nav-muted: #dce8de;");
    expect(ADAPTIVE_MODULE_CSS).toContain("--adaptive-nav-faint: #b9cdbd;");
    expect(ADAPTIVE_MODULE_CSS).toContain("--adaptive-nav-border: #91ab95;");
    expect(ADAPTIVE_MODULE_CSS).toContain("--adaptive-nav-focus-gap: #203824;");
    expect(ADAPTIVE_MODULE_CSS).toContain("--adaptive-nav-focus-ring: #ffffff;");
  });

  it("defines Dark True Black rail tokens, elevated #0a0a0a popovers, and two-tone white focus ring", () => {
    expect(ADAPTIVE_CSS).toContain('html[data-shell="adaptive"].dark [data-nav-chrome="dark"]');
    expect(ADAPTIVE_CSS).toContain("--nx-popover: #0a0a0a;");
    expect(ADAPTIVE_CSS).toContain("--nx-surface: #000000;");
    expect(ADAPTIVE_CSS).toContain("--nx-hover: #141414;");
    expect(ADAPTIVE_CSS).toContain("--nx-ink: #f5f5f5;");
    expect(ADAPTIVE_CSS).toContain("--nx-ink-2: #c2c2c2;");
    expect(ADAPTIVE_CSS).toContain("--nx-ink-3: #a3a3a3;");
    expect(ADAPTIVE_CSS).toContain("--nx-line: #222222;");
    expect(ADAPTIVE_CSS).toContain("--nx-line-hi: #808080;");
    expect(ADAPTIVE_CSS).toContain("--nx-focus: 0 0 0 2px #000000, 0 0 0 4px #ffffff;");

    expect(ADAPTIVE_MODULE_CSS).toContain("--adaptive-nav-bg: #000000;");
    expect(ADAPTIVE_MODULE_CSS).toContain("--adaptive-nav-hover: #141414;");
    expect(ADAPTIVE_MODULE_CSS).toContain("--adaptive-nav-active: #1f1f1f;");
    expect(ADAPTIVE_MODULE_CSS).toContain("--adaptive-nav-ink: #f5f5f5;");
    expect(ADAPTIVE_MODULE_CSS).toContain("--adaptive-nav-muted: #c2c2c2;");
    expect(ADAPTIVE_MODULE_CSS).toContain("--adaptive-nav-faint: #a3a3a3;");
    expect(ADAPTIVE_MODULE_CSS).toContain("--adaptive-nav-line: #222222;");
    expect(ADAPTIVE_MODULE_CSS).toContain("--adaptive-nav-border: #808080;");
    expect(ADAPTIVE_MODULE_CSS).toContain("--adaptive-nav-focus-gap: #000000;");
  });

  it("removes hardcoded legacy charcoal hexes from scripe-main-layout.module.css", () => {
    for (const legacyHex of ["#11141b", "#0d0f12", "#252a32", "#303740", "#4a4d52"]) {
      expect(ADAPTIVE_MODULE_CSS.toLowerCase()).not.toContain(legacyHex);
    }
  });

  it("keeps data-nav-chrome='dark' on shell chrome while letting body-mounted menus inherit Light/Dark overlay tokens", () => {
    // Shell rail, brand header, and mobile drawer keep rail chrome
    expect(ADAPTIVE_SIDEBAR).toMatch(/<aside[^>]*data-nav-chrome="dark"/);
    expect(ADAPTIVE_TOPBAR).toContain('data-nav-chrome="dark"');
    expect(ADAPTIVE_MOBILE_DRAWER).toContain('data-nav-chrome="dark"');

    // Body-mounted portaled menus/popovers MUST NOT force dark chrome in Light mode
    expect(ADAPTIVE_SIDEBAR).not.toMatch(/<DropdownMenuContent[^>]*data-nav-chrome="dark"/);
    expect(ADAPTIVE_RAIL_FLYOUT).not.toMatch(/<PopoverContent[^>]*data-nav-chrome="dark"/);
    expect(ADAPTIVE_WORKSPACE_SWITCHER).not.toMatch(/<PopoverContent[^>]*data-nav-chrome="dark"/);
    expect(ADAPTIVE_WORKSPACE_SWITCHER).not.toMatch(/<PopoverContent[^>]*darkChrome/);

    // Portaled Adaptive Shell overlays keep explicit focus-visible & forced-colors parity
    expect(ADAPTIVE_SIDEBAR).toMatch(/<DropdownMenuContent[\s\S]*?data-adaptive-overlay="true"/);
    expect(ADAPTIVE_RAIL_FLYOUT).toMatch(/<PopoverContent[\s\S]*?data-adaptive-overlay="true"/);
    expect(ADAPTIVE_WORKSPACE_SWITCHER).toMatch(
      /<PopoverContent[\s\S]*?data-adaptive-overlay="true"/,
    );
    expect(ADAPTIVE_CSS).toContain(
      'html[data-shell="adaptive"] [data-adaptive-overlay="true"] :focus-visible',
    );
    // Pin buttons inside .flyoutPanel use semantic overlay tokens instead of shell --adaptive-nav-*
    expect(ADAPTIVE_MODULE_CSS).toContain(".flyoutPanel .disclosureBtn");
  });

  it("preserves High-Contrast supremacy and dark-chrome Skeleton surface hooks", () => {
    expect(ADAPTIVE_CSS).toContain(
      'html[data-shell="adaptive"][data-high-contrast="true"] [data-nav-chrome="dark"]',
    );
    expect(ADAPTIVE_CSS).toContain(
      'html[data-shell="adaptive"][data-high-contrast="true"] [data-nav-chrome="dark"] [data-skeleton]',
    );
    // Standalone ShellBootstrapSkeleton renders before ScripeMainLayout mounts,
    // so it must bind to --nx-surface (adaptive-shell.css) rather than CSS-module --adaptive-nav-bg.
    expect(SKELETON_COMPOSITES).not.toContain("--adaptive-nav-bg");
    expect(SKELETON_COMPOSITES).toContain("bg-[var(--nx-surface,#203824)]");
    expect(SKELETON_COMPOSITES).toContain("dark:bg-[var(--nx-surface,#000000)]");
  });
});
