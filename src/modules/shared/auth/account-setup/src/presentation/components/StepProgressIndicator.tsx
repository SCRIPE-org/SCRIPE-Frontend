"use client";

import React from "react";
import { Check, KeyRound, ShieldCheck, Sparkles, User } from "lucide-react";
import { cn } from "@core/common/utils";
import { Button } from "@core/ui/button";
import { useI18n } from "@core/providers/i18n-provider";
import type { SetupStep } from "../viewmodels/useAccountSetupViewModel";

export interface StepProgressProps {
  currentStep: SetupStep;
  hasCustomFields: boolean;
  onStepClick?: (step: SetupStep) => void;
}

/**
 * Auth Campus responsive stepper progress indicator for mobile and compact screens.
 */
export function StepProgressIndicator({
  currentStep,
  hasCustomFields,
  onStepClick,
}: StepProgressProps) {
  const { t } = useI18n();

  const steps = [
    { id: 1 as SetupStep, title: t("auth.accountSetup.step1Security"), icon: KeyRound },
    { id: 2 as SetupStep, title: t("auth.accountSetup.step2Profile"), icon: User },
    ...(hasCustomFields
      ? [{ id: 3 as SetupStep, title: t("auth.accountSetup.step3Attributes"), icon: ShieldCheck }]
      : []),
    { id: 4 as SetupStep, title: t("auth.accountSetup.step4Celebration"), icon: Sparkles },
  ];

  const currentStepObj = steps.find((s) => s.id === currentStep) ?? steps[0];

  return (
    <nav aria-label={t("auth.accountSetup.onboardingStages")} className="w-full">
      <div className="space-y-2 sm:hidden">
        <div className="flex items-center justify-between text-xs">
          <span className="text-[11px] font-semibold text-[var(--ink3)]">
            {t("common.stepOfTotal", { current: currentStep, total: steps.length })}
          </span>
          <span className="font-semibold text-[var(--ink)]">{currentStepObj.title}</span>
        </div>
        <div
          role="progressbar"
          aria-valuenow={Math.round((currentStep / steps.length) * 100)}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label={t("auth.accountSetup.onboardingStages")}
          className="setup-progress-track"
        >
          <div
            className="setup-progress-fill"
            style={{ width: `${(currentStep / steps.length) * 100}%` }}
          />
        </div>
      </div>

      <ol className="hidden items-center justify-between gap-2 sm:flex">
        {steps.map((step, idx) => {
          const isDone = currentStep > step.id || currentStep === 4;
          const isCurrent = currentStep === step.id;
          const Icon = step.icon;

          return (
            <React.Fragment key={step.id}>
              <li className="flex flex-1 items-center">
                <Button
                  variant="ghost"
                  type="button"
                  onClick={() => onStepClick?.(step.id)}
                  disabled={step.id > currentStep}
                  aria-current={isCurrent ? "step" : undefined}
                  aria-label={`${step.id}: ${step.title}`}
                  className={cn(
                    "flex h-auto w-full flex-col items-center gap-1.5 rounded-lg p-1.5 text-center hover:bg-transparent",
                    step.id > currentStep ? "cursor-not-allowed opacity-45" : "cursor-pointer",
                  )}
                >
                  <div
                    className={cn(
                      "setup-step-btn !h-8 !w-8 !rounded-full",
                      isDone && !isCurrent && "done",
                      isCurrent && "current",
                    )}
                  >
                    {isDone && !isCurrent ? (
                      <Check className="h-3.5 w-3.5" strokeWidth={2.5} aria-hidden="true" />
                    ) : (
                      <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                    )}
                  </div>
                  <span
                    className={cn(
                      "text-xs",
                      isCurrent
                        ? "font-semibold text-[var(--ink)]"
                        : isDone
                          ? "font-medium text-[var(--ink2)]"
                          : "text-[var(--ink3)]",
                    )}
                  >
                    {step.title}
                  </span>
                </Button>
              </li>
              {idx < steps.length - 1 && (
                <li
                  className="mb-5 h-0.5 flex-1 rounded-full"
                  style={{
                    background:
                      currentStep > steps[idx + 1].id || (currentStep > step.id && currentStep !== 1)
                        ? "var(--lime)"
                        : "var(--line)",
                  }}
                  aria-hidden="true"
                />
              )}
            </React.Fragment>
          );
        })}
      </ol>
    </nav>
  );
}
