"use client";

import * as React from "react";
import { RefreshCw } from "lucide-react";
import { useI18n } from "@core/providers/i18n-provider";
import { Button } from "@core/ui/button";
import { AuthOtpInput } from "@modules/auth/core";
import { StepDots } from "./StepDots";
import type { UsePasswordRecoveryViewModelReturn } from "../viewmodels/usePasswordRecoveryViewModel";

interface OtpStepProps {
  vm: UsePasswordRecoveryViewModelReturn;
  totalSteps: number;
}

/**
 * Step 3 (6-digit OTP verification) powered by the shared 3+3 Auth Campus OTP input.
 * Always isolated `dir="ltr"` inside RTL layouts with shake + clear + refocus on error.
 */
export function OtpStep({ vm, totalSteps }: OtpStepProps) {
  const { t } = useI18n();
  const [errorNonce, setErrorNonce] = React.useState(0);
  const prevErrorRef = React.useRef<string>("");

  const resolveError = (err: string) => {
    if (!err) return "";
    if (err.startsWith("auth.")) {
      try {
        const translated = t(err as Parameters<typeof t>[0]);
        return translated ?? err;
      } catch {
        return err;
      }
    }
    return err;
  };

  const displayError = resolveError(vm.error);

  React.useEffect(() => {
    if (vm.error && vm.error !== prevErrorRef.current) {
      setErrorNonce((n) => n + 1);
    }
    prevErrorRef.current = vm.error;
  }, [vm.error]);

  return (
    <div className="flex flex-1 flex-col">
      <h1>{t("auth.enterOtpTitle")}</h1>
      <p className="sub">
        {t("auth.enterOtpSubtitle").replace("{{email}}", "")}{" "}
        <strong className="font-semibold text-[var(--ink)]">
          <bdi dir="ltr" className="inline-block">
            {vm.email}
          </bdi>
        </strong>
      </p>

      <StepDots current={3} total={totalSteps} />

      <form onSubmit={vm.submitOtp} className="mt-5 flex flex-col gap-4">
        <AuthOtpInput
          value={vm.otp}
          onChange={vm.setOtp}
          onComplete={() => void vm.submitOtp()}
          disabled={vm.isLoading}
          error={displayError || null}
          errorNonce={errorNonce}
          autoFocus
          idPrefix="reset-otp"
          ariaLabel={t("auth.enterOtpTitle")}
        />

        <Button
          type="submit"
          disabled={!vm.canSubmitOtp || vm.isLoading}
          loading={vm.isLoading}
          className="btn-lime"
        >
          {t("auth.verifyCode")}
        </Button>
      </form>

      <div className="flex justify-center">
        <Button
          type="button"
          variant="ghost"
          onClick={() => void vm.resendCode()}
          disabled={vm.cooldown > 0 || vm.isLoading}
          className="recovery-resend-btn"
        >
          <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
          <span>
            {vm.cooldown > 0
              ? t("auth.resendCooldown").replace("{{seconds}}", String(vm.cooldown))
              : t("auth.resendCode")}
          </span>
        </Button>
      </div>
    </div>
  );
}
