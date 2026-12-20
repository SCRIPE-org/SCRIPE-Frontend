import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { DEFAULT_PLATFORM_LOGO_URL } from "../tenant-branding-provider";

const PROVIDER_SRC = readFileSync(
  resolve(process.cwd(), "src/core/providers/tenant-branding-provider.tsx"),
  "utf8",
);
const SWITCHER_SRC = readFileSync(
  resolve(process.cwd(), "src/core/ui/layout/scripe-main-layout/AdaptiveWorkspaceSwitcher.tsx"),
  "utf8",
);
const HUB_TOPBAR_SRC = readFileSync(
  resolve(process.cwd(), "src/modules/shared/home/presentation/components/HubTopbar.tsx"),
  "utf8",
);
const LEGACY_HUB_TOPBAR_SRC = readFileSync(
  resolve(process.cwd(), "src/modules/shared/home/presentation/legacy-hub/LegacyHubTopbar.tsx"),
  "utf8",
);
const SW_SRC = readFileSync(resolve(process.cwd(), "public/sw.js"), "utf8");

describe("tenant-branding vector logo default (SCRIPE-816 B3)", () => {
  it("exports /brand/app-logo.svg as DEFAULT_PLATFORM_LOGO_URL", () => {
    expect(DEFAULT_PLATFORM_LOGO_URL).toBe("/brand/app-logo.svg");
  });

  it("derives hasCustomLogo from activeRawLogo && activeResolvedLogo (covers dark-only logos)", () => {
    expect(PROVIDER_SRC).toContain(
      "const hasCustomLogo = Boolean(activeRawLogo && activeResolvedLogo);",
    );
    expect(PROVIDER_SRC).toContain(
      "const vectorLogoUrl = hasCustomLogo ? activeResolvedLogo : DEFAULT_PLATFORM_LOGO_URL;",
    );
    // Keep legacy sentinel so frozen LegacyHubTopbar.tsx:162 is NOT flipped
    expect(PROVIDER_SRC).toContain(
      'const logoUrl = hasCustomLogo ? activeResolvedLogo : "/brand/app-logo-1024.png";',
    );
    expect(LEGACY_HUB_TOPBAR_SRC).toContain('logoUrl !== "/brand/app-logo-1024.png"');
  });

  it("routes AdaptiveWorkspaceSwitcher, HubTopbar, and service worker to /brand/app-logo.svg", () => {
    expect(SWITCHER_SRC).toContain("vectorLogoUrl");
    expect(SWITCHER_SRC).toContain('"/brand/app-logo.svg"');
    expect(HUB_TOPBAR_SRC).toContain("hasCustomLogo");
    expect(HUB_TOPBAR_SRC).toContain("resolvedHubLogo");
    expect(SW_SRC).toContain('"/brand/app-logo.svg"');
    expect(SW_SRC).toContain('"/brand/app-logo-1024.png"');
  });
});
