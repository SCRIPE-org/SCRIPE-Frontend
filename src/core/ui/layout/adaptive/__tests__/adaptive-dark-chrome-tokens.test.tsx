import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const ADAPTIVE_CSS = readFileSync(resolve(process.cwd(), "src/shell/adaptive-shell.css"), "utf8");
const ADAPTIVE_SIDEBAR = readFileSync(
  resolve(process.cwd(), "src/core/ui/layout/adaptive/AdaptiveSidebar.tsx"),
  "utf8",
);
const ADAPTIVE_MODULE_CSS = readFileSync(
  resolve(process.cwd(), "src/core/ui/layout/adaptive/adaptive-shell.module.css"),
  "utf8",
);

describe("adaptive-dark-chrome-tokens (SCRIPE-816 B2/M3)", () => {
  it("keeps #c6ff00 focus and visible borders on dark nav chrome even in HC Light", () => {
    // Must NOT exclude [data-high-contrast="true"] (prevents #354500 on #11141b = 1.76:1)
    expect(ADAPTIVE_CSS).toContain('html[data-shell="adaptive"] [data-nav-chrome="dark"]');
    expect(ADAPTIVE_CSS).not.toContain(
      'html[data-shell="adaptive"]:not([data-high-contrast="true"]) [data-nav-chrome="dark"]',
    );
    expect(ADAPTIVE_CSS).toContain("--nx-focus: 0 0 0 2px #11141b, 0 0 0 4px #c6ff00;");
    expect(ADAPTIVE_CSS).toContain("--nx-line-hi: #6e7681;");
    expect(ADAPTIVE_CSS).toContain(
      'html[data-shell="adaptive"][data-high-contrast="true"] [data-nav-chrome="dark"]',
    );
    expect(ADAPTIVE_CSS).toContain("--nx-focus: 0 0 0 2px #0d0d0e, 0 0 0 4px #c6ff00;");
    expect(ADAPTIVE_CSS).toContain("--nx-line-hi: #9ca4af;");
    expect(ADAPTIVE_MODULE_CSS).toContain("outline: 2px solid #c6ff00;");
  });

  it("stamps data-nav-chrome='dark' on the portaled AdaptiveSidebar footer DropdownMenuContent", () => {
    expect(ADAPTIVE_SIDEBAR).toMatch(/<DropdownMenuContent[^>]*data-nav-chrome="dark"/);
  });
});
