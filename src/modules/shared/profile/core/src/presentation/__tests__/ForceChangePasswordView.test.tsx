import React from "react";
import { render, screen } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { describe, expect, it, vi } from "vitest";

vi.mock("@core/providers/settings-provider", () => ({
  useSettings: () => ({
    showLogo: true,
    logoType: "sparkles",
    logoText: "SCRIPE",
    logoSize: "md",
  }),
}));

vi.mock("@core/providers/tenant-branding-provider", () => ({
  useTenantBranding: () => ({
    logoUrl: null,
  }),
}));

vi.mock("@core/routing/image", () => ({
  default: (props: React.ImgHTMLAttributes<HTMLImageElement>) => (
    // eslint-disable-next-line @next/next/no-img-element
    <img {...props} alt={props.alt ?? ""} />
  ),
}));

vi.mock("@core/routing/link", () => ({
  default: ({
    href,
    children,
    ...rest
  }: React.AnchorHTMLAttributes<HTMLAnchorElement> & { href: string }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));

vi.mock("@core/ui/layout/common/theme-switcher", () => ({
  NxThemeSwitcher: () => (
    <button type="button" data-testid="force-change-theme-switcher">
      Theme
    </button>
  ),
}));

vi.mock("@core/ui/layout/common/language-switcher", () => ({
  LanguageSwitcher: () => (
    <button type="button" data-testid="force-change-language-switcher">
      Lang
    </button>
  ),
}));

vi.mock("../viewmodels/useForceChangePasswordViewModel", () => ({
  useForceChangePasswordViewModel: () => ({
    t: (key: string) => key,
    direction: "ltr" as const,
    username: "AHLY_admin",
    newPassword: "",
    setNewPassword: vi.fn(),
    confirmPassword: "",
    setConfirmPassword: vi.fn(),
    policy: {
      minLength: 12,
      maxLength: 128,
      requireUppercase: true,
      requireLowercase: true,
      requireNumber: true,
      requireSpecial: true,
      historyCount: 5,
      checkBreachedPasswords: true,
      expiryDays: null,
    },
    isPolicyLoading: false,
    policyError: null,
    refetchPolicy: vi.fn(),
    evaluation: {
      rules: [],
      allMet: false,
      passedCount: 0,
      totalCount: 5,
      strengthPercent: 0,
      strengthTier: "empty",
      withinMaxLength: true,
    },
    isSubmitting: false,
    submitError: null,
    passwordsMatch: false,
    showMismatch: false,
    canSubmit: false,
    handleSubmit: vi.fn(),
    handleLogout: vi.fn(),
  }),
}));

import { ForceChangePasswordView } from "../views/ForceChangePasswordView";

describe("ForceChangePasswordView compact chrome header", () => {
  it("renders SCRIPE brand mark alongside NxThemeSwitcher and LanguageSwitcher", () => {
    render(<ForceChangePasswordView />);

    expect(screen.getByAltText("SCRIPE")).toBeInTheDocument();
    expect(screen.getByTestId("force-change-theme-switcher")).toBeInTheDocument();
    expect(screen.getByTestId("force-change-language-switcher")).toBeInTheDocument();
  });
});
