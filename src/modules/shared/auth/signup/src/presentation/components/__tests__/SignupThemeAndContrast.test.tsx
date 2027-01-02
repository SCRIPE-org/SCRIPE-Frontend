import React from "react";
import { render, screen, fireEvent } from "@testing-library/react";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import "@testing-library/jest-dom";
import { LIGHT_THEME } from "@core/ui/tokens/brand";
import { SignupThemeProvider } from "@core/providers/signup-theme";
import { SignupShell, getSceneForSignupPhase } from "../common/SignupShell";
import { OptionGrid } from "../discovery/OptionGrid";

const setThemeMock = vi.fn();
const setLanguageMock = vi.fn();
let currentResolvedTheme: "light" | "dark" = "light";

vi.mock("@core/providers/theme-provider", () => ({
  useTheme: () => ({
    resolvedTheme: currentResolvedTheme,
    setTheme: setThemeMock,
  }),
}));

vi.mock("@core/routing/link", () => ({
  default: ({
    href,
    children,
    ...props
  }: React.AnchorHTMLAttributes<HTMLAnchorElement> & { href: string }) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}));

vi.mock("@core/providers/i18n-provider", () => ({
  useI18n: () => ({
    t: (key: string) => key,
    direction: "ltr" as const,
    language: "en" as const,
    isRtl: false,
    setLanguage: setLanguageMock,
  }),
}));

vi.mock("@core/providers/settings-provider", () => ({
  useSettings: () => ({
    buttonStyle: "default",
    borderRadius: "default",
    animationLevel: "default",
  }),
}));

describe("SignupThemeProvider, SignupShell, and OptionGrid — Auth Campus parity & contrast", () => {
  const originalMatchMedia = window.matchMedia;

  beforeEach(() => {
    currentResolvedTheme = "light";
    setThemeMock.mockClear();
    setLanguageMock.mockClear();
  });

  afterEach(() => {
    Object.defineProperty(window, "matchMedia", {
      writable: true,
      configurable: true,
      value: originalMatchMedia,
    });
  });

  it("maps every signup wizard phase to its expected Auth Campus scene", () => {
    expect(getSceneForSignupPhase("welcome")).toBe("landing");
    expect(getSceneForSignupPhase("discovery")).toBe("discovery");
    expect(getSceneForSignupPhase("plan")).toBe("plans");
    expect(getSceneForSignupPhase("account")).toBe("account");
    expect(getSceneForSignupPhase("contact-sales")).toBe("account");
    expect(getSceneForSignupPhase("verification")).toBe("verify");
    expect(getSceneForSignupPhase("workspace")).toBe("workspace");
    expect(getSceneForSignupPhase("review")).toBe("review");
    expect(getSceneForSignupPhase("provisioning")).toBe("success");
    expect(getSceneForSignupPhase("complete")).toBe("success");
  });

  it("renders SignupShell safely when window.matchMedia is undefined and exposes campus root + single main + h-14 header", () => {
    Object.defineProperty(window, "matchMedia", {
      writable: true,
      configurable: true,
      value: undefined,
    });

    const { container } = render(
      <SignupThemeProvider>
        <SignupShell phase="discovery" phaseLabel="Discovery">
          <div>Wizard step content</div>
        </SignupShell>
      </SignupThemeProvider>,
    );

    const campusRoot = container.querySelector("[data-auth-campus]");
    expect(campusRoot).not.toBeNull();
    expect(campusRoot).toHaveAttribute("data-theme", "light");

    const mains = container.querySelectorAll("main");
    expect(mains).toHaveLength(1);
    expect(mains[0]).toHaveAttribute("id", "signup-content");

    const header = container.querySelector("header");
    expect(header?.className).toContain("h-14");

    const themeButton = screen.getByRole("button", { name: "signup.shell.themeToDark" });
    fireEvent.click(themeButton);
    expect(setThemeMock).toHaveBeenCalledWith("dark");

    const langButton = screen.getByRole("button", { name: "signup.shell.switchLanguage" });
    fireEvent.click(langButton);
    expect(setLanguageMock).toHaveBeenCalledWith("ar");
  });

  it("pairs selected OptionGrid indicator with Signal Lime gradientCta and Ink foreground in Light mode", () => {
    render(
      <SignupThemeProvider>
        <OptionGrid
          options={[
            {
              value: "club",
              label: "Football Club",
              sublabel: "Multi-pitch operations",
              iconKey: "Trophy",
              sortOrder: 1,
              signalWeight: 10,
              relevanceBoost: 0,
              conditions: [],
            },
            {
              value: "academy",
              label: "Youth Academy",
              sublabel: "Training & rosters",
              iconKey: "Users",
              sortOrder: 2,
              signalWeight: 8,
              relevanceBoost: 0,
              conditions: [],
            },
          ]}
          selectedValues={["club"]}
          isSingleSelect={true}
          isMaxReached={false}
          topPriority={null}
          topLabel="Top priority"
          onToggle={vi.fn()}
        />
      </SignupThemeProvider>,
    );

    const selectedBtn = screen.getByRole("button", { name: /Football Club/i });
    expect(selectedBtn).toHaveAttribute("aria-pressed", "true");

    const checkCircle = selectedBtn.querySelector("span[aria-hidden='true']");
    expect(checkCircle).not.toBeNull();
    expect(LIGHT_THEME.gradientCta).toContain("#C6FF00");
    expect(LIGHT_THEME.accentContrast).toBe("#0B0D10");
    expect(checkCircle).toHaveStyle({ color: "rgb(11, 13, 16)" });
    const inlineStyle = checkCircle?.getAttribute("style") ?? "";
    expect(inlineStyle).toContain("rgb(198, 255, 0)");
    expect(inlineStyle).not.toContain("rgb(76, 98, 0)");
  });
});
