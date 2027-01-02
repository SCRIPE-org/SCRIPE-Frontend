"use client";

import { useMemo } from "react";
import Link from "@core/routing/link";
import { ChevronDown, ChevronRight, Moon, Sun } from "lucide-react";
import { useI18n } from "@core/providers/i18n-provider";
import { useTheme } from "@core/providers/theme-provider";
import { useSignupTheme } from "@core/providers/signup-theme";
import { Button } from "@core/ui/button";
import { BRAND } from "@core/config/branding";
import { AuthCampusBackdrop, type AuthCampusScene } from "@modules/auth/core";
import type { SignupPhase } from "../../viewmodels/useSignupWizard";
import "../../styles/signup-campus.css";

const SCRIPE_MARK_SRC = "/images/auth/scripe-mark-3d.webp";

const STEPPER_PHASES = ["plan", "account", "verification", "workspace", "review"] as const;
const STEPPER_LABELS: Record<(typeof STEPPER_PHASES)[number], string> = {
  plan: "signup.steps.plan",
  account: "signup.steps.account",
  verification: "signup.steps.verify",
  workspace: "signup.steps.workspace",
  review: "signup.steps.review",
};

/** Maps every signup wizard phase onto the corresponding Auth Campus backdrop scene. */
export function getSceneForSignupPhase(phase?: SignupPhase): AuthCampusScene {
  switch (phase) {
    case "welcome":
      return "landing";
    case "discovery":
      return "discovery";
    case "plan":
      return "plans";
    case "account":
    case "contact-sales":
      return "account";
    case "verification":
      return "verify";
    case "workspace":
      return "workspace";
    case "review":
      return "review";
    case "provisioning":
    case "complete":
      return "success";
    default:
      return "landing";
  }
}

/**
 * Interface defining property specifications, keys types, and structural contract rules for signup shell props.
 */
export interface SignupShellProps {
  /** Main stage content (the current phase). */
  children: React.ReactNode;
  /** Current wizard phase — drives backdrop scene and topbar chrome. */
  phase?: SignupPhase;
  /** Explicit backdrop scene override (used by domain restriction or finalize screens). */
  sceneOverride?: AuthCampusScene;
  /** Optional discovery progress indicator (1-based index & total questions). */
  discoveryProgress?: { current: number; total: number };
  /**
   * Optional progress UI slot preserved for compatibility with tests and callers.
   * When phase is "plan", the centered campus pill stepper renders automatically in the topbar.
   */
  progressSlot?: React.ReactNode;
  /** Optional human-readable phase label surfaced to assistive tech. */
  phaseLabel?: string;
  /** Hide topbar (used on Review which renders its own header inside the right panel, or Success). */
  hideTopbar?: boolean;
}

/**
 * Auth Campus chrome shell for the SCRIPE institution signup flow.
 * Wraps every signup phase in `[data-auth-campus]`, night/day photographic backdrop,
 * phase-matched topbar, and uniform 44px bilingual + theme controls.
 */
export function SignupShell({
  children,
  phase = "welcome",
  sceneOverride,
  discoveryProgress,
  progressSlot,
  phaseLabel,
  hideTopbar = false,
}: SignupShellProps) {
  const { toggleTheme, mounted } = useSignupTheme();
  const { resolvedTheme } = useTheme();
  const { t, language, setLanguage, direction } = useI18n();

  const isDark = resolvedTheme === "dark";
  const isArabic = language === "ar";
  const scene = sceneOverride ?? getSceneForSignupPhase(phase);

  const themeLabel = useMemo(
    () => (isDark ? t("signup.shell.themeToLight") : t("signup.shell.themeToDark")),
    [isDark, t],
  );

  const handleToggleLanguage = () => {
    setLanguage(isArabic ? "en" : "ar");
  };

  const showLandingBrandSplit = phase === "welcome";
  const showEnterpriseBrand =
    phase === "account" || phase === "verification" || phase === "contact-sales";
  const showWorkspaceBrand = phase === "workspace";
  const showDiscoveryTop = phase === "discovery";
  const showPlansTop = phase === "plan";

  const activeDiscoveryStep = discoveryProgress?.current ?? 1;
  const totalDiscoverySteps = discoveryProgress?.total ?? 3;

  return (
    <div
      data-auth-campus=""
      data-auth-mode="platform"
      data-theme={resolvedTheme}
      dir={direction}
      className="screen auth-campus-scroll relative flex min-h-[100dvh] flex-col"
    >
      <AuthCampusBackdrop scene={scene} />

      <a
        href="#signup-content"
        className="sr-only focus:not-sr-only focus:fixed focus:start-4 focus:top-3 focus:z-toast focus:rounded-xl focus:border focus:border-nx-accent focus:bg-nx-surface focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-nx-ink focus:shadow-nx-modal focus:outline-none"
      >
        {t("nav.skipToContent", { defaultValue: "Skip to content" })}
      </a>

      {!hideTopbar && !showPlansTop && (
        <header
          className={`topbar h-14 ${showDiscoveryTop ? "disc-top" : ""}`}
          style={{ zIndex: 20 }}
          aria-label={phaseLabel ?? t("signup.stepper.label")}
        >
          <Link
            href="/"
            aria-label={BRAND.name}
            className="brand rounded-lg focus-visible:outline-none focus-visible:ring-2"
          >
            <img src={SCRIPE_MARK_SRC} alt={BRAND.name} width={40} height={40} />
            {showLandingBrandSplit ? (
              <>
                <div className="bname">{BRAND.name.toUpperCase()}</div>
                <span className="inst-sep" aria-hidden="true" />
                <div className="inst-lbl">{t("signup.shell.institutions")}</div>
              </>
            ) : showEnterpriseBrand ? (
              <div>
                <div className="bname">{BRAND.name.toUpperCase()}</div>
                <div className="bsub">{t("signup.shell.enterprise")}</div>
              </div>
            ) : showWorkspaceBrand ? (
              <>
                <div className="bname">{BRAND.name.toUpperCase()}</div>
                <span className="inst-sep" aria-hidden="true" />
                <div className="inst-lbl">{t("signup.shell.enterpriseWorkspace")}</div>
              </>
            ) : (
              <div className="bname">{BRAND.name.toUpperCase()}</div>
            )}
          </Link>

          {showDiscoveryTop && (
            <div className="step-progress hidden sm:flex" aria-live="polite">
              <span>
                {t("signup.shell.stepOfTotal", {
                  current: String(activeDiscoveryStep),
                  total: String(totalDiscoverySteps),
                })}
              </span>
              <span className="seg" aria-hidden="true">
                {Array.from({ length: totalDiscoverySteps }, (_, i) => (
                  <i key={i} className={i < activeDiscoveryStep ? "on" : undefined} />
                ))}
              </span>
            </div>
          )}

          <div className="tools flex items-center gap-2.5">
            <Button
              type="button"
              variant="ghost"
              onClick={handleToggleLanguage}
              aria-label={t("signup.shell.switchLanguage")}
              className="pill-btn lang-btn h-11 min-h-[44px] px-3.5"
            >
              <span>{isArabic ? t("signup.shell.langAr") : t("signup.shell.langEn")}</span>
              <ChevronDown className="h-3.5 w-3.5 opacity-75" aria-hidden="true" />
            </Button>

            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={toggleTheme}
              aria-label={themeLabel}
              title={themeLabel}
              className="circle-btn theme-btn h-11 min-h-[44px] w-11 min-w-[44px]"
            >
              {mounted ? (
                isDark ? (
                  <Sun className="h-[18px] w-[18px]" aria-hidden="true" />
                ) : (
                  <Moon className="h-[18px] w-[18px]" aria-hidden="true" />
                )
              ) : (
                <Sun className="h-[18px] w-[18px] opacity-0" aria-hidden="true" />
              )}
            </Button>
          </div>
        </header>
      )}

      {!hideTopbar && showPlansTop && (
        <header
          className="plans-top relative z-20 h-14 px-5 pt-6 sm:px-10"
          aria-label={phaseLabel ?? t("signup.stepper.label")}
        >
          <Link href="/" aria-label={BRAND.name} className="brand">
            <img src={SCRIPE_MARK_SRC} alt={BRAND.name} width={44} height={44} />
          </Link>

          <nav className="steps-pill" aria-label={t("signup.stepper.label")}>
            {STEPPER_PHASES.map((stepKey, idx) => {
              const isCurrent = stepKey === "plan";
              return (
                <span key={stepKey} className="inline-flex items-center gap-2.5">
                  {idx > 0 && (
                    <ChevronRight className="chev flip" aria-hidden="true" />
                  )}
                  <span className={`sp ${isCurrent ? "cur" : ""}`}>
                    <span className="n">{idx + 1}</span>
                    <span className="t">{t(STEPPER_LABELS[stepKey])}</span>
                  </span>
                </span>
              );
            })}
          </nav>

          <div className="steps-pill-mobile" aria-live="polite">
            <span className="n">1</span>
            <span>
              {t("signup.shell.stepOfTotal", { current: "1", total: "5" })}
            </span>
          </div>

          <div className="tools flex items-center gap-2.5">
            <Button
              type="button"
              variant="ghost"
              onClick={handleToggleLanguage}
              aria-label={t("signup.shell.switchLanguage")}
              className="pill-btn lang-btn h-11 min-h-[44px] px-3.5"
            >
              <span>{isArabic ? t("signup.shell.langAr") : t("signup.shell.langEn")}</span>
              <ChevronDown className="h-3.5 w-3.5 opacity-75" aria-hidden="true" />
            </Button>

            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={toggleTheme}
              aria-label={themeLabel}
              title={themeLabel}
              className="circle-btn theme-btn h-11 min-h-[44px] w-11 min-w-[44px]"
            >
              {mounted ? (
                isDark ? (
                  <Sun className="h-[18px] w-[18px]" aria-hidden="true" />
                ) : (
                  <Moon className="h-[18px] w-[18px]" aria-hidden="true" />
                )
              ) : (
                <Sun className="h-[18px] w-[18px] opacity-0" aria-hidden="true" />
              )}
            </Button>
          </div>
        </header>
      )}

      {/* Optional caller-supplied progressSlot when outside plans topbar */}
      {progressSlot && !showPlansTop && (
        <div className="relative z-10 w-full">{progressSlot}</div>
      )}

      <main id="signup-content" className="relative z-10 flex flex-1 flex-col">
        {children}
      </main>
    </div>
  );
}

export default SignupShell;
