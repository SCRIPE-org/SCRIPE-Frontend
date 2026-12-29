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

  it("defines Dark layered neutral charcoal rail tokens, elevated #16181d popovers, translucent borders, and restrained active nav pills", () => {
    expect(ADAPTIVE_CSS).toContain('html[data-shell="adaptive"].dark [data-nav-chrome="dark"]');
    expect(ADAPTIVE_CSS).toContain("--nx-popover: #16181d;");
    expect(ADAPTIVE_CSS).toContain("--nx-surface: #0a0b0d;");
    expect(ADAPTIVE_CSS).toContain("--nx-hover: #14161b;");
    expect(ADAPTIVE_CSS).toContain("--nx-ink: #f1f3f5;");
    expect(ADAPTIVE_CSS).toContain("--nx-ink-2: #9499a5;");
    expect(ADAPTIVE_CSS).toContain("--nx-ink-3: #848a96;");
    expect(ADAPTIVE_CSS).toContain("--nx-line: rgba(255, 255, 255, 0.07);");
    expect(ADAPTIVE_CSS).toContain("--nx-line-hi: rgba(255, 255, 255, 0.12);");
    expect(ADAPTIVE_CSS).toContain("--nx-focus: 0 0 0 2px #0a0b0d, 0 0 0 4px #b6e61d;");

    expect(ADAPTIVE_MODULE_CSS).toContain("--adaptive-nav-bg: #0a0b0d;");
    expect(ADAPTIVE_MODULE_CSS).toContain("--adaptive-nav-hover: #14161b;");
    expect(ADAPTIVE_MODULE_CSS).toContain("--adaptive-nav-active: #1c1f25;");
    expect(ADAPTIVE_MODULE_CSS).toContain("--adaptive-nav-ink: #f1f3f5;");
    expect(ADAPTIVE_MODULE_CSS).toContain("--adaptive-nav-muted: #9499a5;");
    expect(ADAPTIVE_MODULE_CSS).toContain("--adaptive-nav-faint: #848a96;");
    expect(ADAPTIVE_MODULE_CSS).toContain("--adaptive-nav-line: rgba(255, 255, 255, 0.07);");
    expect(ADAPTIVE_MODULE_CSS).toContain("--adaptive-nav-border: rgba(255, 255, 255, 0.12);");
    expect(ADAPTIVE_MODULE_CSS).toContain("--adaptive-nav-focus-gap: #0a0b0d;");
    expect(ADAPTIVE_MODULE_CSS).toContain("--adaptive-nav-focus-ring: #b6e61d;");
    expect(ADAPTIVE_MODULE_CSS).toContain(":global(html.dark) .navItemActive");
    expect(ADAPTIVE_MODULE_CSS).toContain("rgba(182, 230, 29, 0.08)");
    expect(ADAPTIVE_MODULE_CSS).toContain(":global(html.dark) .railItemActive");
    expect(ADAPTIVE_MODULE_CSS).toContain(":global(html.dark) .flyoutOptionActive");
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
    expect(SKELETON_COMPOSITES).toContain("dark:bg-[var(--nx-surface,#0A0B0D)]");
  });
});
