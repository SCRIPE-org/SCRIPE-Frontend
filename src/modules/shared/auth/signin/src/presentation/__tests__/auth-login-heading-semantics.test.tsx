import React from "react";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import "@testing-library/jest-dom/vitest";
import { CredentialsFormHeader } from "../components/CredentialsFormHeader";
import { VaultLayout } from "../components/layouts/VaultLayout";
import { PostCredentialWorkspaceSelector } from "../components/PostCredentialWorkspaceSelector";
import { MagicLinkRequestForm } from "../components/MagicLinkRequestForm";
import { MagicLinkSentScreen } from "../components/MagicLinkSentScreen";
import { PhoneOtpForm } from "../components/PhoneOtpForm";
import { PasskeyPrompt } from "../components/PasskeyPrompt";
import { QrSignInView } from "../components/QrSignInView";
import { TwoFactorForm } from "../components/TwoFactorForm";

const mockPhoneOtpVm = vi.hoisted(() => ({
  step: "phone" as "phone" | "code" | "workspace-selection",
  phone: "+201000000000",
  code: "",
  isLoading: false,
  error: "",
  cooldown: 0,
  shakeKey: 0,
  availableWorkspaces: [],
  setPhone: vi.fn(),
  setCode: vi.fn(),
  requestOtp: vi.fn(),
  verifyOtp: vi.fn(),
  selectWorkspace: vi.fn(),
  resendOtp: vi.fn(),
  changeNumber: vi.fn(),
}));

const mockPasskeyVm = vi.hoisted(() => ({
  isLoading: false,
  error: "",
  isSupported: true,
  authenticateWithPasskey: vi.fn(),
}));

const mockQrVm = vi.hoisted(() => ({
  sessionId: "qr-1",
  qrData: "",
  status: "pending" as const,
  error: "",
  isCreating: true,
  timeLeft: 300,
  statusInfo: { svgIcon: null, label: "Waiting", color: "inherit" },
  createSession: vi.fn(),
  formatTime: () => "05:00",
}));

vi.mock("@core/providers/i18n-provider", () => ({
  useI18n: () => ({
    t: (key: string) => key,
    direction: "ltr" as const,
    language: "en" as const,
    isRtl: false,
  }),
}));

vi.mock("@core/routing/image", () => ({
  default: (props: React.ImgHTMLAttributes<HTMLImageElement>) => (
    <img {...props} alt={props.alt ?? ""} />
  ),
}));

vi.mock("@core/providers/theme-provider", () => ({
  useTheme: () => ({
    theme: "dark",
    resolvedTheme: "dark",
    setTheme: vi.fn(),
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

vi.mock("@core/ui/layout/common/language-switcher", () => ({
  LanguageSwitcher: () => <button type="button">Lang</button>,
}));

vi.mock("@core/ui/layout/common/theme-switcher", () => ({
  ThemeSwitcher: () => <button type="button">Theme</button>,
}));

vi.mock("../viewmodels/usePhoneOtpViewModel", () => ({
  usePhoneOtpViewModel: () => mockPhoneOtpVm,
}));

vi.mock("../viewmodels/usePasskeyLoginViewModel", () => ({
  usePasskeyLoginViewModel: () => mockPasskeyVm,
}));

vi.mock("../viewmodels/useQrSignInViewModel", () => ({
  useQrSignInViewModel: () => mockQrVm,
}));

function expectSingleVisibleH1WithoutSkips(container: HTMLElement) {
  const h1s = container.querySelectorAll("h1");
  expect(h1s).toHaveLength(1);
  expect(container.querySelectorAll("h2, h3, h4, h5, h6")).toHaveLength(0);
  expect(container.querySelectorAll(".hidden.lg\\:flex h1")).toHaveLength(0);
  expect(container.querySelectorAll(".lg\\:hidden h1")).toHaveLength(0);
  expect(container.querySelector("main h1")).toBe(h1s[0]);
  return h1s[0];
}

function renderInVault(formContent: React.ReactNode, direction: "ltr" | "rtl" = "ltr") {
  return render(
    <VaultLayout
      branding={{ loginHeadline: "Hero Headline", loginSubtitle: "Hero Subtitle" } as never}
      slotConfig={{ slots: {} } as never}
      companyName="SCRIPE Club"
      logoSrc="/brand/app-logo.svg"
      logoAlt="SCRIPE"
      direction={direction}
      loginStep="credentials"
      formContent={formContent}
      topActions={null}
      footer={null}
      footerSlot={null}
      t={(key) => key}
    />,
  );
}

describe("Login heading semantics across breakpoints and auth steps (SCRIPE-1121)", () => {
  it("exposes exactly one visible <h1> inside VaultLayout <main> in LTR and RTL without desktop/mobile duplicates", () => {
    const ltr = renderInVault(<CredentialsFormHeader t={(k) => k} />, "ltr");
    const ltrH1 = expectSingleVisibleH1WithoutSkips(ltr.container);
    expect(ltrH1).toHaveTextContent("signinCampus.welcomeBack");
    expect(ltr.container.querySelector("[data-auth-campus]")).toHaveAttribute("dir", "ltr");
    ltr.unmount();

    const rtl = renderInVault(<CredentialsFormHeader t={(k) => k} />, "rtl");
    const rtlH1 = expectSingleVisibleH1WithoutSkips(rtl.container);
    expect(rtlH1).toHaveTextContent("signinCampus.welcomeBack");
    expect(rtl.container.querySelector("[data-auth-campus]")).toHaveAttribute("dir", "ltr");
  });

  it("promotes PostCredentialWorkspaceSelector heading to <h1> while preserving aria-labelledby", () => {
    const { container } = renderInVault(
      <PostCredentialWorkspaceSelector
        email="coach@ahly.eg"
        workspaces={[]}
        onSelect={vi.fn()}
        onBack={vi.fn()}
      />,
    );

    const h1 = expectSingleVisibleH1WithoutSkips(container);
    expect(h1).toHaveAttribute("id", "workspace-selector-heading");
    expect(screen.getByRole("region", { name: "auth.workspaceSelection.heading" })).toBeVisible();
  });

  it("promotes MagicLinkRequestForm and MagicLinkSentScreen headings to <h1>", () => {
    const req = renderInVault(
      <MagicLinkRequestForm isLoading={false} error="" onBack={vi.fn()} onSubmit={vi.fn()} isRTL={false} />,
    );
    expect(expectSingleVisibleH1WithoutSkips(req.container)).toHaveTextContent(
      "signinCampus.methods.magicTitle",
    );
    req.unmount();

    const sent = renderInVault(
      <MagicLinkSentScreen email="coach@ahly.eg" onBack={vi.fn()} onResend={vi.fn()} isRTL={false} />,
    );
    expect(expectSingleVisibleH1WithoutSkips(sent.container)).toHaveTextContent(
      "signinCampus.methods.magicCheckInbox",
    );
  });

  it("promotes PhoneOtpForm headings across phone, code, and workspace-selection steps", () => {
    mockPhoneOtpVm.step = "phone";
    const phoneView = renderInVault(<PhoneOtpForm onSuccess={vi.fn()} onBack={vi.fn()} isRTL={false} />);
    expect(expectSingleVisibleH1WithoutSkips(phoneView.container)).toHaveTextContent(
      "signinCampus.methods.phoneTitle",
    );
    phoneView.unmount();

    mockPhoneOtpVm.step = "code";
    const codeView = renderInVault(<PhoneOtpForm onSuccess={vi.fn()} onBack={vi.fn()} isRTL={false} />);
    expect(expectSingleVisibleH1WithoutSkips(codeView.container)).toHaveTextContent(
      "signinCampus.methods.phoneEnterCode",
    );
    codeView.unmount();

    mockPhoneOtpVm.step = "workspace-selection";
    const wsView = renderInVault(<PhoneOtpForm onSuccess={vi.fn()} onBack={vi.fn()} isRTL={false} />);
    expect(expectSingleVisibleH1WithoutSkips(wsView.container)).toHaveTextContent(
      "auth.workspaceSelection.heading",
    );
    mockPhoneOtpVm.step = "phone";
  });

  it("promotes PasskeyPrompt headings in both supported and unsupported states", () => {
    mockPasskeyVm.isSupported = true;
    const supported = renderInVault(
      <PasskeyPrompt onSuccess={vi.fn()} onBack={vi.fn()} isRTL={false} />,
    );
    expect(expectSingleVisibleH1WithoutSkips(supported.container)).toHaveTextContent(
      "signinCampus.methods.passkeyTitle",
    );
    supported.unmount();

    mockPasskeyVm.isSupported = false;
    const unsupported = renderInVault(
      <PasskeyPrompt onSuccess={vi.fn()} onBack={vi.fn()} isRTL={false} />,
    );
    expect(expectSingleVisibleH1WithoutSkips(unsupported.container)).toHaveTextContent(
      "auth.passkey.notSupportedTitle",
    );
    mockPasskeyVm.isSupported = true;
  });

  it("promotes QrSignInView and TwoFactorForm headings to <h1>", () => {
    const qr = renderInVault(<QrSignInView onSuccess={vi.fn()} onBack={vi.fn()} isRTL={false} />);
    expect(expectSingleVisibleH1WithoutSkips(qr.container)).toHaveTextContent(
      "signinCampus.methods.qrTitle",
    );
    qr.unmount();

    const tfa = renderInVault(
      <TwoFactorForm
        twoFactorCode=""
        setTwoFactorCode={vi.fn()}
        useBackupCode={false}
        isVerifying2FA={false}
        error=""
        isRTL={false}
        handleVerify2FA={vi.fn()}
        toggleBackupCode={vi.fn()}
        goBackToCredentials={vi.fn()}
      />,
    );
    expect(expectSingleVisibleH1WithoutSkips(tfa.container)).toHaveTextContent("auth.twoFactor.title");
  });

  it("keeps auth form heading clamps and max-height hero scale aligned in globals.css after h1/p swaps", () => {
    const css = readFileSync(resolve(process.cwd(), "src/shell/globals.css"), "utf8").replace(
      /\r\n/g,
      "\n",
    );

    expect(css).toContain(".vault-stage h1 {\n  font-size: clamp(20px, 3vw, 28px);\n}");
    expect(css).toContain(
      "@media (max-width: 375px) {\n  .vault-stage .sx-screen {\n    max-width: 100%;\n    padding: 1.25rem;\n    border-radius: 14px;\n  }\n  .vault-stage .sx-screen h1,\n  .vault-stage .sx-screen h2 {\n    font-size: 18px;\n  }",
    );
    expect(css).toContain(
      "@media (max-width: 320px) {\n  .vault-stage .sx-screen {\n    padding: 1rem;\n    border-radius: 12px;\n  }\n  .vault-stage .sx-screen h1,\n  .vault-stage .sx-screen h2 {\n    font-size: 16px;\n  }",
    );
    expect(css).toMatch(
      /\.login-page h1,\s*\.login-page \.login-heading,\s*\.login-page \.vault-hero-headline\s*\{\s*font-size:\s*1\.375rem !important;/,
    );
  });
});
