import React from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, renderHook, act, screen, fireEvent } from "@testing-library/react";
import "@testing-library/jest-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { isSignupAllowedForLocation } from "../views/SignupWizard";
import { WorkspaceStep, BRAND_COLOR_SWATCHES } from "../components/workspace/WorkspaceStep";
import { ReviewStep } from "../components/review/ReviewStep";
import { FeatureComparison } from "../components/plans/FeatureComparison";
import { useSignupProvisioning } from "../viewmodels/hooks/useSignupProvisioning";
import {
  DEFAULT_PRIMARY_COLOR,
  INITIAL_WIZARD_DATA,
  sanitizePrimaryColor,
} from "../../domain/constants/signupConstants";
import type { ISignupRepository } from "../../domain/interfaces/ISignupRepository";
import type { SignupWizardViewModel } from "../viewmodels/useSignupWizard";
import type { PlanPickerEdition } from "../viewmodels/usePlanPicker";

vi.mock("@core/routing/navigation", () => ({
  useRouter: () => ({ replace: vi.fn(), push: vi.fn() }),
}));

vi.mock("@core/providers/i18n-provider", () => ({
  useI18n: () => ({
    t: (key: string) => key,
    direction: "ltr" as const,
    language: "en" as const,
    isRtl: false,
    setLanguage: vi.fn(),
  }),
}));

vi.mock("@core/providers/theme-provider", () => ({
  useTheme: () => ({
    resolvedTheme: "dark" as const,
    setTheme: vi.fn(),
  }),
}));

vi.mock("@modules/auth/core", () => ({
  AuthCampusPanelHeader: () => <div data-testid="campus-panel-header" />,
  AuthCampusBackdrop: () => <div data-testid="campus-backdrop" />,
  getInstitutionInitials: (name: string) =>
    name
      .split(/\s+/)
      .slice(0, 2)
      .map((w) => w[0]?.toUpperCase() ?? "")
      .join(""),
  splitInstitutionTitle: (name: string) => {
    const parts = name.trim().split(/\s+/);
    return { primary: parts[0]?.toUpperCase() ?? "", secondary: parts.slice(1).join(" ").toUpperCase() };
  },
}));

function makeWizard(overrides?: Partial<SignupWizardViewModel>): SignupWizardViewModel {
  return {
    phase: "workspace",
    navigationDirection: 1,
    welcomeContent: undefined,
    isWelcomeLoading: false,
    isWelcomeError: false,
    retryWelcome: vi.fn(),
    discoveryAnswers: {},
    businessType: null,
    recommendation: undefined,
    isRecommendationLoading: false,
    isRecommendationError: false,
    selectedPlan: {
      id: "ed-1",
      name: "Club Pro",
      trialDays: 14,
      checkoutMode: "trial",
      monthlyPrice: 2500,
      annualPrice: 24900,
      currency: "EGP",
      priceDisplay: "amount",
    },
    selectedBillingCycle: "annual",
    wizardData: {
      ...INITIAL_WIZARD_DATA,
      fullName: "Seif Moustafa",
      email: "owner@club.org",
      workspaceName: "Cairo Sports Club",
      subdomain: "cairo",
      billingCycle: "Annual",
      primaryColor: "#b8e62e",
    },
    updateField: vi.fn(),
    updatePassword: vi.fn(),
    passwordStrength: 4,
    passwordPolicy: null,
    isPasswordPolicyLoading: false,
    passwordPolicyError: null,
    retryPasswordPolicy: vi.fn(),
    error: "",
    isSubmitting: false,
    submitAccount: vi.fn(),
    otpCode: "",
    setOtpCode: vi.fn(),
    verifyOtp: vi.fn(),
    resendOtp: vi.fn(),
    otpResendCooldown: 0,
    otpSent: false,
    changeEmail: vi.fn(),
    checkSubdomain: vi.fn(),
    subdomainResult: { available: true, suggestion: null, reason: null },
    isCheckingSubdomain: false,
    submitWorkspace: vi.fn(),
    checkoutMode: "trial",
    submitRegister: vi.fn(),
    editPlan: vi.fn(),
    checkoutCanceled: false,
    dismissCheckoutCanceled: vi.fn(),
    provisioningStep: 0,
    submitContactSalesLead: vi.fn(),
    showResumeModal: false,
    pendingResumeInfo: null,
    resume: vi.fn(),
    changePlan: vi.fn(),
    startFresh: vi.fn(),
    goToLogin: vi.fn(),
    goToDiscovery: vi.fn(),
    selectPlan: vi.fn(),
    completeDiscovery: vi.fn(),
    next: vi.fn(),
    back: vi.fn(),
    goToPhase: vi.fn(),
    ...overrides,
  };
}

describe("Auth Campus Signup Domain Guard, Brand Swatches, Review Sign & Compare Modal", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("blocks tenant subdomains, *.localhost, and ?_tenant= query overrides in isSignupAllowedForLocation", () => {
    expect(isSignupAllowedForLocation("localhost", "")).toBe(true);
    expect(isSignupAllowedForLocation("localhost", "?canceled=1")).toBe(true);
    expect(isSignupAllowedForLocation("localhost", "?_tenant=ahly")).toBe(false);
    expect(isSignupAllowedForLocation("club.localhost", "")).toBe(false);
    expect(isSignupAllowedForLocation("ahly.scripe.org", "")).toBe(false);
  });

  it("renders all 6 brand color swatches in WorkspaceStep and updates wizard primaryColor", () => {
    const updateField = vi.fn();
    render(<WorkspaceStep wizard={makeWizard({ updateField })} />);

    const radios = screen.getAllByRole("radio");
    expect(radios).toHaveLength(BRAND_COLOR_SWATCHES.length);
    expect(radios).toHaveLength(6);

    const navySwatch = screen.getByRole("radio", { name: "signup.workspace.colors.navy" });
    fireEvent.click(navySwatch);
    expect(updateField).toHaveBeenCalledWith("primaryColor", "#1e3a5f");
  });

  it("renders live Monumental Institution Sign in ReviewStep with selected brand color variable", () => {
    const { container } = render(
      <ReviewStep
        wizard={makeWizard({
          phase: "review",
          wizardData: {
            ...INITIAL_WIZARD_DATA,
            workspaceName: "Cairo Athletic",
            subdomain: "cairo",
            email: "owner@cairo.org",
            primaryColor: "#1e3a5f",
          },
        })}
      />,
    );

    expect(screen.getByText("CAIRO")).toBeInTheDocument();
    expect(screen.getByText("ATHLETIC")).toBeInTheDocument();
    expect(container.querySelector(".review-shell")?.getAttribute("style")).toContain("#1e3a5f");
  });

  it("sanitizes invalid or tampered primaryColor values before applying --brand-swatch", () => {
    expect(sanitizePrimaryColor("#1e3a5f")).toBe("#1e3a5f");
    expect(sanitizePrimaryColor("red; background:url(x)")).toBe(DEFAULT_PRIMARY_COLOR);
    expect(sanitizePrimaryColor("#12345")).toBe(DEFAULT_PRIMARY_COLOR);
    expect(sanitizePrimaryColor(null)).toBe(DEFAULT_PRIMARY_COLOR);

    const { container } = render(
      <ReviewStep
        wizard={makeWizard({
          phase: "review",
          wizardData: {
            ...INITIAL_WIZARD_DATA,
            workspaceName: "Cairo Athletic",
            subdomain: "cairo",
            email: "owner@cairo.org",
            primaryColor: "red; background:url(javascript:alert(1))",
          },
        })}
      />,
    );

    const styleAttr = container.querySelector(".review-shell")?.getAttribute("style") ?? "";
    expect(styleAttr).toContain(DEFAULT_PRIMARY_COLOR);
    expect(styleAttr).not.toContain("background");
  });

  it("opens FeatureComparison as an accessible dialog and closes on Escape", () => {
    const editions = [
      {
        id: "free",
        name: "Starter",
        tagline: "",
        tierLevel: 0,
        category: "sports",
        categoryDisplayName: "Sports",
        monthlyPrice: 0,
        annualPrice: 0,
        currency: "EGP",
        priceDisplay: "free",
        trialDays: null,
        badge: null,
        topFeatures: [],
        allFeatures: [],
        checkoutMode: "free",
        isRecommended: false,
        raw: {} as PlanPickerEdition["raw"],
      },
    ] satisfies PlanPickerEdition[];

    render(
      <FeatureComparison
        categories={[
          {
            key: "Quotas",
            label: "Quotas",
            features: [
              {
                featureName: "Branches",
                label: "Branches",
                values: {
                  free: {
                    value: "3",
                    valueType: "Numeric",
                    displayLabelEn: null,
                    displayLabelAr: null,
                  },
                },
              },
            ],
          },
        ]}
        editions={editions}
        billingCycle="annual"
        currency="EGP"
        locale="en-US"
        isFxConverted={false}
        priorityKeys={[]}
      />,
    );

    const trigger = screen.getByRole("button", { name: /signup\.plans\.compare\.show/i });
    fireEvent.click(trigger);

    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(screen.getByText("Branches")).toBeInTheDocument();

    fireEvent.keyDown(window, { key: "Escape" });
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("forwards selected primaryColor in useSignupProvisioning register payload", async () => {
    const registerMock = vi.fn().mockRejectedValue(new Error("stop-after-capture"));
    const repository = {
      register: registerMock,
      getPersistedSignupRef: vi.fn().mockReturnValue(null),
      getStatus: vi.fn(),
      changePlan: vi.fn(),
      persistWizardState: vi.fn(),
      persistSignupRef: vi.fn(),
      clearPersistedWizardState: vi.fn(),
      submitContactSales: vi.fn(),
    } as unknown as ISignupRepository;

    const queryClient = new QueryClient();
    const wrapper = ({ children }: { children: React.ReactNode }) => (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    );

    const { result } = renderHook(
      () =>
        useSignupProvisioning({
          repository,
          wizardData: {
            ...INITIAL_WIZARD_DATA,
            fullName: "Club Owner",
            email: "owner@club.org",
            password: "StrongPassword123!",
            acceptTerms: true,
            emailVerificationToken: "tok-123",
            workspaceName: "Cairo Club",
            subdomain: "cairo",
            primaryColor: "#1e3a5f",
          },
          selectedPlan: {
            id: "free-plan",
            name: "Starter",
            trialDays: null,
            checkoutMode: "free",
            monthlyPrice: 0,
            annualPrice: 0,
            currency: "EGP",
            priceDisplay: "free",
          },
          language: "en",
          setStep: vi.fn(),
          setError: vi.fn(),
          setIsLoading: vi.fn(),
          setProvisioningStep: vi.fn(),
        }),
      { wrapper },
    );

    await act(async () => {
      await result.current.startProvisioning();
    });

    expect(registerMock).toHaveBeenCalledTimes(1);
    expect(registerMock).toHaveBeenCalledWith(
      expect.objectContaining({
        primaryColor: "#1e3a5f",
        subdomain: "cairo",
      }),
    );
  });
});
