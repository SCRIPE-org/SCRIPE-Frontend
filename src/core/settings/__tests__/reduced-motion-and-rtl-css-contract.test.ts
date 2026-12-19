import fs from "node:fs";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";

const GLOBALS_CSS_PATH = path.resolve(process.cwd(), "src/shell/globals.css");
const SILEO_TOAST_PATH = path.resolve(process.cwd(), "src/core/ui/sileo-toast/sileo-toast.ts");
const SILEO_TOASTER_PATH = path.resolve(process.cwd(), "src/core/ui/sileo-toast/sileo-toaster.tsx");

function extractRuleBlock(css: string, anchorRegex: RegExp): { selector: string; body: string } {
  const match = anchorRegex.exec(css);
  if (!match || match.index === undefined) {
    throw new Error(`Could not locate CSS rule matching ${anchorRegex}`);
  }
  const openBrace = css.indexOf("{", match.index);
  const closeBrace = css.indexOf("}", openBrace);
  return {
    selector: css.slice(match.index, openBrace).trim(),
    body: css.slice(openBrace + 1, closeBrace).trim(),
  };
}

describe("Globals CSS containment, reduced-motion, and Arabic RTL ligature contract", () => {
  afterEach(() => {
    document.body.innerHTML = "";
    document.documentElement.removeAttribute("lang");
    document.documentElement.removeAttribute("dir");
  });

  it("contains zero blanket moderate/high opacity stagger rules or unused nx* entrance keyframes", () => {
    const css = fs.readFileSync(GLOBALS_CSS_PATH, "utf-8");

    expect(css).not.toMatch(
      /:root\[data-animation="(?:moderate|high)"\]\s+(?:main|\.card|tbody|tr|h[1-6]|form|ul|ol|nav|\[role=|\[data-|\.grid|\.space-y-|\.flex)/,
    );
    expect(css).not.toMatch(
      /@keyframes\s+(?:nxFadeUp|nxFadeIn|nxScaleIn|nxSlideInFromLeft|nxSlideInFromRight)\b/,
    );
    expect(css).not.toMatch(
      /\b(?:nxFadeUp|nxFadeIn|nxScaleIn|nxSlideInFromLeft|nxSlideInFromRight)\b/,
    );
  });

  it("preserves reduced-motion rules, --nx-t-* duration tokens, and @media print intact", () => {
    const css = fs.readFileSync(GLOBALS_CSS_PATH, "utf-8");

    expect(css).toMatch(/:root\[data-animation="none"\]\s*\*/);
    expect(css).toMatch(/\[data-reduced-motion="true"\]\s*\*/);
    expect(css).toMatch(/@media\s*\(\s*prefers-reduced-motion:\s*reduce\s*\)/);
    expect(css).toMatch(/:root\[data-animation="minimal"\]\s*\{[^}]*--nx-t-micro:/);
    expect(css).toMatch(/:root\[data-animation="moderate"\]\s*\{[^}]*--nx-t-micro:/);
    expect(css).toMatch(/:root\[data-animation="high"\]\s*\{[^}]*--nx-t-micro:/);
    expect(css).toMatch(/@page\s*\{/);
    expect(css).toMatch(/@media\s+print\s*\{[\s\S]*main#nexus-content/);
  });

  it("declares Arabic cursive ligature letter-spacing: 0 protection and exempts embedded LTR/code spans", () => {
    const css = fs.readFileSync(GLOBALS_CSS_PATH, "utf-8");

    const rootRule = extractRuleBlock(
      css,
      /html\[lang="ar"\],\s*\n?\[lang="ar"\],\s*\n?:lang\(ar\)/,
    );
    expect(rootRule.body).toMatch(/--font-sans:\s*var\(--font-cairo\)/);
    // Must NOT declare unlayered letter-spacing on the bare :lang(ar) font rule, otherwise
    // inherited :lang(ar) overrides layered Tailwind tracking-* on exempt [dir="ltr"] / .font-mono spans.
    expect(rootRule.body).not.toMatch(/letter-spacing\s*:/);

    const exemptionAwareRule = extractRuleBlock(
      css,
      /:is\(html\[lang="ar"\],\s*\[lang="ar"\],\s*:lang\(ar\)\):not\(/,
    );
    expect(exemptionAwareRule.body).toMatch(/letter-spacing:\s*0\s*!important\s*;/);

    document.documentElement.setAttribute("lang", "ar");
    document.documentElement.setAttribute("dir", "rtl");
    document.body.innerHTML = `
      <h1 id="ar-heading" class="tracking-wider">لوحة التحكم</h1>
      <span id="ar-toast" data-sileo-title>تم الحفظ بنجاح</span>
      <code id="ltr-code" class="tracking-wider">API_KEY</code>
      <pre id="ltr-pre" class="tracking-wide">const x = 1;</pre>
      <kbd id="ltr-kbd" class="tracking-wider">Ctrl+K</kbd>
      <samp id="ltr-samp" class="tracking-wide">200 OK</samp>
      <bdi id="ltr-bdi" dir="ltr" class="tracking-wide">⌘K <span id="ltr-bdi-child">K</span></bdi>
      <span id="mono-span" class="font-mono tracking-wider">UUID-123</span>
      <span id="pat-curl-label" dir="ltr" class="font-mono tracking-wider">HTTP / cURL</span>
    `;

    const selector = exemptionAwareRule.selector;
    expect(document.getElementById("ar-heading")?.matches(selector)).toBe(true);
    expect(document.getElementById("ar-toast")?.matches(selector)).toBe(true);

    expect(document.getElementById("ltr-code")?.matches(selector)).toBe(false);
    expect(document.getElementById("ltr-pre")?.matches(selector)).toBe(false);
    expect(document.getElementById("ltr-kbd")?.matches(selector)).toBe(false);
    expect(document.getElementById("ltr-samp")?.matches(selector)).toBe(false);
    expect(document.getElementById("ltr-bdi")?.matches(selector)).toBe(false);
    expect(document.getElementById("ltr-bdi-child")?.matches(selector)).toBe(false);
    expect(document.getElementById("mono-span")?.matches(selector)).toBe(false);
    expect(document.getElementById("pat-curl-label")?.matches(selector)).toBe(false);

    // Direct lang="ar" element inside an English page also matches unless exempt.
    document.documentElement.setAttribute("lang", "en");
    document.documentElement.setAttribute("dir", "ltr");
    document.body.innerHTML = `<span id="inline-ar" lang="ar" class="tracking-wider">مرحبا</span>`;
    expect(document.getElementById("inline-ar")?.matches(selector)).toBe(true);
  });

  it("routes Sileo toast and toaster merging through cn() without bare twMerge imports", () => {
    const toastSrc = fs.readFileSync(SILEO_TOAST_PATH, "utf-8");
    const toasterSrc = fs.readFileSync(SILEO_TOASTER_PATH, "utf-8");

    expect(toastSrc).not.toMatch(/from\s+["']tailwind-merge["']/);
    expect(toasterSrc).not.toMatch(/from\s+["']tailwind-merge["']/);
    expect(toastSrc).toMatch(/import\s*\{\s*cn\s*\}\s*from\s*["']@core\/common\/utils["']/);
    expect(toasterSrc).toMatch(/import\s*\{\s*cn\s*\}\s*from\s*["']@core\/common\/utils["']/);
  });
});
