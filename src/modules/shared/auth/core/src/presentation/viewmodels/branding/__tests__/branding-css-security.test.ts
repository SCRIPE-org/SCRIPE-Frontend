import { describe, it, expect } from "vitest";
import { sanitizeBrandingCss as coreSanitizeBrandingCss } from "@core/common/sanitize";
import { sanitizeBrandingCss, sanitizeCssUrl, sanitizeCssValue } from "../sanitizeBrandingCss";

describe("CSS and branding sanitization containment", () => {
  it("exports unified sanitizeBrandingCss from both core and auth branding module", () => {
    expect(sanitizeBrandingCss("color: #C6FF00;")).toBe(coreSanitizeBrandingCss("color: #C6FF00;"));
  });

  it("strips CSS injection vectors, escape obfuscations, style breakouts, and dangerous at-rules", () => {
    const vectors = [
      '@import url("https://evil.com/steal.css"); .ok { color: red; }',
      '@import "https://evil.com/no-semi.css"\n.ok { color: red; }',
      "@\\69 mport url(https://evil.com/hex.css); .ok { color: red; }",
      '@namespace url("https://evil.com/ns"); .ok { color: red; }',
      "div { background: \\6a avascript:alert(1); }",
      "div { width: expression(alert(1)); }",
      "div { width: ex/*split*/pression(alert(1)); }",
      "div { behavior: url(https://evil.com/xss.htc); }",
      "div { -moz-binding: url(https://evil.com/xbl#xss); }",
      "</style><script>alert(1)</script><style>",
      "</\\73tyle><svg onload=alert(1)>",
      "div { background: url(data:image/svg+xml;base64,PHN2Zz4=); }",
      "div { background: \\75\\72\\6c(https://evil.com/leak.png); }",
      "div { background-image: image-set(url(https://evil.com/a.png) 1x, url(https://evil.com/b.png) 2x); }",
      "div { background-image: -webkit-image-set(url(https://evil.com/a.png) 1x); }",
      "div { background-image: cross-fade(url(https://evil.com/a.png), url(https://evil.com/b.png), 50%); }",
    ];

    for (const payload of vectors) {
      const cleaned = sanitizeBrandingCss(payload);
      expect(cleaned.toLowerCase()).not.toContain("@import");
      expect(cleaned.toLowerCase()).not.toContain("@namespace");
      expect(cleaned.toLowerCase()).not.toContain("javascript:");
      expect(cleaned.toLowerCase()).not.toContain("expression(");
      expect(cleaned.toLowerCase()).not.toContain("behavior:");
      expect(cleaned.toLowerCase()).not.toContain("-moz-binding:");
      expect(cleaned.toLowerCase()).not.toContain("</style");
      expect(cleaned.toLowerCase()).not.toContain("<script");
      expect(cleaned.toLowerCase()).not.toContain("data:image/svg+xml");
      expect(cleaned.toLowerCase()).not.toContain("evil.com");
      expect(cleaned.toLowerCase()).not.toContain("image-set(");
      expect(cleaned.toLowerCase()).not.toContain("cross-fade(");
    }
  });

  it("rejects arbitrary external https:// and arbitrary relative paths in sanitizeCssUrl while preserving allowlisted SCRIPE assets", () => {
    const blockedUrls = [
      "https://evil.com/tracker.png",
      "https://attacker.example/bg.webp",
      "//evil.com/protocol-relative.png",
      "/api/v1/auth/logout",
      "/admin/users/export",
      "javascript:alert(1)",
      "vbscript:msgbox(1)",
      "data:image/svg+xml;base64,PHN2Zz4=",
      "data:text/html,<script>alert(1)</script>",
      "/brand/logo.png\\bad",
    ];

    for (const url of blockedUrls) {
      expect(sanitizeCssUrl(url)).toBeNull();
    }

    const allowedUrls = [
      "https://cdn.scripe.org/bg.webp",
      "https://media.scripe.org/tenants/logo.png",
      "/brand/app-logo-1024.png",
      "/api/files/tenant-banner-1",
      "data:image/png;base64,iVBORw0KGgo=",
    ];

    for (const url of allowedUrls) {
      expect(sanitizeCssUrl(url)).toBe(url);
    }
  });

  it("rejects CSS escape backslashes, breakout chars, and function wrappers in sanitizeCssValue", () => {
    expect(sanitizeCssValue("#C6FF00")).toBe("#C6FF00");
    expect(sanitizeCssValue("rgba(10, 20, 30, 0.5)")).toBe("rgba(10, 20, 30, 0.5)");
    expect(sanitizeCssValue("\\6aavascript:alert(1)")).toBe("");
    expect(sanitizeCssValue("red; } body { display: none")).toBe("");
    expect(sanitizeCssValue("image-set(url('/brand/a.png') 1x)")).toBe("");
    expect(sanitizeCssValue("cross-fade(url('/brand/a.png'), #000, 50%)")).toBe("");
    expect(sanitizeCssValue("url(https://evil.com/pixel.png)")).toBe("");
  });

  it("permits HTTPS upload URLs matching NEXT_PUBLIC_File_URL while blocking other external hosts", () => {
    const prev = process.env.NEXT_PUBLIC_File_URL;
    process.env.NEXT_PUBLIC_File_URL = "https://uploads.club.example/files";
    try {
      expect(sanitizeCssUrl("https://uploads.club.example/uploads/tenant-bg.webp")).toBe(
        "https://uploads.club.example/uploads/tenant-bg.webp",
      );
      expect(sanitizeCssUrl("https://evil.example/uploads/tenant-bg.webp")).toBeNull();
    } finally {
      if (prev === undefined) {
        delete process.env.NEXT_PUBLIC_File_URL;
      } else {
        process.env.NEXT_PUBLIC_File_URL = prev;
      }
    }
  });
});
