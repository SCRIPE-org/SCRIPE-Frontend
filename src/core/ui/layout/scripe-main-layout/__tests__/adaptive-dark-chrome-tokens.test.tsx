import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const ADAPTIVE_CSS = readFileSync(resolve(process.cwd(), "src/shell/adaptive-shell.css"), "utf8");
const ADAPTIVE_SIDEBAR = readFileSync(
  resolve(process.cwd(), "src/core/ui/layout/scripe-main-layout/AdaptiveSidebar.tsx"),
  "utf8",
);
const ADAPTIVE_MODULE_CSS = readFileSync(
  resolve(process.cwd(), "src/core/ui/layout/scripe-main-layout/scripe-main-layout.module.css"),
  "utf8",
);

describe("adaptive-dark-chrome-tokens (SCRIPE-816 B2/M3)", () => {
  it("keeps #c6ff00 focus and visible borders on dark nav chrome even in HC Light", () => {
    // Must NOT exclude [data-high-contrast="true"] (prevents #354500 on #11141b = 1.76:1)
    expect(ADAPTIVE_CSS).toContain('html[data-shell="adaptive"] [data-nav-chrome="dark"]');
    expect(ADAPTIVE_CSS).not.toContain(
      'html[data-shell="adaptive"]:not([data-high-contrast="true"]) [data-nav-chrome="dark"]',
    );
    expect(ADAPTIVE_CSS).toContain("--nx-popover: #11141b;");
    expect(ADAPTIVE_CSS).toContain("--nx-surface: #11141b;");
    expect(ADAPTIVE_CSS).toContain("--nx-raised: #20252c;");
    expect(ADAPTIVE_CSS).toContain("--nx-hover: #20252c;");
    expect(ADAPTIVE_CSS).toContain("--nx-ink: #f6f7f8;");
    expect(ADAPTIVE_CSS).toContain("--nx-ink-2: #c4c8ce;");
    expect(ADAPTIVE_CSS).toContain("--nx-ink-3: #909691;");
    expect(ADAPTIVE_CSS).toContain("--nx-accent: #c6ff00;");
    expect(ADAPTIVE_CSS).toContain(
      "--nx-accent-wash: color-mix(in oklch, #c6ff00 14%, transparent);",
    );
    expect(ADAPTIVE_CSS).toContain("--nx-selected: var(--nx-accent-wash);");
    expect(ADAPTIVE_CSS).toContain("--nx-line: #343941;");
    expect(ADAPTIVE_CSS).toContain("--nx-line-hi: #6e7681;");
    expect(ADAPTIVE_CSS).toContain("--nx-focus: 0 0 0 2px #11141b, 0 0 0 4px #c6ff00;");
    expect(ADAPTIVE_CSS).toContain('html[data-shell="adaptive"].dark [data-nav-chrome="dark"]');
    expect(ADAPTIVE_CSS).toContain("--nx-popover: #0d0f12;");
    expect(ADAPTIVE_CSS).toContain(
      'html[data-shell="adaptive"][data-high-contrast="true"] [data-nav-chrome="dark"]',
    );
    expect(ADAPTIVE_CSS).toContain("--nx-popover: #0d0d0e;");
    expect(ADAPTIVE_CSS).toContain("--nx-ink-3: #c8ccc7;");
    expect(ADAPTIVE_CSS).toContain("--nx-line: #9ca4af;");
    expect(ADAPTIVE_CSS).toContain("--nx-line-hi: #9ca4af;");
    expect(ADAPTIVE_CSS).toContain("--nx-focus: 0 0 0 2px #0d0d0e, 0 0 0 4px #c6ff00;");
    expect(ADAPTIVE_MODULE_CSS).toContain("outline: 2px solid #c6ff00;");
  });

  it("stamps data-nav-chrome='dark' on the portaled AdaptiveSidebar footer DropdownMenuContent", () => {
    expect(ADAPTIVE_SIDEBAR).toMatch(/<DropdownMenuContent[^>]*data-nav-chrome="dark"/);
  });

  it("overrides --nx-raised-2 and HC borders for dark-chrome Skeleton surfaces across themes", () => {
    expect(ADAPTIVE_CSS).toContain("--nx-raised-2: #2a303a;");
    expect(ADAPTIVE_CSS).toContain("--nx-raised-2: #1f242c;");
    expect(ADAPTIVE_CSS).toContain("--nx-raised-2: #24262b;");
    expect(ADAPTIVE_CSS).toContain(
      'html[data-shell="adaptive"][data-high-contrast="true"] [data-nav-chrome="dark"] [data-skeleton]',
    );
  });
});
