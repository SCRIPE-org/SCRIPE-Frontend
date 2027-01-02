"use client";

import { ArrowLeft } from "lucide-react";
import { useI18n } from "@core/providers/i18n-provider";
import { Button } from "@core/ui/button";
import { PhoneInput } from "@core/ui/phone-input";
import { Label } from "@core/ui/label";
import { AuthOtpInput, AuthSecurityNote } from "@modules/auth/core";
import { usePhoneOtpViewModel } from "../viewmodels/usePhoneOtpViewModel";
import type { TokenLoginPayload } from "../viewmodels/useTokenLogin";
import { PostCredentialWorkspaceSelector } from "./PostCredentialWorkspaceSelector";

interface PhoneOtpFormProps {
  onSuccess: (result: TokenLoginPayload) => void | Promise<void>;
  onBack: () => void;
  isRTL: boolean;
  tenantId?: string | null;
  onTwoFactorRequired?: (pendingToken: string, staySignedIn: boolean) => void;
}

/**
 * Auth Campus phone/SMS OTP login view.
 * Uses `AuthOtpInput` (3+3 grouped cells, `size="sm"`, isolated `dir="ltr"`).
 */
export function PhoneOtpForm({
  onSuccess,
  onBack,
  isRTL,
  tenantId,
  onTwoFactorRequired,
}: PhoneOtpFormProps) {
  const { t } = useI18n();
  const vm = usePhoneOtpViewModel(onSuccess, { tenantId, onTwoFactorRequired });

  if (vm.step === "workspace-selection") {
    return (
      <PostCredentialWorkspaceSelector
        email={vm.phone}
        workspaces={vm.availableWorkspaces}
        onSelect={(ws) => {
          void Promise.resolve(vm.selectWorkspace(ws)).catch(() => {});
        }}
        onSwitchToPassword={onBack}
        onBack={vm.changeNumber}
        isLoading={vm.isLoading}
        error={vm.error}
      />
    );
  }

  if (vm.step === "phone") {
    return (
      <div className="login-state" data-state="phone" dir={isRTL ? "rtl" : "ltr"}>
        <button type="button" className="state-back" onClick={onBack} disabled={vm.isLoading}>
          <ArrowLeft className="ic flip" aria-hidden="true" />
          <span>{t("signinCampus.backToPassword")}</span>
        </button>

        <div className="state-view">
          <h1>{t("signinCampus.methods.phoneTitle")}</h1>
          <p className="state-sub">{t("signinCampus.methods.phoneSub")}</p>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              void vm.requestOtp();
            }}
            noValidate
          >
            <Label htmlFor="phone-number" className="fl">
              {t("signinCampus.methods.phoneMobileLabel")}
            </Label>
            <PhoneInput
              id="phone-number"
              value={vm.phone}
              onChange={vm.setPhone}
              className="h-[52px]"
              error={vm.error}
            />

            <Button
              type="submit"
              disabled={vm.isLoading || !vm.phone.trim()}
              className="auth-campus-btn-lime signin-btn"
            >
              {vm.isLoading ? (
                <span className="flex items-center justify-center gap-2">
                  <span className="sx-spin1 inline-block h-4 w-4 rounded-full border-2 border-current border-t-transparent opacity-80" />
                  {t("common.loading") || "Sending…"}
                </span>
              ) : (
                t("signinCampus.methods.phoneSendCode")
              )}
            </Button>

            {vm.error && (
              <p className="msg err" role="alert" aria-live="assertive">
                {vm.error}
              </p>
            )}
          </form>

          <AuthSecurityNote>{t("signinCampus.methods.phoneNote")}</AuthSecurityNote>
        </div>
      </div>
    );
  }

  return (
    <div className="login-state" data-state="phone" dir={isRTL ? "rtl" : "ltr"}>
      <button type="button" className="state-back" onClick={vm.changeNumber} disabled={vm.isLoading}>
        <ArrowLeft className="ic flip" aria-hidden="true" />
        <span>{t("signinCampus.methods.phoneChangeNumber")}</span>
      </button>

      <div className="state-view">
        <h1>{t("signinCampus.methods.phoneEnterCode")}</h1>
        <p className="state-sub">
          {t("signinCampus.methods.phoneCodeSentTo")}{" "}
          <bdi className="font-semibold" style={{ color: "var(--ink)" }}>
            {vm.phone}
          </bdi>
        </p>

        <AuthOtpInput
          idPrefix="phone-otp-code"
          value={vm.code}
          onChange={vm.setCode}
          onComplete={() => void vm.verifyOtp()}
          size="sm"
          disabled={vm.isLoading}
          error={vm.error || null}
          errorNonce={vm.shakeKey}
          autoFocus
          ariaLabel={t("auth.phoneOtp.codeLabel")}
        />

        <Button
          type="button"
          onClick={() => void vm.verifyOtp()}
          disabled={vm.isLoading || vm.code.length !== 6}
          className="auth-campus-btn-lime signin-btn"
        >
          {vm.isLoading ? (
            <span className="flex items-center justify-center gap-2">
              <span className="sx-spin1 inline-block h-4 w-4 rounded-full border-2 border-current border-t-transparent opacity-80" />
              {t("common.loading") || "Verifying…"}
            </span>
          ) : (
            t("signinCampus.methods.phoneVerify")
          )}
        </Button>

        <p className="resend-row">
          <span>{t("signinCampus.methods.phoneDidntReceive")}</span>
          <button
            type="button"
            disabled={vm.cooldown > 0 || vm.isLoading}
            onClick={() => void vm.resendOtp()}
          >
            {t("signinCampus.methods.phoneResend")}
          </button>
          {vm.cooldown > 0 && (
            <span>
              · {t("signinCampus.methods.phoneResendIn", { seconds: vm.cooldown })}
            </span>
          )}
        </p>
      </div>
    </div>
  );
}
