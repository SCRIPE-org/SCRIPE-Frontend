import { describe, expect, it } from "vitest";
import { TenantBrandingMapper } from "../../../data/mappers/TenantBrandingMapper";
import {
  finalizeBrandingLogoSrc,
  resolveBrandingDisplayName,
  resolveSafeLegalUrl,
  selectBrandingLogoCandidate,
} from "../viewmodels/branding/resolveBrandingDisplay";

describe("TenantBranding BE #241 parity and display helpers", () => {
  it("maps all governed BE #241 fields while excluding draftBrandingJson from domain state", () => {
    const rawWithDraft = {
      tenantId: "tenant-1",
      name: "Fallback Name",
      companyName: "Company Name",
      displayName: "Governed Display Name",
      logoUrl: "/files/light.png",
      darkLogoUrl: "/files/dark.png",
      faviconUrl: "/files/fav.ico",
      verifiedDomain: "ahly.scripe.org",
      primaryColor: "#112233",
      secondaryColor: "#445566",
      governedThemeMode: "DARK",
      authPagesBrandingJson: '{"pages":{"forgot":{"headline":"Reset"}}}',
      loginTextOverridesJson: '{"submit":"Sign In"}',
      customFeaturesJson: '{"passkeys":true}',
      termsOfServiceUrl: "https://ahly.scripe.org/terms",
      privacyPolicyUrl: "https://ahly.scripe.org/privacy",
      settingsVersion: 7,
      draftBrandingJson: '{"secret":"must-not-leak"}',
      isSafeMode: false,
    };

    const domain = TenantBrandingMapper.toDomain(rawWithDraft as never);

    expect(domain.displayName).toBe("Governed Display Name");
    expect(domain.darkLogoUrl).toBe("/files/dark.png");
    expect(domain.verifiedDomain).toBe("ahly.scripe.org");
    expect(domain.governedThemeMode).toBe("dark");
    expect(domain.authPagesBrandingJson).toBe('{"pages":{"forgot":{"headline":"Reset"}}}');
    expect(domain.loginTextOverridesJson).toBe('{"submit":"Sign In"}');
    expect(domain.customFeaturesJson).toBe('{"passkeys":true}');
    expect(domain.termsOfServiceUrl).toBe("https://ahly.scripe.org/terms");
    expect(domain.privacyPolicyUrl).toBe("https://ahly.scripe.org/privacy");
    expect(domain.settingsVersion).toBe(7);
    expect("draftBrandingJson" in domain).toBe(false);
    expect((domain as unknown as Record<string, unknown>).draftBrandingJson).toBeUndefined();
  });

  it("defaults governedThemeMode to system and falls back displayName safely", () => {
    const domain = TenantBrandingMapper.toDomain({
      tenantId: "tenant-2",
      name: "Acme Club",
      governedThemeMode: "invalid-mode",
      settingsVersion: Number.NaN,
    });

    expect(domain.displayName).toBe("Acme Club");
    expect(domain.governedThemeMode).toBe("system");
    expect(domain.darkLogoUrl).toBeNull();
    expect(domain.settingsVersion).toBe(0);
    expect(resolveBrandingDisplayName(domain)).toBe("Acme Club");
    expect(
      resolveBrandingDisplayName({ displayName: "  ", companyName: null, name: "" }, "SCRIPE"),
    ).toBe("SCRIPE");
  });

  it("selects darkLogoUrl in Dark mode and falls back to logoUrl or default svg", () => {
    const branding = { logoUrl: "/files/light.png", darkLogoUrl: "/files/dark.png" };
    expect(selectBrandingLogoCandidate(branding, true)).toBe("/files/dark.png");
    expect(selectBrandingLogoCandidate(branding, false)).toBe("/files/light.png");
    expect(
      selectBrandingLogoCandidate({ logoUrl: "/files/light.png", darkLogoUrl: null }, true),
    ).toBe("/files/light.png");
    expect(finalizeBrandingLogoSrc("/files/dark.png", "https://cdn.example/dark.png")).toBe(
      "https://cdn.example/dark.png",
    );
    expect(finalizeBrandingLogoSrc(null, "https://cdn.example/ignored.png")).toBe(
      "/brand/app-logo.svg",
    );
  });

  it("accepts only https external URLs and safe app-rooted relative paths", () => {
    expect(resolveSafeLegalUrl("https://tenant.example/terms", "/terms")).toEqual({
      href: "https://tenant.example/terms",
      external: true,
    });
    expect(resolveSafeLegalUrl("http://tenant.example/terms", "/terms")).toEqual({
      href: "/terms",
      external: false,
    });
    expect(resolveSafeLegalUrl("https://user:pass@tenant.example/terms", "/terms")).toEqual({
      href: "/terms",
      external: false,
    });
    expect(resolveSafeLegalUrl("/legal/club-terms", "/terms")).toEqual({
      href: "/legal/club-terms",
      external: false,
    });
    expect(resolveSafeLegalUrl("/../etc/passwd", "/terms")).toEqual({
      href: "/terms",
      external: false,
    });
    const unsafeJsUrl = ["java", "script:alert(1)"].join("");
    expect(resolveSafeLegalUrl(unsafeJsUrl, "/terms")).toEqual({
      href: "/terms",
      external: false,
    });
    expect(resolveSafeLegalUrl("//evil.example/privacy", "/privacy")).toEqual({
      href: "/privacy",
      external: false,
    });
    expect(resolveSafeLegalUrl("data:text/html,<h1>x</h1>", "/privacy")).toEqual({
      href: "/privacy",
      external: false,
    });
  });
});
