import { describe, expect, it } from "vitest";
import { buildA11yTypographyCss } from "../buildA11yTypographyCss";

describe("buildA11yTypographyCss Arabic RTL, validity, and 200% zoom contract", () => {
  it("sets minFontSize floor on .login-page and small/control selectors without overriding explicit text-2xl headings", () => {
    const css = buildA11yTypographyCss({ "a11y.minFontSize": "18" }, "#4c6200").join("\n");
    expect(css).not.toContain("max(inherit,");
    expect(css).not.toContain("max(1em,");
    expect(css).toContain(".login-page { font-size: max(18px, 1rem) !important; }");
    expect(css).toContain(
      '.login-page :is(input, button, label, .text-xs, .text-sm, .text-base), .login-page :is(p, span, a):not([class*="text-"]) { font-size: max(18px, 1rem) !important; }',
    );
    expect(css).not.toContain(".text-2xl");
  });

  it("uses reflow-safe zoom scaling instead of transform: scale on contentScaling", () => {
    const css = buildA11yTypographyCss({ "a11y.contentScaling": "200" }, "#4c6200").join("\n");
    expect(css).not.toContain("transform: scale(");
    expect(css).toContain("zoom: 2 !important");
    expect(css).toContain("max-width: 100%");
  });

  it("excludes Arabic elements from letter-spacing overrides to preserve cursive ligatures", () => {
    const css = buildA11yTypographyCss({ "a11y.letterSpacing": "2" }, "#4c6200").join("\n");
    expect(css).toContain(":not(:lang(ar))");
    expect(css).toContain(':not([lang="ar"])');
    expect(css).toContain("letter-spacing: 2px !important");
    expect(css).not.toContain(".login-page, .login-page * { letter-spacing:");
  });

  it("retains self-hosted OpenDyslexic WOFF assets and adds Cairo fallback for Arabic text", () => {
    const css = buildA11yTypographyCss({ "a11y.dyslexicFont": "true" }, "#4c6200").join("\n");
    expect(css).toContain("/fonts/open-dyslexic/OpenDyslexic-Regular.woff");
    expect(css).toContain("/fonts/open-dyslexic/OpenDyslexic-Bold.woff");
    expect(css).toContain("font-family: 'OpenDyslexic', var(--font-cairo), sans-serif !important;");
  });

  it("avoids transition: all on reading mask and wraps enhanced tooltips safely at 200% zoom", () => {
    const css = buildA11yTypographyCss(
      { "a11y.readingMask": "true", "a11y.tooltips": "true" },
      "#4c6200",
    ).join("\n");
    expect(css).not.toContain("transition: all");
    expect(css).toContain("transition: top 0.05s linear, height 0.05s linear;");
    expect(css).not.toContain("white-space: nowrap;");
    expect(css).toContain("white-space: normal;");
    expect(css).toContain("max-width: min(20rem, calc(100vw - 2rem));");
  });
});
