/**
 * PasswordRecoveryView — Auth Campus presentation shell for `/forgot-password` and
 * `/reset-password` recovery journeys.
 *
 * Unifies:
 * - Multi-step self-service recovery (`/forgot-password`)
 * - Direct OTP / `#token=` magic-link callback (`/reset-password`)
 * - Active-session notice + clean sign-out / post-reset session purge
 * - Dynamic backend PasswordPolicy validation and context preservation (`_tenant`, `redirect`, `email`)
 *
 * @module auth/password-reset/presentation/views
 */
"use client";

import { useEffect } from "react";
import Link from "@core/routing/link";
import { AlertTriangle, ArrowLeft, ShieldAlert } from "lucide-react";
import { useI18n } from "@core/providers/i18n-provider";
import { BRAND } from "@core/config/branding";
import { isPlatformDomain } from "@core/common/origin-routing";
import { Button } from "@core/ui/button";
import { AuthCampusSplitShell } from "@modules/auth/core";
import { useTenantResolution } from "@modules/auth/core/src/presentation/viewmodels/useTenantResolution";
import { useLoginBrandingTokens } from "@modules/auth/core/src/presentation/viewmodels/useLoginBrandingTokens";
import "../styles/recovery-campus.css";
import {
  usePasswordRecoveryViewModel,
  type PasswordRecoveryMode,
} from "../viewmodels/usePasswordRecoveryViewModel";
import { RequestStep } from "../components/RequestStep";
import { MethodStep } from "../components/MethodStep";
import { OtpStep } from "../components/OtpStep";
import { WorkspacesStep } from "../components/WorkspacesStep";
import { NewPasswordStep } from "../components/NewPasswordStep";
import { SuccessStep } from "../components/SuccessStep";

export interface PasswordRecoveryViewProps {
  mode: PasswordRecoveryMode;
}

/**
 * Shared Auth Campus split-shell view rendering all password recovery states for both routes.
 */
export function PasswordRecoveryView({ mode }: PasswordRecoveryViewProps) {
  const { t } = useI18n();
  const { tenantId, branding } = useTenantResolution(
    mode === "reset" ? "reset-password" : "forgot-password",
  );

  useLoginBrandingTokens({
    loginBrandingJson: branding?.loginBrandingJson ?? null,
    isSafeMode: branding?.isSafeMode ?? false,
  });

  const hostname = typeof window !== "undefined" ? window.location.hostname : "";
  const isPlatformMode = isPlatformDomain(hostname) && !tenantId;
  const companyName = branding?.companyName ?? branding?.name ?? BRAND.name;

  const vm = usePasswordRecoveryViewModel({
    mode,
    tenantId,
    brandingPolicy: branding?.passwordPolicy ?? null,
    fallbackErrorMessage:
      mode === "reset" ? t("auth.resetFailed") : t("auth.resetPasswordFailedError"),
  });

  useEffect(() => {
    if (typeof document !== "undefined") {
      document.title = `${t("auth.resetPassword")} — ${companyName}`;
    }
  }, [companyName, t]);

  const totalSteps = 5;
  const stepIndex =
    {
      request: 1,
      method: 2,
      otp: 3,
      "verifying-link": 3,
      workspaces: 4,
      "new-password": 5,
      success: 5,
      "invalid-link": 1,
    }[vm.step] ?? 1;

  const canGoBackStep =
    mode === "forgot" &&
    (vm.step === "method" ||
      vm.step === "otp" ||
      vm.step === "workspaces" ||
      vm.step === "new-password");

  const showStepBar = vm.step !== "verifying-link" && vm.step !== "request" && vm.step !== "success";

  return (
    <AuthCampusSplitShell
      scene="forgot"
      mode={isPlatformMode ? "platform" : "tenant"}
      logoSrc={branding?.logoUrl ?? undefined}
      companyName={companyName}
      headline={branding?.loginHeadline}
      subtitle={branding?.loginSubtitle}
      termsOfServiceUrl={branding?.termsOfServiceUrl}
      privacyPolicyUrl={branding?.privacyPolicyUrl}
      compact={vm.step !== "request"}
      stateKey={`${mode}:${vm.step}`}
    >
      <div className="recovery-body">
        {showStepBar && (
          <div className="recovery-step-bar">
            {canGoBackStep ? (
              <Button
                type="button"
                variant="ghost"
                onClick={vm.goBack}
                className="recovery-back-link"
              >
                <ArrowLeft className="auth-ic-flip h-4 w-4" aria-hidden="true" />
                <span>{t("auth.back")}</span>
              </Button>
            ) : (
              <Link href={vm.loginHref} className="recovery-back-link">
                <ArrowLeft className="auth-ic-flip h-4 w-4" aria-hidden="true" />
                <span>{t("auth.backToLogin")}</span>
              </Link>
            )}

            {mode === "forgot" && vm.step !== "invalid-link" && (
              <span className="recovery-step-count">
                {stepIndex}/{totalSteps}
              </span>
            )}
          </div>
        )}

        {vm.hasActiveSession && vm.step !== "success" && vm.step !== "verifying-link" && (
          <output
            className="recovery-session-card"
            data-testid="recovery-active-session-notice"
          >
            <div className="recovery-session-head">
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-[#cda961]" aria-hidden="true" />
              <div className="min-w-0">
                <p className="recovery-session-title">{t("auth.recoveryActiveSessionTitle")}</p>
                <p className="recovery-session-desc">
                  {vm.activeSessionEmail
                    ? t("auth.recoveryActiveSessionDesc").replace(
                        "{{email}}",
                        vm.activeSessionEmail,
                      )
                    : t("auth.recoveryActiveSessionDescAnonymous")}
                </p>
                <p className="recovery-session-note">{t("auth.recoverySigningOutNotice")}</p>
              </div>
            </div>
            <div className="recovery-session-actions">
              <Button
                type="button"
                variant="ghost"
                loading={vm.isSigningOutSession}
                disabled={vm.isSigningOutSession}
                onClick={() => void vm.signOutActiveSession()}
                className="btn-ghost recovery-session-btn"
              >
                {vm.isSigningOutSession
                  ? t("auth.recoverySigningOut")
                  : t("auth.recoverySignOutAndContinue")}
              </Button>
              <Button
                type="button"
                variant="ghost"
                onClick={vm.returnToDashboard}
                className="recovery-back-link recovery-session-btn"
              >
                {t("auth.recoveryReturnToDashboard")}
              </Button>
            </div>
          </output>
        )}

        {vm.step === "verifying-link" && (
          <output className="recovery-center-state py-10" aria-live="polite">
            <div className="spinner" aria-hidden="true" />
            <p className="sub">{t("auth.verifyingLink")}</p>
          </output>
        )}

        {vm.step === "invalid-link" && (
          <div className="recovery-center-state">
            <div className="ring-ic">
              <AlertTriangle className="h-6 w-6" aria-hidden="true" />
            </div>
            <div>
              <h1>{t("auth.invalidResetLink")}</h1>
              <p className="sub">{t("auth.invalidResetLinkDesc")}</p>
            </div>
            <Button asChild className="btn-lime">
              <Link href={vm.forgotPasswordHref}>{t("auth.requestNewLink")}</Link>
            </Button>
          </div>
        )}

        {vm.step === "request" && <RequestStep vm={vm} totalSteps={totalSteps} />}
        {vm.step === "method" && <MethodStep vm={vm} totalSteps={totalSteps} />}
        {vm.step === "otp" && <OtpStep vm={vm} totalSteps={totalSteps} />}
        {vm.step === "workspaces" && (
          <WorkspacesStep vm={vm} totalSteps={totalSteps} showStepDots={mode === "forgot"} />
        )}
        {vm.step === "new-password" && (
          <NewPasswordStep vm={vm} totalSteps={totalSteps} showStepDots={mode === "forgot"} />
        )}
        {vm.step === "success" && <SuccessStep vm={vm} />}
      </div>
    </AuthCampusSplitShell>
  );
}
