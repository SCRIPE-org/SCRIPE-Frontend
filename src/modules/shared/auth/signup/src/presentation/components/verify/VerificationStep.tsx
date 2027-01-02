"use client";

import { useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  Loader2,
  Lock,
  Mail,
  RotateCcw,
  ShieldCheck,
} from "lucide-react";
import { Button } from "@core/ui/button";
import { useI18n } from "@core/providers/i18n-provider";
import { AuthOtpInput, AuthSecurityNote } from "@modules/auth/core";
import type { SignupWizardViewModel } from "../../viewmodels/useSignupWizard";
import { SignupProgressBar } from "../common/SignupProgressBar";

const OTP_LENGTH = 6;

interface VerificationStepProps {
  wizard: SignupWizardViewModel;
}

/**
 * Auth Campus email OTP verification step (`scene="verify"`).
 * Uses the unified `AuthOtpInput` (3+3 cells) from `@modules/auth/core` with
 * live error shake/clear feedback and no hardcoded demo bypass hints.
 */
export function VerificationStep({ wizard }: VerificationStepProps) {
  const { t, direction } = useI18n();
  const { otpCode, setOtpCode, isSubmitting, otpResendCooldown } = wizard;
  const [errorNonce, setErrorNonce] = useState(0);
  const prevErrorRef = useRef<string>("");

  useEffect(() => {
    if (wizard.error && wizard.error !== prevErrorRef.current) {
      setErrorNonce((n) => n + 1);
    }
    prevErrorRef.current = wizard.error;
  }, [wizard.error]);

  // Auto-submit once 6 digits are entered; otpCode is the sole dependency on purpose.
  useEffect(() => {
    if (otpCode.length === OTP_LENGTH && !isSubmitting) {
      wizard.verifyOtp();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [otpCode]);

  const maskedEmail = wizard.wizardData.email.replace(
    /^(.{2})(.*)(@.*)$/,
    (_, start: string, mid: string, end: string) =>
      start + "•".repeat(Math.min(mid.length, 5)) + end,
  );

  return (
    <div className="split" dir={direction}>
      <div className="split-left">
        <h1 className="headline">
          <span>{t("signup.verification.heroLine1")}</span>
          <br />
          <span>{t("signup.verification.heroLine2")}</span>
        </h1>
        <div className="vrule" aria-hidden="true" />
        <p className="ssub">{t("signup.verification.heroSub")}</p>

        <div className="feat-inline">
          <div className="fi">
            <ShieldCheck className="h-5 w-5" aria-hidden="true" />
            <span>{t("signup.verification.trustSecure")}</span>
          </div>
          <div className="fi">
            <Lock className="h-5 w-5" aria-hidden="true" />
            <span>{t("signup.verification.trustProtected")}</span>
          </div>
          <div className="fi">
            <Building2 className="h-5 w-5" aria-hidden="true" />
            <span>{t("signup.verification.trustInstitutions")}</span>
          </div>
        </div>
      </div>

      <div className="panel split-panel">
        <SignupProgressBar phase="verification" variant="horizontal" />

        <div className="mt-7 text-center">
          <h2 className="text-[28px] font-bold text-[var(--ink)]">
            {t("signup.verification.title")}
          </h2>
          <p className="mt-2 text-[14.5px] leading-relaxed text-[var(--ink2)]">
            {t("signup.verification.sentCode")}{" "}
            <strong dir="ltr" className="font-semibold text-[var(--lime-text)]">
              {maskedEmail}
            </strong>
          </p>
        </div>

        <div className="mt-7 flex justify-center">
          <AuthOtpInput
            idPrefix="signup-otp"
            length={OTP_LENGTH}
            value={otpCode}
            onChange={setOtpCode}
            disabled={isSubmitting}
            error={wizard.error || null}
            errorNonce={errorNonce}
            autoFocus
            ariaLabel={t("signup.verification.codeInputLabel")}
          />
        </div>

        <p className="mt-6 flex flex-wrap items-center justify-center gap-1.5 text-sm text-[var(--ink2)]">
          <span>{t("signup.verification.didntReceive")}</span>
          <Button
            type="button"
            variant="ghost"
            onClick={wizard.resendOtp}
            disabled={otpResendCooldown > 0 || isSubmitting}
            className="h-auto inline-flex items-center gap-1 p-0 text-sm font-semibold text-[var(--lime-text)] underline underline-offset-4 hover:bg-transparent disabled:text-[var(--ink3)] disabled:no-underline"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>
              {otpResendCooldown > 0
                ? t("signup.verification.resendIn", { seconds: String(otpResendCooldown) })
                : t("signup.verification.resendCode")}
            </span>
          </Button>
        </p>

        <Button
          type="button"
          variant="ghost"
          onClick={wizard.verifyOtp}
          disabled={isSubmitting || otpCode.length < OTP_LENGTH}
          aria-busy={isSubmitting}
          className="campus-lime-btn mt-5 inline-flex h-12 w-full items-center justify-center gap-2 text-[15px] disabled:opacity-60"
        >
          {isSubmitting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              <span className="sr-only">{t("signup.common.loading")}</span>
            </>
          ) : (
            <>
              <span>{t("signup.verification.verifyAndContinue")}</span>
              <ArrowRight className="h-4 w-4 flip" aria-hidden="true" />
            </>
          )}
        </Button>

        <div className="verify-alt">
          <Button
            type="button"
            variant="ghost"
            onClick={wizard.changeEmail}
            disabled={isSubmitting}
            className="h-auto inline-flex items-center gap-1.5 p-0 text-sm font-medium text-[var(--ink2)] hover:bg-transparent hover:text-[var(--ink)]"
          >
            <Mail className="h-4 w-4" aria-hidden="true" />
            <span>{t("signup.verification.changeEmail")}</span>
          </Button>
          <span className="sep" aria-hidden="true" />
          <Button
            type="button"
            variant="ghost"
            onClick={wizard.changeEmail}
            disabled={isSubmitting}
            className="h-auto inline-flex items-center gap-1.5 p-0 text-sm font-medium text-[var(--ink2)] hover:bg-transparent hover:text-[var(--ink)]"
          >
            <ArrowLeft className="h-4 w-4 flip" aria-hidden="true" />
            <span>{t("signup.verification.back")}</span>
          </Button>
        </div>

        <div className="verify-foot">
          <AuthSecurityNote>{t("signup.verification.codeExpiresNote")}</AuthSecurityNote>
        </div>
      </div>
    </div>
  );
}

export default VerificationStep;
