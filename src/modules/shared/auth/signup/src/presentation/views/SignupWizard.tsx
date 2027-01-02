"use client";

import { useState, useCallback } from "react";
import { AlertTriangle, ArrowRight } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { useI18n } from "@core/providers/i18n-provider";
import { useTheme } from "@core/providers/theme-provider";
import { SignupThemeProvider } from "@core/providers/signup-theme";
import { extractOrigin, isPlatformDomain } from "@core/common/origin-routing";
import { BRAND } from "@core/config/branding";
import { AuthCampusBackdrop, AuthCampusPanelHeader } from "@modules/auth/core";
import { useSignupWizard, type SignupPhase } from "../viewmodels/useSignupWizard";
import { SignupShell } from "../components/common/SignupShell";
import { ResumeSignupModal } from "../components/common/ResumeSignupModal";
import { WelcomeScreen } from "../components/welcome/WelcomeScreen";
import { DiscoveryStage } from "../components/discovery/DiscoveryStage";
import { PlansStage } from "../components/plans/PlansStage";
import { AccountStep } from "../components/account/AccountStep";
import { VerificationStep } from "../components/verify/VerificationStep";
import { WorkspaceStep } from "../components/workspace/WorkspaceStep";
import { ReviewStep } from "../components/review/ReviewStep";
import { ContactSalesStep } from "../components/sales/ContactSalesStep";
import { ProvisioningStep } from "../components/provisioning/ProvisioningStep";
import { CompleteStep } from "../components/provisioning/CompleteStep";
import "../styles/signup-campus.css";

/**
 * Checks whether signup is permitted on the current hostname and query string.
 * Rejects tenant subdomains (including `*.localhost`), custom domains, and any
 * request containing a `?_tenant=` query override.
 */
export function isSignupAllowedForLocation(hostname: string, search: string): boolean {
  const params = new URLSearchParams(search);
  const tenantOverride = params.get("_tenant");
  if (tenantOverride && tenantOverride.trim().length > 0) {
    return false;
  }
  return isPlatformDomain(hostname);
}

/** Resolves the safe canonical platform signup URL for the restriction screen CTA. */
export function resolvePlatformSignupUrl(hostname: string, protocol: string, port: string): string {
  const configuredOrigin = extractOrigin(process.env.VITE_APP_URL);
  if (configuredOrigin) {
    return `${configuredOrigin.replace(/\/$/, "")}/signup`;
  }
  const lower = hostname.toLowerCase();
  if (lower.endsWith(".localhost")) {
    const portSuffix = port ? `:${port}` : "";
    return `${protocol}//localhost${portSuffix}/signup`;
  }
  return `https://${BRAND.domain}/signup`;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function getPhaseVariants(shouldReduce: boolean): Record<string, any> {
  return {
    enter: (dir: number) => (shouldReduce ? { opacity: 0 } : { opacity: 0, x: dir > 0 ? 24 : -24 }),
    center: shouldReduce
      ? { opacity: 1 }
      : {
          opacity: 1,
          x: 0,
          transition: { duration: 0.22, ease: [0.22, 0.8, 0.3, 1] as const },
        },
    exit: (dir: number) =>
      shouldReduce
        ? { opacity: 0 }
        : {
            opacity: 0,
            x: dir > 0 ? -24 : 24,
            transition: { duration: 0.16, ease: [0.4, 0, 1, 1] as const },
          },
  };
}

/**
 * Interface defining property specifications, keys types, and structural contract rules for signup wizard props.
 */
export interface SignupWizardProps {
  initialCountry?: string | null;
  initialCurrency?: string;
}

/**
 * Root orchestrator for the Auth Campus institution signup flow.
 * Enforces platform-only domain restriction (blocking tenant subdomains,
 * `*.localhost`, and `?_tenant=` query overrides) before mounting the wizard.
 */
function readDomainGuardState(): { isInvalidDomain: boolean; platformSignupUrl: string } {
  if (typeof window === "undefined") {
    return { isInvalidDomain: false, platformSignupUrl: "" };
  }
  const { hostname, search, protocol, port } = window.location;
  if (isSignupAllowedForLocation(hostname, search)) {
    return { isInvalidDomain: false, platformSignupUrl: "" };
  }
  return {
    isInvalidDomain: true,
    platformSignupUrl: resolvePlatformSignupUrl(hostname, protocol, port),
  };
}

export function SignupWizard({ initialCountry, initialCurrency }: SignupWizardProps) {
  const [{ isInvalidDomain, platformSignupUrl }] = useState(readDomainGuardState);

  if (isInvalidDomain) {
    return (
      <SignupThemeProvider>
        <SignupDomainRestrictionView platformSignupUrl={platformSignupUrl} />
      </SignupThemeProvider>
    );
  }

  return (
    <SignupThemeProvider>
      <SignupWizardContent initialCountry={initialCountry} initialCurrency={initialCurrency} />
    </SignupThemeProvider>
  );
}

/** Frosted Auth Campus restriction notice when signup is opened on a tenant origin. */
export function SignupDomainRestrictionView({ platformSignupUrl }: { platformSignupUrl: string }) {
  const { t, direction } = useI18n();
  const { resolvedTheme } = useTheme();

  return (
    <div
      data-auth-campus=""
      data-auth-mode="platform"
      data-theme={resolvedTheme}
      dir={direction}
      className="screen auth-campus-fixed flex items-center justify-center p-6"
    >
      <AuthCampusBackdrop scene="login" />
      <main
        id="signup-content"
        className="auth-campus-panel relative z-10 w-full max-w-lg p-7 sm:p-9"
      >
        <AuthCampusPanelHeader mode="platform" />

        <div className="mt-7 flex flex-col items-center text-center">
          <div
            className="mb-5 flex h-14 w-14 items-center justify-center rounded-2xl border"
            style={{
              borderColor: "rgba(184, 230, 46, 0.45)",
              background: "rgba(184, 230, 46, 0.1)",
            }}
          >
            <AlertTriangle className="h-7 w-7 text-[var(--lime-text)]" aria-hidden="true" />
          </div>

          <h1
            className="text-3xl font-medium"
            style={{ fontFamily: "var(--serif)", color: "var(--ink)" }}
          >
            {t("signup.errors.domainRestrictionTitle")}
          </h1>

          <p className="mt-3 max-w-md text-sm leading-relaxed text-[var(--ink2)]">
            {t("signup.errors.domainRestrictionDescription")}
          </p>

          <a
            href={platformSignupUrl}
            className="campus-lime-btn mt-7 inline-flex h-12 w-full items-center justify-center gap-2 px-6 text-[15px]"
          >
            <span>{t("signup.errors.domainRestrictionLinkText")}</span>
            <ArrowRight className="h-4 w-4 flip" aria-hidden="true" />
          </a>
        </div>
      </main>
    </div>
  );
}

const HIDE_TOPBAR_PHASES: ReadonlySet<SignupPhase> = new Set<SignupPhase>([
  "review",
  "provisioning",
  "complete",
]);

function SignupWizardContent({ initialCountry, initialCurrency }: SignupWizardProps) {
  const wizard = useSignupWizard({ initialCountry, initialCurrency });
  const { t, direction } = useI18n();
  const shouldReduceMotion = Boolean(useReducedMotion());
  const [discoveryProgress, setDiscoveryProgress] = useState<{ current: number; total: number }>({
    current: 1,
    total: 3,
  });

  const handleDiscoveryProgress = useCallback((current: number, total: number) => {
    setDiscoveryProgress((prev) =>
      prev.current === current && prev.total === total ? prev : { current, total },
    );
  }, []);

  const slideDir = (direction === "rtl" ? -1 : 1) * wizard.navigationDirection;
  const hideTopbar = HIDE_TOPBAR_PHASES.has(wizard.phase);

  return (
    <SignupShell
      phase={wizard.phase}
      phaseLabel={t("signup.stepper.label")}
      discoveryProgress={wizard.phase === "discovery" ? discoveryProgress : undefined}
      hideTopbar={hideTopbar}
    >
      <div className="flex flex-1 flex-col">
        <AnimatePresence mode="wait" custom={slideDir} initial={false}>
          <motion.div
            key={wizard.phase}
            custom={slideDir}
            variants={getPhaseVariants(shouldReduceMotion)}
            initial="enter"
            animate="center"
            exit="exit"
            className="flex w-full flex-1 flex-col"
          >
            <PhaseContent
              wizard={wizard}
              onDiscoveryProgress={handleDiscoveryProgress}
            />
          </motion.div>
        </AnimatePresence>
      </div>

      {wizard.showResumeModal && wizard.pendingResumeInfo && (
        <ResumeSignupModal
          info={wizard.pendingResumeInfo}
          onResume={wizard.resume}
          onChangePlan={wizard.changePlan}
          onStartFresh={wizard.startFresh}
        />
      )}
    </SignupShell>
  );
}

function PhaseContent({
  wizard,
  onDiscoveryProgress,
}: {
  wizard: ReturnType<typeof useSignupWizard>;
  onDiscoveryProgress: (current: number, total: number) => void;
}) {
  switch (wizard.phase) {
    case "welcome":
      return (
        <WelcomeScreen
          content={wizard.welcomeContent}
          isLoading={wizard.isWelcomeLoading}
          isError={wizard.isWelcomeError}
          onRetry={wizard.retryWelcome}
          onGetStarted={wizard.goToDiscovery}
        />
      );
    case "discovery":
      return (
        <DiscoveryStage
          onComplete={wizard.completeDiscovery}
          onBack={() => wizard.goToPhase("welcome")}
          onProgressChange={onDiscoveryProgress}
        />
      );
    case "plan":
      return <PlansStage wizard={wizard} />;
    case "account":
      return <AccountStep wizard={wizard} />;
    case "verification":
      return <VerificationStep wizard={wizard} />;
    case "workspace":
      return <WorkspaceStep wizard={wizard} />;
    case "review":
      return <ReviewStep wizard={wizard} />;
    case "contact-sales":
      return <ContactSalesStep wizard={wizard} />;
    case "provisioning":
      return <ProvisioningStep wizard={wizard} />;
    case "complete":
      return <CompleteStep wizard={wizard} />;
    default:
      return null;
  }
}

export default SignupWizard;
