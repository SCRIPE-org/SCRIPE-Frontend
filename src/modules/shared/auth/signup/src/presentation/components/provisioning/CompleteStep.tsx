"use client";

import { useEffect, useRef } from "react";
import { ArrowRight, Check } from "lucide-react";
import { useEffectiveReducedMotion } from "@core/hooks/use-effective-reduced-motion";
import { useI18n } from "@core/providers/i18n-provider";
import { BRAND } from "@core/config/branding";
import { Button } from "@core/ui/button";
import { AuthCampusPanelHeader } from "@modules/auth/core";
import type { SignupWizardViewModel } from "../../viewmodels/useSignupWizard";

interface CompleteStepProps {
  wizard: SignupWizardViewModel;
}

/**
 * Auth Campus institution-ready success card (`scene="success"`).
 */
export function CompleteStep({ wizard }: CompleteStepProps) {
  const { t, direction } = useI18n();
  const reducedMotion = useEffectiveReducedMotion();
  const firedRef = useRef(false);

  useEffect(() => {
    if (firedRef.current) return;
    firedRef.current = true;
    if (typeof window === "undefined" || reducedMotion) return;

    void import("canvas-confetti").then((mod) => {
      const confetti = mod.default;
      confetti({
        particleCount: 65,
        spread: 68,
        origin: { y: 0.42 },
        colors: ["#C6FF00", "#D7D8D6", "#3F4347", "#0D0D0E", "#22c55e"],
        disableForReducedMotion: true,
      });
    });
  }, [reducedMotion]);

  const workspaceUrl = wizard.wizardData.subdomain
    ? `${wizard.wizardData.subdomain}.${BRAND.domain}`
    : wizard.wizardData.workspaceName || BRAND.domain;

  return (
    <div className="success-wrap" dir={direction}>
      <div className="panel success-card">
        <div className="mb-6">
          <AuthCampusPanelHeader mode="platform" />
        </div>

        <span className="big-ck">
          <Check className="h-9 w-9" strokeWidth={2.5} aria-hidden="true" />
        </span>

        <h2>{t("signup.complete.welcomeTitle")}</h2>

        <p className="mt-3 text-[15px] leading-relaxed text-[var(--ink2)]">
          {t("signup.complete.workspaceLiveAt")}{" "}
          <span dir="ltr" className="font-semibold text-[var(--lime-text)]">
            {workspaceUrl}
          </span>
          .
          <br />
          {t("signup.complete.workspaceSignInHint")}
        </p>

        <Button
          type="button"
          variant="ghost"
          onClick={wizard.goToLogin}
          className="campus-lime-btn mt-7 inline-flex h-12 w-full items-center justify-center gap-2 text-[15px]"
        >
          <span>{t("signup.complete.goToWorkspace")}</span>
          <ArrowRight className="h-4 w-4 flip" aria-hidden="true" />
        </Button>

        <Button
          type="button"
          variant="ghost"
          onClick={() => wizard.goToPhase("welcome")}
          className="campus-ghost-btn mt-3 inline-flex h-11 w-full items-center justify-center text-sm"
        >
          {t("signup.complete.backToStart")}
        </Button>

        <p className="mt-4 text-xs text-[var(--ink3)]">{t("signup.complete.redirecting")}</p>
      </div>
    </div>
  );
}

export default CompleteStep;
