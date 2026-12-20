"use client";

import { AlertTriangle } from "lucide-react";
import { useI18n } from "@core/providers/i18n-provider";
import type { SlotConfig } from "@modules/auth/core/domain/entities/LoginBrandingTypes";
import type { AccessibilityConfig } from "@modules/auth/core/src/presentation/viewmodels/useLoginBrandingTokens";
import type { useLoginViewModel } from "../viewmodels/use-login-viewmodel";
import type { useSsoProviders } from "../viewmodels/useSsoProviders";
import { CredentialsForm } from "./CredentialsForm";
import { CredentialsFormFooter } from "./CredentialsFormFooter";
import { SsoOnlyCredentialsPanel } from "./SsoOnlyCredentialsPanel";
import { MagicLinkRequestForm } from "./MagicLinkRequestForm";
import { MagicLinkSentScreen } from "./MagicLinkSentScreen";
import { PostCredentialWorkspaceSelector } from "./PostCredentialWorkspaceSelector";
import { SlotRenderer } from "./SlotRenderer";
import { SsoProviderButtons } from "./SsoProviderButtons";
import { TwoFactorForm } from "./TwoFactorForm";
import { lazy, Suspense } from "react";
import { PasskeyPrompt } from "./PasskeyPrompt";
import { QrSignInView } from "./QrSignInView";
import { useTokenLogin } from "../viewmodels/useTokenLogin";

const PhoneOtpForm = lazy(() =>
  import("./PhoneOtpForm").then(({ PhoneOtpForm }) => ({ default: PhoneOtpForm })),
);

type LoginViewModel = ReturnType<typeof useLoginViewModel>;
type SsoProvidersViewModel = ReturnType<typeof useSsoProviders>;

interface LoginFormRouterProps {
  vm: LoginViewModel;
  sso: SsoProvidersViewModel;
  tenantId: string | null;
  slotConfig: SlotConfig;
  a11y: AccessibilityConfig;
  isRTL: boolean;
  safeModeActive: boolean;
  /** True when rendered on the platform login surface (no tenant scope). */
  isPlatformMode?: boolean;
  /** Tenant authentication enforcement mode resolved from workspace branding. */
  authenticationMode?: "Hybrid" | "SsoOnly";
  /** Whether eligible owners can use break-glass local sign-in when SsoOnly is enforced. */
  allowOwnerBreakGlassLocalLogin?: boolean;
  /** Optional tenant-provided Terms of Service URL (validated to http/https only). */
  termsOfServiceUrl?: string | null;
  /** Optional tenant-provided Privacy Policy URL (validated to http/https only). */
  privacyPolicyUrl?: string | null;
}

/**
 * LoginFormRouter acts as the switchboard component for the sign-in form engine.
 * Maps the current active authentication step state to its corresponding sub-form component:
 * - Credentials: Standard identifier/password form with single-sign-on (SSO) button aggregates.
 * - Workspace Selection: Workspace selection grid for multi-tenant accounts.
 * - Multi-Factor/2FA: Safe verification input for app authenticator tokens or fallback backup keys.
 * - Passwordless: Phone OTP code entry, FIDO2/Passkey prompts, QR code scanner sessions, and Magic Link requests/confirmation screens.
 *
 * Supports accessibility configurations, double-submit CSRF, and safe-mode warnings.
 *
 * @param props Configuration properties containing view models, active tenant identifiers, layout slot arrays, and accessibility options.
 */
export function LoginFormRouter({
  vm,
  sso,
  tenantId,
  slotConfig,
  a11y,
  isRTL,
  safeModeActive,
  isPlatformMode = false,
  authenticationMode = "Hybrid",
  allowOwnerBreakGlassLocalLogin = true,
  termsOfServiceUrl = null,
  privacyPolicyUrl = null,
}: LoginFormRouterProps) {
  const { t } = useI18n();
  const { completeTokenLogin } = useTokenLogin({
    onTwoFactorRequired: (pendingToken, staySignedIn) =>
      vm.enterTwoFactor(pendingToken, staySignedIn),
  });

  return (
    <div
      id="login-main-content"
      className="mx-auto w-full"
      style={{ maxWidth: "var(--login-form-width, 380px)" }}
      {...(a11y.ariaLandmarks
        ? { role: "region", "aria-label": t("auth.loginFormAriaLabel") }
        : {})}
    >
      {/* Safe-mode notice */}
      {safeModeActive && (
        <div
          className="mb-6 flex items-center gap-2 rounded-xl border border-warning/30 bg-warning/10 px-4 py-3 text-[13px] text-warning"
          role="alert"
        >
          <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
          {t("auth.branding.safeModeActive")}
        </div>
      )}

      <SlotRenderer slotId="login.form.above" slotConfig={slotConfig} className="mb-6" />

      {/* ── Step router ─────────────────────────────────── */}
      {vm.loginStep === "workspace-selection" ? (
        <PostCredentialWorkspaceSelector
          email={vm.formData.identifier}
          workspaces={vm.availableWorkspaces}
          onSelect={vm.selectWorkspace}
          onUnlock={vm.unlockWorkspace}
          onBack={vm.goBackToCredentials}
          isLoading={vm.isLoading}
          error={vm.error}
        />
      ) : vm.loginStep === "magic-link-request" ? (
        <MagicLinkRequestForm
          isLoading={vm.isMagicLinkSending}
          error={vm.error}
          onBack={vm.goBackToCredentials}
          onSubmit={(email) => vm.requestMagicLink(email, tenantId ?? undefined)}
          isRTL={isRTL}
        />
      ) : vm.loginStep === "magic-link-sent" ? (
        <MagicLinkSentScreen
          email={vm.magicLinkEmail}
          onBack={vm.resetMagicLink}
          onResend={vm.resendMagicLink}
          isRTL={isRTL}
        />
      ) : vm.loginStep === "credentials" && authenticationMode === "SsoOnly" && !isPlatformMode ? (
        <>
          <SsoOnlyCredentialsPanel
            formData={vm.formData}
            showPassword={vm.showPassword}
            isLoading={vm.isLoading}
            isFormValid={vm.isFormValid}
            error={vm.error}
            shakeKey={vm.shakeKey}
            isRTL={isRTL}
            errorAnnounce={a11y.errorAnnounce}
            allowOwnerBreakGlassLocalLogin={allowOwnerBreakGlassLocalLogin}
            isBreakGlassExpanded={vm.isBreakGlassExpanded}
            onToggleBreakGlass={vm.toggleBreakGlass}
            updateField={vm.updateField}
            togglePasswordVisibility={vm.togglePasswordVisibility}
            handleBreakGlassLogin={() =>
              vm.handleLogin(tenantId ?? undefined, { breakGlass: true })
            }
            providers={sso.providers}
            isProvidersLoading={sso.isLoading}
            ssoError={sso.error}
            discoveryError={sso.discoveryError}
            onRetryProviders={sso.retryProviders}
            onProviderClick={sso.initiateSsoLogin}
          />
          <CredentialsFormFooter
            isPlatformMode={isPlatformMode}
            arrow={isRTL ? "←" : "→"}
            t={t}
            termsOfServiceUrl={termsOfServiceUrl}
            privacyPolicyUrl={privacyPolicyUrl}
          />
        </>
      ) : vm.loginStep === "credentials" ? (
        <>
          <CredentialsForm
            formData={vm.formData}
            showPassword={vm.showPassword}
            isLoading={vm.isLoading}
            isFormValid={vm.isFormValid}
            error={vm.error}
            shakeKey={vm.shakeKey}
            isRTL={isRTL}
            isPlatformMode={isPlatformMode}
            updateField={vm.updateField}
            togglePasswordVisibility={vm.togglePasswordVisibility}
            handleLogin={() => vm.handleLogin(tenantId ?? undefined)}
            errorAnnounce={a11y.errorAnnounce}
            onMagicLinkRequest={() => vm.setLoginStep("magic-link-request")}
            onSwitchToPasskey={() => vm.setLoginStep("passkey")}
            onSwitchToPhoneOtp={() => vm.setLoginStep("phone-otp")}
            onSwitchToQrLogin={() => vm.setLoginStep("qr-login")}
            isAccountNotActivated={vm.isAccountNotActivated}
            accountNotActivatedMessage={vm.accountNotActivatedMessage}
            cooldownSeconds={vm.cooldownSeconds}
            onResendSetupEmail={vm.resendSetupEmail}
            isPasswordResetSuccess={vm.isPasswordResetSuccess}
            forgotPasswordHref={vm.forgotPasswordHref}
          />
          <SsoProviderButtons
            providers={sso.providers}
            isLoading={sso.isLoading}
            error={sso.error}
            discoveryError={sso.discoveryError}
            onRetryProviders={sso.retryProviders}
            onProviderClick={sso.initiateSsoLogin}
          />
          <CredentialsFormFooter
            isPlatformMode={isPlatformMode}
            arrow={isRTL ? "←" : "→"}
            t={t}
            termsOfServiceUrl={termsOfServiceUrl}
            privacyPolicyUrl={privacyPolicyUrl}
          />
        </>
      ) : vm.loginStep === "phone-otp" ? (
        <Suspense fallback={null}>
          <PhoneOtpForm
            onSuccess={(result) => void completeTokenLogin(result)}
            onBack={vm.goBackToCredentials}
            isRTL={isRTL}
            tenantId={tenantId}
            onTwoFactorRequired={(pendingToken, staySignedIn) =>
              vm.enterTwoFactor(pendingToken, staySignedIn)
            }
          />
        </Suspense>
      ) : vm.loginStep === "passkey" ? (
        <PasskeyPrompt
          onSuccess={(result) => void completeTokenLogin(result)}
          onTwoFactorRequired={(pendingToken, staySignedIn) =>
            vm.enterTwoFactor(pendingToken, staySignedIn)
          }
          onBack={vm.goBackToCredentials}
          isRTL={isRTL}
          tenantId={tenantId}
          identifier={vm.formData.identifier}
        />
      ) : vm.loginStep === "qr-login" ? (
        <QrSignInView
          onSuccess={(result) => void completeTokenLogin(result)}
          onBack={vm.goBackToCredentials}
          isRTL={isRTL}
          tenantId={tenantId}
        />
      ) : (
        <TwoFactorForm
          twoFactorCode={vm.twoFactorCode}
          setTwoFactorCode={vm.setTwoFactorCode}
          useBackupCode={vm.useBackupCode}
          isVerifying2FA={vm.isVerifying2FA}
          error={vm.error}
          isRTL={isRTL}
          handleVerify2FA={vm.handleVerify2FA}
          toggleBackupCode={vm.toggleBackupCode}
          goBackToCredentials={vm.goBackToCredentials}
        />
      )}

      <SlotRenderer slotId="login.form.below" slotConfig={slotConfig} className="mt-6" />
    </div>
  );
}
