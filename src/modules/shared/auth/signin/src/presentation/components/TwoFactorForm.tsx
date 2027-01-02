/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import { ArrowLeft, KeyRound, ShieldCheck } from "lucide-react";
import { useI18n } from "@core/providers/i18n-provider";
import { Button } from "@core/ui/button";
import { Input } from "@core/ui/input";
import { Label } from "@core/ui/label";
import { AuthOtpInput, AuthSecurityNote } from "@modules/auth/core";

interface TwoFactorFormProps {
  twoFactorCode: string;
  setTwoFactorCode: (code: string) => void;
  useBackupCode: boolean;
  isVerifying2FA: boolean;
  error: string;
  isRTL: boolean;
  handleVerify2FA: () => void;
  toggleBackupCode: () => void;
  goBackToCredentials: () => void;
}

/**
 * Auth Campus two-factor authentication form using `AuthOtpInput` (3+3 cells)
 * with a clean backup-code toggle.
 */
export function TwoFactorForm({
  twoFactorCode,
  setTwoFactorCode,
  useBackupCode,
  isVerifying2FA,
  error,
  isRTL,
  handleVerify2FA,
  toggleBackupCode,
  goBackToCredentials,
}: TwoFactorFormProps) {
  const { t } = useI18n();
  const translatedError = error ? (error.startsWith("auth.") ? t(error as any) : error) : null;

  return (
    <div className="login-state" data-state="two-factor" dir={isRTL ? "rtl" : "ltr"}>
      <button
        type="button"
        className="state-back"
        onClick={goBackToCredentials}
        disabled={isVerifying2FA}
      >
        <ArrowLeft className="ic flip" aria-hidden="true" />
        <span>{t("signinCampus.backToPassword")}</span>
      </button>

      <div className="state-view state-center">
        <span className="ring-ic">
          <ShieldCheck className="ic h-6 w-6" aria-hidden="true" />
        </span>

        <h1>{t("auth.twoFactor.title")}</h1>
        <p className="state-sub">
          {useBackupCode ? t("auth.twoFactor.enterBackupCode") : t("auth.twoFactor.enterAuthCode")}
        </p>

        {useBackupCode ? (
          <div className="w-full text-start">
            <Label htmlFor="backup-code" className="fl">
              {t("auth.twoFactor.backupCode")}
            </Label>
            <div className={translatedError ? "field field-error" : "field"}>
              <Input
                id="backup-code"
                type="text"
                dir="ltr"
                value={twoFactorCode}
                onChange={(e) => setTwoFactorCode(e.target.value)}
                placeholder="XXXX-XXXX"
                className="text-center font-mono text-lg tracking-[0.2em]"
                disabled={isVerifying2FA}
                autoFocus
                onKeyDown={(e) => {
                  if (e.key === "Enter" && twoFactorCode.trim()) handleVerify2FA();
                }}
              />
            </div>
            {translatedError && (
              <p className="msg err" role="alert" aria-live="assertive">
                {translatedError}
              </p>
            )}
          </div>
        ) : (
          <div className="w-full">
            <AuthOtpInput
              idPrefix="two-factor-code"
              value={twoFactorCode}
              onChange={setTwoFactorCode}
              onComplete={handleVerify2FA}
              size="sm"
              disabled={isVerifying2FA}
              error={translatedError}
              autoFocus
              ariaLabel={t("auth.twoFactor.title")}
            />
          </div>
        )}

        <Button
          type="button"
          disabled={isVerifying2FA || !twoFactorCode.trim()}
          onClick={handleVerify2FA}
          className="auth-campus-btn-lime signin-btn"
        >
          {isVerifying2FA ? (
            <>
              <span
                className="sx-spin1 inline-block h-4 w-4 rounded-full border-2 border-current border-t-transparent opacity-80"
                aria-hidden="true"
              />
              <span>{t("auth.twoFactor.verifying")}</span>
            </>
          ) : (
            <span>{t("auth.twoFactor.verify")}</span>
          )}
        </Button>

        <Button
          variant="ghost"
          type="button"
          className="btn-ghost state-action"
          onClick={toggleBackupCode}
          disabled={isVerifying2FA}
        >
          <KeyRound className="ic h-4 w-4" aria-hidden="true" />
          <span>
            {useBackupCode ? t("auth.twoFactor.useAuthenticator") : t("auth.twoFactor.useBackupCode")}
          </span>
        </Button>

        <AuthSecurityNote>{t("signinCampus.methods.twoFactorNote")}</AuthSecurityNote>
      </div>
    </div>
  );
}
