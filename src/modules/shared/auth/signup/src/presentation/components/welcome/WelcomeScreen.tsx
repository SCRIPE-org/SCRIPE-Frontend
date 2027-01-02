"use client";

import Link from "@core/routing/link";
import { ArrowRight, Check } from "lucide-react";
import { useI18n } from "@core/providers/i18n-provider";
import { Button } from "@core/ui/button";
import type { WelcomeContent } from "../../../domain/entities/OnboardingEntities";
import { TrustRow } from "./TrustRow";
import { LogoMarquee } from "./LogoMarquee";

interface WelcomeScreenProps {
  content: WelcomeContent | undefined;
  isLoading: boolean;
  isError: boolean;
  onRetry: () => void;
  /** Primary CTA -> enter the discovery flow (viewmodel.goToDiscovery). */
  onGetStarted: () => void;
}

const PREVIEW_STEPS = [
  { num: "01", labelKey: "signup.steps.plan" },
  { num: "02", labelKey: "signup.steps.account" },
  { num: "03", labelKey: "signup.steps.verify" },
  { num: "04", labelKey: "signup.steps.workspace" },
  { num: "05", labelKey: "signup.steps.review" },
] as const;

/**
 * Auth Campus Landing screen (`scene="landing"`).
 * Renders the editorial headline, Signal Lime primary CTA, Sign-in ghost button,
 * trust pill row, 5-step preview rail, and live API trust marks when present.
 */
export function WelcomeScreen({ content, isError, onRetry, onGetStarted }: WelcomeScreenProps) {
  const { t } = useI18n();

  const subcopy = content?.subcopy?.trim() || t("signup.welcome.subcopyFallback");
  const ctaLabel = content?.ctaLabel?.trim() || t("signup.welcome.ctaFallback");

  const hasTrustContent =
    !!content &&
    ((content.trustMarks?.length ?? 0) > 0 ||
      (content.customerLogos?.length ?? 0) > 0 ||
      (content.trustedByCount > 0 && content.trustedByLabel.trim() !== ""));

  return (
    <div className="landing-wrap">
      <div className="landing-powered" aria-hidden="true">
        {t("signup.shell.poweredBy")}
      </div>

      <div className="eyebrow">{t("signup.welcome.eyebrow")}</div>

      <h1 className="headline">
        <span>{t("signup.welcome.headlineLine1")}</span>
        <br />
        <span>{t("signup.welcome.headlineLine2")}</span>
        <span className="dot">.</span>
      </h1>

      <p className="lsub">{subcopy}</p>

      <div className="landing-cta">
        <Button
          type="button"
          variant="ghost"
          onClick={onGetStarted}
          className="campus-lime-btn auth-campus-btn-lime inline-flex h-[52px] items-center justify-between gap-3 px-6 text-[16px]"
        >
          <span>{ctaLabel}</span>
          <ArrowRight className="h-[18px] w-[18px] flip" aria-hidden="true" />
        </Button>

        <Link
          href="/login"
          className="campus-ghost-btn btn-ghost inline-flex h-[52px] items-center justify-center px-6 text-[16px] no-underline"
        >
          {t("signup.welcome.signIn")}
        </Link>

        {isError && (
          <div className="flex items-center gap-2 self-center text-[13px] text-[var(--ink2)]">
            <span>{t("signup.welcome.loadError")}</span>
            <Button
              type="button"
              variant="ghost"
              onClick={onRetry}
              className="h-auto p-0 font-semibold text-[var(--lime-text)] underline-offset-4 hover:bg-transparent hover:underline"
            >
              {t("signup.welcome.retry")}
            </Button>
          </div>
        )}
      </div>

      <div className="landing-check">
        <Check className="h-4 w-4 text-[var(--lime-text)]" aria-hidden="true" />
        <span>{t("signup.welcome.freeExplore")}</span>
        <span aria-hidden="true">·</span>
        <span>{t("signup.welcome.setupMinutes")}</span>
        <span aria-hidden="true">·</span>
        <span>{t("signup.welcome.cancelAnytime")}</span>
      </div>

      {hasTrustContent && content && (
        <aside className="mt-6 max-w-xl rounded-2xl border border-[var(--line)] bg-[rgba(10,15,20,0.46)] p-4 backdrop-blur-md">
          <TrustRow
            trustMarks={content.trustMarks}
            trustedByCount={content.trustedByCount}
            trustedByLabel={content.trustedByLabel}
          />
          {content.customerLogos.length > 0 && (
            <div className="mt-3 border-t border-[var(--line)] pt-3">
              <LogoMarquee
                logos={content.customerLogos}
                caption={t("signup.welcome.logosTitle")}
              />
            </div>
          )}
        </aside>
      )}

      <ol className="landing-steps" aria-label={t("signup.stepper.label")}>
        {PREVIEW_STEPS.map((step) => (
          <li key={step.num} className="ls">
            <div className="num">{step.num}</div>
            <div className="nm">{t(step.labelKey)}</div>
          </li>
        ))}
      </ol>
    </div>
  );
}

export default WelcomeScreen;
