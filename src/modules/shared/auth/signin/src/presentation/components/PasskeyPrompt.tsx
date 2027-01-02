"use client";

/**
 * PasskeyPrompt — Auth Campus WebAuthn/FIDO2 biometric passkey sign-in view.
 */
import { ArrowLeft, Fingerprint, KeyRound, Loader2, ShieldX } from "lucide-react";
import { useI18n } from "@core/providers/i18n-provider";
import { Button } from "@core/ui/button";
import { AuthSecurityNote } from "@modules/auth/core";
import type { PasskeyAuthVerifyResult } from "@modules/auth/core/domain/types/AuthTypes";
import { usePasskeyLoginViewModel } from "../viewmodels/usePasskeyLoginViewModel";

/** Props for {@link PasskeyPrompt}. */
interface PasskeyPromptProps {
  onSuccess: (result: PasskeyAuthVerifyResult) => void | Promise<void>;
  onTwoFactorRequired?: (pendingToken: string, staySignedIn: boolean) => void;
  onBack: () => void;
  isRTL: boolean;
  tenantId?: string | null;
  identifier?: string;
}

/** WebAuthn / FIDO2 biometric passkey sign-in prompt view. */
export function PasskeyPrompt({
  onSuccess,
  onTwoFactorRequired,
  onBack,
  isRTL,
  tenantId,
  identifier,
}: PasskeyPromptProps) {
  const { t } = useI18n();
  const vm = usePasskeyLoginViewModel(onSuccess, tenantId, identifier, onTwoFactorRequired);

  if (!vm.isSupported) {
    return (
      <div className="login-state" data-state="passkey" dir={isRTL ? "rtl" : "ltr"}>
        <button type="button" className="state-back" onClick={onBack}>
          <ArrowLeft className="ic flip" aria-hidden="true" />
          <span>{t("signinCampus.backToPassword")}</span>
        </button>

        <div className="state-view state-center">
          <span className="ring-ic">
            <ShieldX className="ic h-6 w-6 text-nx-danger" aria-hidden="true" />
          </span>
          <h1>{t("auth.passkey.notSupportedTitle")}</h1>
          <p className="state-sub">{t("auth.passkey.notSupportedDesc")}</p>
          <AuthSecurityNote>{t("signinCampus.methods.passkeyNote")}</AuthSecurityNote>
        </div>
      </div>
    );
  }

  return (
    <div className="login-state" data-state="passkey" dir={isRTL ? "rtl" : "ltr"}>
      <button type="button" className="state-back" onClick={onBack} disabled={vm.isLoading}>
        <ArrowLeft className="ic flip" aria-hidden="true" />
        <span>{t("signinCampus.backToPassword")}</span>
      </button>

      <div className="state-view state-center">
        <span className="ring-ic">
          {vm.isLoading ? (
            <Loader2 className="ic h-6 w-6 animate-spin motion-reduce:animate-none" aria-hidden="true" />
          ) : (
            <Fingerprint className="ic h-6 w-6" aria-hidden="true" />
          )}
        </span>

        <h1>{t("signinCampus.methods.passkeyTitle")}</h1>
        <p className="state-sub">{t("signinCampus.methods.passkeySub")}</p>

        <Button
          type="button"
          data-testid="passkey-authenticate-btn"
          onClick={() => void vm.authenticateWithPasskey()}
          disabled={vm.isLoading}
          className="auth-campus-btn-lime state-action"
        >
          {vm.isLoading ? (
            <>
              <Loader2 className="ic h-4 w-4 animate-spin motion-reduce:animate-none" aria-hidden="true" />
              <span>{t("auth.passkey.authenticating")}</span>
            </>
          ) : (
            <>
              <KeyRound className="ic h-4 w-4" aria-hidden="true" />
              <span>{t("signinCampus.methods.passkeyContinue")}</span>
            </>
          )}
        </Button>

        {vm.error && (
          <p className="msg err w-full" role="alert">
            {vm.error}
          </p>
        )}

        <AuthSecurityNote>{t("signinCampus.methods.passkeyNote")}</AuthSecurityNote>
      </div>
    </div>
  );
}
