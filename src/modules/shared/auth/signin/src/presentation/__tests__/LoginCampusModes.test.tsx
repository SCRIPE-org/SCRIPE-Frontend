import React, { useRef, useState } from "react";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import "@testing-library/jest-dom";
import { SsoProvider, type SsoDiscoveryResult } from "@modules/auth/core/domain/entities/SsoProvider";
import type { TenantBranding } from "@modules/auth/core/domain/entities/TenantBranding";
import { AuthCampusSplitShell } from "@modules/auth/core";
import { CredentialsForm } from "../components/CredentialsForm";
import { CredentialsFormFooter } from "../components/CredentialsFormFooter";
import { MoreWaysSheet } from "../components/MoreWaysSheet";
import { EnterpriseSsoPanel } from "../components/EnterpriseSsoPanel";
import {
  TenantNotFoundView,
  TenantResolutionErrorView,
  TenantSuspendedView,
} from "../views/TenantStatusView";
import { saveLastAuthMethod, saveLastSsoProviderId } from "../utils/authMethodStorage";
import { en as signinEn } from "../../../locales/signin.en";
import { ar as signinAr } from "../../../locales/signin.ar";

const mockDiscoverByDomain = vi.fn();

vi.mock("@modules/auth/di", () => ({
  getAuthContainer: () => ({
    ssoRepository: {
      discoverByDomain: (domainOrEmail: string) => mockDiscoverByDomain(domainOrEmail),
    },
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

vi.mock("@core/routing/image", () => ({
  default: (props: React.ImgHTMLAttributes<HTMLImageElement>) => (
    <img {...props} alt={props.alt ?? ""} />
  ),
}));

vi.mock("@core/providers/i18n-provider", () => ({
  useI18n: () => ({
    t: (key: string, params?: Record<string, string | number>) => {
      if (!params) return key;
      return `${key}:${Object.entries(params)
        .map(([k, v]) => `${k}=${v}`)
        .join(",")}`;
    },
    direction: "ltr" as const,
    language: "en" as const,
    setLanguage: vi.fn(),
  }),
}));

vi.mock("@core/providers/theme-provider", () => ({
  useTheme: () => ({
    theme: "dark",
    resolvedTheme: "dark",
    setTheme: vi.fn(),
  }),
}));

vi.mock("@core/hooks/use-resolved-file-url", () => ({
  useResolvedFileUrl: (url: string | null | undefined) => url ?? null,
}));

vi.mock("@core/hooks/use-module-locales", () => ({
  useModuleLocales: () => undefined,
}));

function makeProvider(id: string, name: string, slug: string, protocol = "oidc"): SsoProvider {
  return new SsoProvider({
    id,
    name,
    slug,
    protocol,
    iconUrl: null,
    buttonColor: null,
    buttonLabel: null,
    displayOrder: 0,
    scope: "Organization",
  });
}

function collectLeafKeys(obj: Record<string, unknown>, prefix = ""): string[] {
  return Object.entries(obj).flatMap(([k, v]) => {
    const path = prefix ? `${prefix}.${k}` : k;
    if (v && typeof v === "object" && !Array.isArray(v)) {
      return collectLeafKeys(v as Record<string, unknown>, path);
    }
    return [path];
  });
}

describe("Auth Campus Login Modes, Sheet, SSO Discovery & HRD", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    const store = new Map<string, string>();
    vi.spyOn(window.localStorage, "getItem").mockImplementation((k) => store.get(k) ?? null);
    vi.spyOn(window.localStorage, "setItem").mockImplementation((k, v) => {
      store.set(k, String(v));
    });
    vi.spyOn(window.localStorage, "removeItem").mockImplementation((k) => {
      store.delete(k);
    });
    vi.spyOn(window.localStorage, "clear").mockImplementation(() => {
      store.clear();
    });
    window.localStorage.clear();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("maintains 100% EN/AR locale key parity across signinCampus and tenantStatus", () => {
    expect(collectLeafKeys(signinEn).sort()).toEqual(collectLeafKeys(signinAr).sort());
  });

  it("shows Create your workspace ONLY in platform mode and Powered by SCRIPE ONLY in tenant mode", () => {
    const platform = render(
      <AuthCampusSplitShell scene="login" mode="platform">
        <CredentialsFormFooter isPlatformMode={true} arrow="→" t={(k) => k} hideLegalLinks />
      </AuthCampusSplitShell>,
    );
    expect(platform.getByTestId("create-workspace-cta")).toBeInTheDocument();
    expect(platform.container.querySelector(".powered")).toBeNull();
    platform.unmount();

    const tenant = render(
      <AuthCampusSplitShell scene="login" mode="tenant" companyName="Al Ahly SC">
        <CredentialsFormFooter isPlatformMode={false} arrow="→" t={(k) => k} hideLegalLinks />
      </AuthCampusSplitShell>,
    );
    expect(tenant.queryByTestId("create-workspace-cta")).not.toBeInTheDocument();
    expect(tenant.container.querySelector(".powered")).not.toBeNull();
  });

  it("opens MoreWaysSheet, shows grouped rows with Last used badge, closes on Escape/backdrop/X, and restores focus", async () => {
    saveLastAuthMethod("passkey");
    const overflow = [makeProvider("gh", "GitHub", "github")];

    function Harness() {
      const [open, setOpen] = useState(false);
      const triggerRef = useRef<HTMLButtonElement | null>(null);
      return (
        <div>
          <button
            ref={triggerRef}
            type="button"
            data-testid="trigger"
            onClick={() => setOpen(true)}
          >
            Open
          </button>
          <MoreWaysSheet
            open={open}
            onClose={() => setOpen(false)}
            triggerRef={triggerRef}
            isPlatformMode={true}
            overflowProviders={overflow}
            lastUsedMethod="passkey"
            onSelectProvider={vi.fn()}
            onSelectPasskey={vi.fn()}
            onSelectMagicLink={vi.fn()}
            onSelectPhoneOtp={vi.fn()}
            onSelectQrLogin={vi.fn()}
            onSelectEnterpriseSso={vi.fn()}
          />
        </div>
      );
    }

    render(<Harness />);
    const trigger = screen.getByTestId("trigger");
    trigger.focus();

    fireEvent.click(trigger);
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(screen.getByText("signinCampus.moreWays.groupSocial")).toBeInTheDocument();
    expect(screen.getByText("GitHub")).toBeInTheDocument();
    expect(screen.getByTestId("more-ways-passkey")).toHaveTextContent(
      "signinCampus.moreWays.lastUsed",
    );
    expect(screen.getByTestId("more-ways-enterprise-sso")).toHaveTextContent(
      "signinCampus.moreWays.findOrg",
    );

    fireEvent.keyDown(document, { key: "Escape" });
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();

    fireEvent.click(trigger);
    const closeBtn = screen.getByRole("button", { name: "signinCampus.moreWays.close" });
    const lastRow = screen.getByTestId("more-ways-enterprise-sso");
    closeBtn.focus();
    fireEvent.keyDown(document, { key: "Tab", shiftKey: true });
    expect(lastRow).toHaveFocus();
    fireEvent.keyDown(document, { key: "Tab" });
    expect(closeBtn).toHaveFocus();
    fireEvent.click(closeBtn);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("renders EnterpriseSsoPanel tenant chooser with Last used badge and switches to discovery", () => {
    const entra = makeProvider("p-entra", "Microsoft Entra ID", "microsoft", "oidc");
    const okta = makeProvider("p-okta", "Okta", "okta", "saml");
    saveLastSsoProviderId("tenant-1", "p-entra");

    render(
      <EnterpriseSsoPanel
        isPlatformMode={false}
        tenantId="tenant-1"
        companyName="Al Ahly SC"
        providers={[entra, okta]}
        isLoadingProviders={false}
        onInitiateProvider={vi.fn()}
        onBack={vi.fn()}
        isRTL={false}
      />,
    );

    expect(screen.getByTestId("enterprise-sso-chooser")).toBeInTheDocument();
    expect(screen.getByTestId("sso-idp-row-microsoft")).toHaveTextContent(
      "signinCampus.enterpriseSso.lastUsed",
    );
    expect(screen.getByTestId("sso-idp-row-okta")).toHaveTextContent("SAML");

    fireEvent.click(screen.getByTestId("sso-different-org-btn"));
    expect(screen.getByTestId("enterprise-sso-discovery")).toBeInTheDocument();
  });

  it("resolves EnterpriseSsoPanel platform discovery: 1 provider redirects, >1 opens chooser, 0 shows governed error", async () => {
    const entra = makeProvider("p-entra", "Microsoft Entra ID", "microsoft", "oidc");
    const okta = makeProvider("p-okta", "Okta", "okta", "saml");
    const onInitiate = vi.fn();

    mockDiscoverByDomain.mockResolvedValueOnce({
      found: true,
      enforced: true,
      tenantId: "t-acme",
      tenantName: "Acme Corp",
      domain: "acme.com",
      providers: [entra],
    } satisfies SsoDiscoveryResult);

    render(
      <EnterpriseSsoPanel
        isPlatformMode={true}
        tenantId={null}
        providers={[]}
        isLoadingProviders={false}
        onInitiateProvider={onInitiate}
        onBack={vi.fn()}
        isRTL={false}
      />,
    );

    const input = screen.getByLabelText("signinCampus.enterpriseSso.workEmailLabel");
    fireEvent.change(input, { target: { value: "alex@acme.com" } });
    fireEvent.submit(input.closest("form")!);

    expect(await screen.findByTestId("enterprise-sso-redirecting")).toBeInTheDocument();
    expect(onInitiate).toHaveBeenCalledWith("p-entra", "oidc");
    // Verify lastSsoProviderId persisted under the newly discovered tenantId (not stale "platform")
    expect(window.localStorage.getItem("scripe.auth.lastSsoIdp.t-acme")).toBe("p-entra");

    // Cancel back to discovery -> test >1 providers
    fireEvent.click(screen.getByRole("button", { name: "signinCampus.enterpriseSso.cancel" }));
    mockDiscoverByDomain.mockResolvedValueOnce({
      found: true,
      enforced: true,
      tenantId: "t-multi",
      tenantName: "Multi Org",
      domain: "multi.org",
      providers: [entra, okta],
    } satisfies SsoDiscoveryResult);

    fireEvent.change(screen.getByLabelText("signinCampus.enterpriseSso.workEmailLabel"), {
      target: { value: "multi.org" },
    });
    fireEvent.submit(screen.getByLabelText("signinCampus.enterpriseSso.workEmailLabel").closest("form")!);
    expect(await screen.findByTestId("enterprise-sso-chooser")).toBeInTheDocument();

    // Switch back -> test 0 providers
    fireEvent.click(screen.getByTestId("sso-different-org-btn"));
    mockDiscoverByDomain.mockResolvedValueOnce({
      found: false,
      enforced: false,
      tenantId: null,
      tenantName: null,
      domain: "unknown.example",
      providers: [],
    } satisfies SsoDiscoveryResult);

    fireEvent.change(screen.getByLabelText("signinCampus.enterpriseSso.workEmailLabel"), {
      target: { value: "unknown.example" },
    });
    fireEvent.submit(screen.getByLabelText("signinCampus.enterpriseSso.workEmailLabel").closest("form")!);
    expect(await screen.findByTestId("sso-discovery-error-msg")).toHaveTextContent(
      "signinCampus.enterpriseSso.noSsoConfigured",
    );
  });

  it("debounces identifier-first SSO detection and hides password override when tenant disallows break-glass", async () => {
    vi.useFakeTimers();
    const entra = makeProvider("p-entra", "Microsoft Entra ID", "microsoft", "oidc");
    mockDiscoverByDomain.mockResolvedValue({
      found: true,
      enforced: true,
      tenantId: "t-1",
      tenantName: "Acme Club",
      domain: "acme.club",
      providers: [entra],
    } satisfies SsoDiscoveryResult);

    const { rerender } = render(
      <CredentialsForm
        formData={{ identifier: "coach@acme.club", password: "", staySignedIn: false }}
        showPassword={false}
        isLoading={false}
        isFormValid={false}
        error=""
        shakeKey={0}
        isRTL={false}
        isPlatformMode={false}
        verifiedDomain="acme.club"
        allowOwnerBreakGlassLocalLogin={false}
        updateField={vi.fn()}
        togglePasswordVisibility={vi.fn()}
        handleLogin={vi.fn()}
      />,
    );

    await act(async () => {
      await vi.advanceTimersByTimeAsync(450);
    });

    expect(mockDiscoverByDomain).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId("sso-detect-banner")).toBeInTheDocument();
    expect(screen.queryByLabelText("auth.password")).not.toBeInTheDocument();
    expect(screen.queryByTestId("sso-detect-use-password")).not.toBeInTheDocument();

    // When break-glass IS allowed, override button appears and restores password block
    rerender(
      <CredentialsForm
        formData={{ identifier: "coach@acme.club", password: "", staySignedIn: false }}
        showPassword={false}
        isLoading={false}
        isFormValid={false}
        error=""
        shakeKey={0}
        isRTL={false}
        isPlatformMode={false}
        verifiedDomain="acme.club"
        allowOwnerBreakGlassLocalLogin={true}
        updateField={vi.fn()}
        togglePasswordVisibility={vi.fn()}
        handleLogin={vi.fn()}
      />,
    );

    const overrideBtn = screen.getByTestId("sso-detect-use-password");
    fireEvent.click(overrideBtn);
    expect(screen.queryByTestId("sso-detect-banner")).not.toBeInTheDocument();
    expect(screen.getByLabelText("auth.password")).toBeInTheDocument();
  });

  it("skips HRD lookup for consumer email domains and mismatched tenant-host domains", async () => {
    vi.useFakeTimers();
    const { rerender } = render(
      <CredentialsForm
        formData={{ identifier: "player@gmail.com", password: "", staySignedIn: false }}
        showPassword={false}
        isLoading={false}
        isFormValid={false}
        error=""
        shakeKey={0}
        isRTL={false}
        isPlatformMode={true}
        updateField={vi.fn()}
        togglePasswordVisibility={vi.fn()}
        handleLogin={vi.fn()}
      />,
    );

    await act(async () => {
      await vi.advanceTimersByTimeAsync(450);
    });
    expect(mockDiscoverByDomain).not.toHaveBeenCalled();

    rerender(
      <CredentialsForm
        formData={{ identifier: "other@tenantb.com", password: "", staySignedIn: false }}
        showPassword={false}
        isLoading={false}
        isFormValid={false}
        error=""
        shakeKey={0}
        isRTL={false}
        isPlatformMode={false}
        verifiedDomain="tenanta.com"
        updateField={vi.fn()}
        togglePasswordVisibility={vi.fn()}
        handleLogin={vi.fn()}
      />,
    );

    await act(async () => {
      await vi.advanceTimersByTimeAsync(450);
    });
    expect(mockDiscoverByDomain).not.toHaveBeenCalled();
  });

  it("renders BAM-04 fail-closed tenant status views inside Auth Campus backdrop and panel", () => {
    const suspendedBranding = {
      tenantId: "t-1",
      name: "Suspended Org",
      status: "suspended",
      statusReason: "Billing overdue",
      governedThemeMode: "dark",
    } as unknown as TenantBranding;

    const s = render(<TenantSuspendedView branding={suspendedBranding} />);
    expect(s.container.querySelector("[data-auth-campus]")).not.toBeNull();
    expect(s.container.querySelector(".lifecycle-panel")).not.toBeNull();
    expect(s.getByText("Billing overdue")).toBeInTheDocument();
    s.unmount();

    const nf = render(<TenantNotFoundView />);
    expect(nf.container.querySelector("[data-auth-campus]")).not.toBeNull();
    expect(nf.container.querySelector(".lifecycle-panel")).not.toBeNull();
    nf.unmount();

    const onRetry = vi.fn();
    const err = render(<TenantResolutionErrorView onRetry={onRetry} />);
    expect(err.container.querySelector("[data-auth-campus]")).not.toBeNull();
    fireEvent.click(err.getByTestId("tenant-resolution-retry-btn"));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });
});
