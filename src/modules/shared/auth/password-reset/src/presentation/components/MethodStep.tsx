"use client";

import * as React from "react";
import { ChevronRight, Inbox, Smartphone } from "lucide-react";
import { useI18n } from "@core/providers/i18n-provider";
import { Button } from "@core/ui/button";
import { StepDots } from "./StepDots";
import type { UsePasswordRecoveryViewModelReturn } from "../viewmodels/usePasswordRecoveryViewModel";

interface MethodStepProps {
  vm: UsePasswordRecoveryViewModelReturn;
  totalSteps: number;
}

/**
 * Step 2 (delivery channel choice: OTP vs Magic Link) rendered on frosted Auth Campus cards.
 */
export function MethodStep({ vm, totalSteps }: MethodStepProps) {
  const { t } = useI18n();

  return (
    <div className="flex flex-1 flex-col">
      <h1>{t("auth.chooseMethodTitle")}</h1>
      <p className="sub">
        {t("auth.chooseMethodSubtitle").replace("{{email}}", "")}{" "}
        <strong className="font-semibold text-[var(--ink)]">
          <bdi dir="ltr" className="inline-block">
            {vm.email}
          </bdi>
        </strong>
      </p>

      <StepDots current={2} total={totalSteps} />

      <div className="recovery-method-list mt-5">
        <Button
          type="button"
          variant="ghost"
          onClick={() => void vm.chooseMethod("otp")}
          disabled={vm.isLoading}
          className="recovery-method-card"
        >
          <span className="recovery-method-icon" aria-hidden="true">
            <Smartphone className="h-5 w-5" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="recovery-method-title block">{t("auth.otpMethodLabel")}</span>
            <span className="recovery-method-desc block">{t("auth.otpMethodDesc")}</span>
          </span>
          <ChevronRight
            className="auth-ic-flip h-4 w-4 shrink-0 text-[var(--ink3)]"
            aria-hidden="true"
          />
        </Button>

        <Button
          type="button"
          variant="ghost"
          onClick={() => void vm.chooseMethod("magic-link")}
          disabled={vm.isLoading}
          className="recovery-method-card"
        >
          <span className="recovery-method-icon" aria-hidden="true">
            <Inbox className="h-5 w-5" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="recovery-method-title block">{t("auth.magicLinkMethodLabel")}</span>
            <span className="recovery-method-desc block">{t("auth.magicLinkMethodDesc")}</span>
          </span>
          <ChevronRight
            className="auth-ic-flip h-4 w-4 shrink-0 text-[var(--ink3)]"
            aria-hidden="true"
          />
        </Button>
      </div>

      {vm.error && (
        <p className="msg err" role="alert" aria-live="assertive">
          {vm.error}
        </p>
      )}

      {vm.isLoading && (
        <output className="mt-5 flex justify-center" aria-live="polite">
          <span className="spinner" aria-hidden="true" />
        </output>
      )}
    </div>
  );
}
