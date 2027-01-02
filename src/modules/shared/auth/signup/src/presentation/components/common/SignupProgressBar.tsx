"use client";

import { useMemo } from "react";
import { Check, ChevronRight } from "lucide-react";
import { useI18n } from "@core/providers/i18n-provider";
import type { SignupPhase } from "../../viewmodels/useSignupWizard";

const STEPPER_PHASES = [
  "plan",
  "account",
  "verification",
  "workspace",
  "review",
] as const satisfies readonly SignupPhase[];

type StepperPhase = (typeof STEPPER_PHASES)[number];

const PHASE_LABEL_KEY: Record<StepperPhase, string> = {
  plan: "signup.steps.plan",
  account: "signup.steps.account",
  verification: "signup.steps.verify",
  workspace: "signup.steps.workspace",
  review: "signup.steps.review",
};

export interface SignupProgressBarProps {
  /** Current wizard phase. Phases outside the stepper render nothing. */
  phase: SignupPhase;
  /** Visual variant matching the active Auth Campus layout. */
  variant?: "horizontal" | "vertical" | "inline" | "pill";
}

/**
 * Auth Campus 5-step progress indicator supporting vertical (Account),
 * horizontal (Verify & Review), inline (Workspace), and pill (Plans) variants.
 */
export function SignupProgressBar({
  phase,
  variant = "horizontal",
}: SignupProgressBarProps) {
  const { t, direction } = useI18n();
  const currentIndex = (STEPPER_PHASES as readonly SignupPhase[]).indexOf(phase);
  const labels = useMemo(() => STEPPER_PHASES.map((p) => t(PHASE_LABEL_KEY[p])), [t]);

  if (currentIndex < 0) return null;

  if (variant === "vertical") {
    return (
      <ol
        dir={direction}
        className="steps-v"
        aria-label={t("signup.stepper.label")}
      >
        {STEPPER_PHASES.map((p, i) => {
          const done = i < currentIndex;
          const active = i === currentIndex;
          return (
            <li
              key={p}
              className={`sv ${done ? "done" : ""} ${active ? "cur" : ""}`}
              aria-current={active ? "step" : undefined}
            >
              <span className="n" aria-hidden="true">
                {done ? <Check className="h-4 w-4" strokeWidth={2.5} /> : i + 1}
              </span>
              <span className="sv-meta">
                <span className="t">{labels[i]}</span>
                {active && phase === "account" && (
                  <span className="active-chip">{t("signup.account.activeChip")}</span>
                )}
              </span>
            </li>
          );
        })}
      </ol>
    );
  }

  if (variant === "inline") {
    return (
      <ol
        dir={direction}
        className="steps-inline"
        aria-label={t("signup.stepper.label")}
      >
        {STEPPER_PHASES.map((p, i) => {
          const done = i < currentIndex;
          const active = i === currentIndex;
          return (
            <li key={p} className="contents">
              <span
                className={`si ${done ? "done" : ""} ${active ? "cur" : ""}`}
                aria-current={active ? "step" : undefined}
              >
                <span className="n" aria-hidden="true">
                  {done ? <Check className="h-3.5 w-3.5" strokeWidth={2.5} /> : i + 1}
                </span>
                <span>{labels[i]}</span>
              </span>
              {i < STEPPER_PHASES.length - 1 && (
                <span
                  aria-hidden="true"
                  className={`bar ${done ? "done" : ""}`}
                />
              )}
            </li>
          );
        })}
      </ol>
    );
  }

  if (variant === "pill") {
    return (
      <nav
        dir={direction}
        className="steps-pill"
        aria-label={t("signup.stepper.label")}
      >
        {STEPPER_PHASES.map((p, i) => {
          const done = i < currentIndex;
          const active = i === currentIndex;
          return (
            <span key={p} className="inline-flex items-center gap-2.5">
              {i > 0 && <ChevronRight className="chev flip" aria-hidden="true" />}
              <span
                className={`sp ${done ? "done" : ""} ${active ? "cur" : ""}`}
                aria-current={active ? "step" : undefined}
              >
                <span className="n" aria-hidden="true">
                  {done ? <Check className="h-3.5 w-3.5" strokeWidth={2.5} /> : i + 1}
                </span>
                <span className="t">{labels[i]}</span>
              </span>
            </span>
          );
        })}
      </nav>
    );
  }

  return (
    <ol
      dir={direction}
      className="steps-h"
      aria-label={t("signup.stepper.label")}
    >
      {STEPPER_PHASES.map((p, i) => {
        const done = i < currentIndex;
        const active = i === currentIndex;
        return (
          <li key={p} className="contents">
            <div
              className={`st ${done ? "done" : ""} ${active ? "cur" : ""}`}
              aria-current={active ? "step" : undefined}
            >
              <span className="n" aria-hidden="true">
                {done ? <Check className="h-3.5 w-3.5" strokeWidth={2.5} /> : i + 1}
              </span>
              <span className="t">{labels[i]}</span>
            </div>
            {i < STEPPER_PHASES.length - 1 && (
              <div aria-hidden="true" className={`bar ${done ? "done" : ""}`} />
            )}
          </li>
        );
      })}
    </ol>
  );
}

export default SignupProgressBar;
