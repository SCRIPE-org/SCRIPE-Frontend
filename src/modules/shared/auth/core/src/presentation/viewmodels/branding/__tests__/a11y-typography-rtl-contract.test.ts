import { describe, expect, it } from "vitest";
import { buildA11yTypographyCss } from "../buildA11yTypographyCss";

describe("buildA11yTypographyCss Arabic RTL, validity, and 200% zoom contract", () => {
  it("emits no minFontSize override CSS when token is unset or at the default 14px threshold", () => {
    for (const tokens of [{}, { "a11y.minFontSize": "14" }]) {
      const css = buildA11yTypographyCss(tokens, "#4c6200").join("\n");
      expect(css).not.toContain("Min Font Size");
      expect(css).not.toContain(".login-page { font-size:");
    }
  });

  it("preserves larger heading, control, and inherited span font sizes while flooring controls and small-parent text (e.g. CredentialsFormFooter)", () => {
    const css = buildA11yTypographyCss({ "a11y.minFontSize": "18" }, "#4c6200").join("\n");
    expect(css).not.toContain("max(inherit,");
    expect(css).not.toContain("max(1em,");
    expect(css).not.toContain(':is(p, span, a):not([class*="text-"])');
    expect(css).toContain(".login-page { font-size: max(18px, 1rem) !important; }");

    const floorRule = css.split("\n").find((line) => line.startsWith(".login-page :is("));
    expect(floorRule).toBeDefined();
    expect(floorRule).toContain("font-size: max(18px, 1rem) !important;");
    const floorSelector = floorRule!.slice(0, floorRule!.indexOf(" {"));

    const styleEl = document.createElement("style");
    styleEl.textContent = `.text-lg { font-size: 18px; } .text-2xl { font-size: 24px; } .text-xs { font-size: 12px; }\n${css}`;
    const container = document.createElement("div");
    container.className = "login-page";
    container.innerHTML = [
      '<a class="text-lg"><span data-testid="cta-label">Continue</span></a>',
      '<h2><span data-testid="h2-child">Heading</span></h2>',
      '<p class="vault-hero-headline" data-testid="vault-hero" style="font-size: 48px"><span data-testid="vault-hero-child"><span data-testid="vault-hero-accent">OS</span></span></p>',
      '<p class="text-2xl" data-testid="heading">Welcome</p>',
      '<input class="text-lg" data-testid="otp-input" />',
      '<p class="text-xs" data-testid="hint">Helper</p>',
      '<button data-testid="submit-btn">Sign in</button>',
      '<div style="font-size: 12px"><span data-testid="footer-copy">New here?</span><nav class="text-[11px]"><a data-testid="legal-link">Terms</a></nav><span class="inline-flex" style="font-size: 10px" data-testid="status-pill">systems · operational</span></div>',
    ].join("");
    document.head.appendChild(styleEl);
    document.body.appendChild(container);

    try {
      const ctaSpan = container.querySelector('[data-testid="cta-label"]')!;
      const h2Child = container.querySelector('[data-testid="h2-child"]')!;
      const vaultHero = container.querySelector('[data-testid="vault-hero"]')!;
      const vaultHeroChild = container.querySelector('[data-testid="vault-hero-child"]')!;
      const vaultHeroAccent = container.querySelector('[data-testid="vault-hero-accent"]')!;
      const heading = container.querySelector('[data-testid="heading"]')!;
      const otpInput = container.querySelector('[data-testid="otp-input"]')!;
      const hint = container.querySelector('[data-testid="hint"]')!;
      const submitBtn = container.querySelector('[data-testid="submit-btn"]')!;
      const footerCopy = container.querySelector('[data-testid="footer-copy"]')!;
      const legalLink = container.querySelector('[data-testid="legal-link"]')!;
      const statusPill = container.querySelector('[data-testid="status-pill"]')!;

      expect(ctaSpan.matches(floorSelector)).toBe(false);
      expect(window.getComputedStyle(ctaSpan).fontSize).toBe("18px");
      expect(h2Child.matches(floorSelector)).toBe(false);
      expect(vaultHero.matches(floorSelector)).toBe(false);
      expect(vaultHeroChild.matches(floorSelector)).toBe(false);
      expect(vaultHeroAccent.matches(floorSelector)).toBe(false);
      expect(window.getComputedStyle(vaultHero).fontSize).toBe("48px");
      expect(heading.matches(floorSelector)).toBe(false);
      expect(window.getComputedStyle(heading).fontSize).toBe("24px");
      expect(otpInput.matches(floorSelector)).toBe(false);
      expect(window.getComputedStyle(otpInput).fontSize).toBe("18px");
      expect(hint.matches(floorSelector)).toBe(true);
      expect(submitBtn.matches(floorSelector)).toBe(true);
      expect(footerCopy.matches(floorSelector)).toBe(true);
      expect(legalLink.matches(floorSelector)).toBe(true);
      expect(statusPill.matches(floorSelector)).toBe(true);
    } finally {
      styleEl.remove();
      container.remove();
    }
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
