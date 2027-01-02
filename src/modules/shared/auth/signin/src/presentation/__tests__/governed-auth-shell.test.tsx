import React from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import "@testing-library/jest-dom";
import type { WorkspaceChoice } from "@modules/auth/core/domain/errors/AuthErrors";
import { LoginLayoutRouter } from "../components/LoginLayoutRouter";
import { LoginBranding } from "../components/LoginBranding";
import { CredentialsFormFooter } from "../components/CredentialsFormFooter";
import { WorkspaceCard } from "../components/WorkspaceCard";
import { TenantResolutionErrorView } from "../views/TenantStatusView";
import { resolveEffectiveAuthDarkMode } from "@modules/auth/core/src/presentation/viewmodels/branding/resolveBrandingDisplay";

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

vi.mock("@core/routing/image", () => ({
  default: (props: React.ImgHTMLAttributes<HTMLImageElement>) => (
    <img {...props} alt={props.alt ?? ""} />
  ),
}));

vi.mock("@core/providers/i18n-provider", () => ({
  useI18n: () => ({
    t: (key: string) => key,
    direction: "ltr" as const,
    language: "en" as const,
  }),
}));

vi.mock("@core/providers/theme-provider", () => ({
  useTheme: () => ({ theme: "light", resolvedTheme: "light", setTheme: vi.fn() }),
}));

vi.mock("@core/hooks/use-resolved-file-url", () => ({
  useResolvedFileUrl: (url: string | null | undefined) => url ?? null,
}));

vi.mock("@core/hooks/use-module-locales", () => ({
  useModuleLocales: () => undefined,
}));

describe("Governed Neutral Auth Shell & Realm Hardening (SCRIPE-1113)", () => {
  it("converges legacy builder canvasMode and template keys onto one neutral Auth Shell", () => {
    const legacyBuilderPayload = JSON.stringify({
      canvasMode: "builder",
      canvasPositionMode: "absolute",
      components: [
        {
          id: "evil-box",
          type: "customHtml",
          gridColumn: "1 / 12",
          gridRow: "1 / 4",
          alignment: "left",
          verticalAlignment: "top",
          x: 0,
          y: 0,
          width: 400,
          height: 200,
          props: { html: "SHOULD_NOT_RENDER_CANVAS" },
          zIndex: 1,
          visible: true,
        },
      ],
    });

    const { container } = render(
      <LoginLayoutRouter
        layout={"centered-card" as never}
        slotConfig={
          {
            slots: {
              "login.sidebar.content": [
                { id: "legacy-block", type: "customText", props: { text: "LEGACY_SLOT_BLOCK" } },
              ],
            },
          } as never
        }
        loginBrandingJson={legacyBuilderPayload}
        branding={null}
        formContent={<div data-testid="neutral-auth-form">Sign in form</div>}
        topActions={null}
        footer={null}
        footerSlot={<div data-testid="legacy-footer-slot">LEGACY_FOOTER_SLOT</div>}
        logoSrc="/brand/app-logo.svg"
        logoAlt="SCRIPE"
        companyName="SCRIPE"
        direction="ltr"
        loginStep="credentials"
        t={(k) => k}
      />,
    );

    expect(container.querySelector('[data-auth-shell="neutral"]')).not.toBeNull();
    expect(container.querySelector("[data-auth-campus]")).not.toBeNull();
    expect(container.querySelector(".auth-campus-panel.login-panel")).not.toBeNull();
    expect(screen.getByTestId("neutral-auth-form")).toBeInTheDocument();
    expect(screen.queryByText("SHOULD_NOT_RENDER_CANVAS")).not.toBeInTheDocument();
    expect(screen.queryByText("LEGACY_SLOT_BLOCK")).not.toBeInTheDocument();
    expect(screen.queryByTestId("legacy-footer-slot")).not.toBeInTheDocument();
    expect(container.querySelectorAll("main")).toHaveLength(1);
  });

  it("renders Lucide icons instead of emoji glyphs on default LoginBranding cards", () => {
    const { container } = render(<LoginBranding branding={null} />);
    expect(container.textContent).not.toMatch(/🛡️|🏢|⚡/);
    expect(container.querySelectorAll("svg").length).toBeGreaterThanOrEqual(3);
  });

  it("renders TenantResolutionErrorView with a retry action (distinct from not-found)", () => {
    const onRetry = vi.fn();
    render(<TenantResolutionErrorView onRetry={onRetry} />);

    expect(screen.getByTestId("tenant-resolution-error-view")).toBeInTheDocument();
    fireEvent.click(screen.getByTestId("tenant-resolution-retry-btn"));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it("sanitizes legal links in CredentialsFormFooter to http/https or first-party routes", () => {
    const unsafeJs = ["java", "script:alert(1)"].join("");
    render(
      <CredentialsFormFooter
        isPlatformMode={false}
        arrow="→"
        t={(k) => k}
        termsOfServiceUrl={unsafeJs}
        privacyPolicyUrl="https://ahly.scripe.org/privacy"
      />,
    );

    expect(screen.getByRole("link", { name: "tenantStatus.termsLink" })).toHaveAttribute(
      "href",
      "/terms",
    );
    expect(screen.getByRole("link", { name: "tenantStatus.privacyLink" })).toHaveAttribute(
      "href",
      "https://ahly.scripe.org/privacy",
    );
  });

  it("guides password-required workspace cards to /login when onUnlock is omitted (zero no-op stubs)", () => {
    const ws = {
      tenantId: "t-1",
      tenantName: "Locked Club",
      tenantCode: "LOCK",
      isActivated: true,
      isDisabled: false,
      isLocked: false,
      isPasswordVerified: false,
      isPlatformUser: false,
    } as WorkspaceChoice;

    render(
      <WorkspaceCard
        workspace={ws}
        isThisLoading={false}
        isAnyLoading={false}
        onSelect={vi.fn()}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: /Locked Club/i }));
    const link = screen.getByRole("link", { name: "tenantStatus.signInWithPasswordToUnlock" });
    expect(link).toHaveAttribute("href", "/login");
  });

  it("invokes onSwitchToPassword button instead of same-route /login link when provided (PhoneOtpForm)", () => {
    const onSwitchToPassword = vi.fn();
    const ws = {
      tenantId: "t-2",
      tenantName: "Otp Club",
      tenantCode: "OTP",
      isActivated: true,
      isDisabled: false,
      isLocked: false,
      isPasswordVerified: false,
      isPlatformUser: false,
    } as WorkspaceChoice;

    render(
      <WorkspaceCard
        workspace={ws}
        isThisLoading={false}
        isAnyLoading={false}
        onSelect={vi.fn()}
        onSwitchToPassword={onSwitchToPassword}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: /Otp Club/i }));
    const btn = screen.getByRole("button", { name: "tenantStatus.signInWithPasswordToUnlock" });
    fireEvent.click(btn);
    expect(onSwitchToPassword).toHaveBeenCalledTimes(1);
    expect(
      screen.queryByRole("link", { name: "tenantStatus.signInWithPasswordToUnlock" }),
    ).not.toBeInTheDocument();
  });

  it("honors governedThemeMode in resolveEffectiveAuthDarkMode only when local theme is unset", () => {
    const getItemSpy = vi.spyOn(window.localStorage, "getItem");
    try {
      getItemSpy.mockReturnValue(null);
      expect(resolveEffectiveAuthDarkMode("dark", "light", false)).toBe(true);
      expect(resolveEffectiveAuthDarkMode("light", "dark", false)).toBe(false);
      expect(resolveEffectiveAuthDarkMode("system", "dark", false)).toBe(true);
      expect(resolveEffectiveAuthDarkMode("dark", "light", true)).toBe(false);

      getItemSpy.mockReturnValue("light");
      expect(resolveEffectiveAuthDarkMode("dark", "light", false)).toBe(false);

      getItemSpy.mockImplementation(() => {
        throw new Error("storage unavailable");
      });
      expect(resolveEffectiveAuthDarkMode("dark", "light", false)).toBe(false);
    } finally {
      getItemSpy.mockRestore();
    }
  });
});
