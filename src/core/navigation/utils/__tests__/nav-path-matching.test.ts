import { describe, expect, it } from "vitest";
import { isNavigationItemActive, type NavigationItem } from "@core/config/navigation";
import {
  findActiveAncestry,
  hasActiveChildWithFallback,
  isMatchWithFallback,
} from "@core/navigation/utils/nav-path-matching";
import { isMatchWithFallback as reExportedIsMatch } from "@core/ui/layout/shared/nav-utils";
import { cn } from "@core/common/utils";

const sampleTree: NavigationItem[] = [
  {
    name: "Administration",
    href: "/admin",
    icon: (() => null) as unknown as NavigationItem["icon"],
    children: [
      {
        name: "Tenants",
        href: "/tenants",
        icon: (() => null) as unknown as NavigationItem["icon"],
      },
      {
        name: "Themes",
        href: "/settings/themes",
        icon: (() => null) as unknown as NavigationItem["icon"],
      },
      {
        name: "Gallery",
        href: "/settings/themes/gallery",
        icon: (() => null) as unknown as NavigationItem["icon"],
      },
    ],
  },
];

describe("nav-path-matching & navigation ESM resolution", () => {
  it("resolves prefix fallback without runtime require() inside isNavigationItemActive", () => {
    expect(isNavigationItemActive(sampleTree[0], "/tenants/abc-123", sampleTree)).toBe(true);
    expect(isMatchWithFallback("/settings/themes", "/settings/themes/gallery", sampleTree)).toBe(
      false,
    );
    expect(hasActiveChildWithFallback(sampleTree[0], "/tenants/abc-123", sampleTree)).toBe(true);
    expect(findActiveAncestry(sampleTree, "/tenants/abc-123")).toEqual([
      "Administration",
      "Tenants",
    ]);
    expect(reExportedIsMatch).toBe(isMatchWithFallback);
  });

  it("deduplicates custom z-index overrides for PopoverContent without regex guards", () => {
    expect(cn("z-popover", "z-sudo-popover")).toBe("z-sudo-popover");
    expect(cn("z-popover", "z-50")).toBe("z-50");
  });
});
