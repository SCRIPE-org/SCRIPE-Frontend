"use client";

import { lazy, Suspense } from "react";
import { AlertTriangle } from "lucide-react";
import { useI18n } from "@core/providers/i18n-provider";
import type { SlotConfig } from "@modules/auth/core/domain/entities/LoginBrandingTypes";
import type { SsoDiscoveryResult } from "@modules/auth/core/domain/entities/SsoProvider";
import type { AccessibilityConfig } from "@modules/auth/core/src/presentation/viewmodels/useLoginBrandingTokens";
import type { useLoginViewModel } from "../viewmodels/use-login-viewmodel";
import type { useSsoProviders } from "../viewmodels/useSsoProviders";
import { useTokenLogin } from "../viewmodels/useTokenLogin";
import { CredentialsForm } from "./CredentialsForm";
import { CredentialsFormFooter } from "./CredentialsFormFooter";
import { SsoOnlyCredentialsPanel } from "./SsoOnlyCredentialsPanel";
import { EnterpriseSsoPanel } from "./EnterpriseSsoPanel";
import { MagicLinkRequestForm } from "./MagicLinkRequestForm";
import { MagicLinkSentScreen } from "./MagicLinkSentScreen";
import { PostCredentialWorkspaceSelector } from "./PostCredentialWorkspaceSelector";
import { PasskeyPrompt } from "./PasskeyPrompt";
import { QrSignInView } from "./QrSignInView";
import { TwoFactorForm } from "./TwoFactorForm";

const PhoneOtpForm = lazy(() =>
  import("./PhoneOtpForm").then(({ PhoneOtpForm }) => ({ default: PhoneOtpForm })),
);

type LoginViewModel = ReturnType<typeof useLoginViewModel>;
type SsoProvidersViewModel = ReturnType<typeof useSsoProviders>;

interface LoginFormRouterProps {
  vm: LoginViewModel;
  sso: SsoProvidersViewModel;
  tenantId: string | null;
  companyName?: string;
  logoSrc?: string;
  verifiedDomain?: string | null;
  slotConfig: SlotConfig;
  a11y: AccessibilityConfig;
  isRTL: boolean;
  safeModeActive: boolean;
  isPlatformMode?: boolean;
  authenticationMode?: "Hybrid" | "SsoOnly";
  allowOwnerBreakGlassLocalLogin?: boolean;
  termsOfServiceUrl?: string | null;
  privacyPolicyUrl?: string | null;
  moreWaysOpen?: boolean;
  onOpenMoreWays?: () => void;
  moreWaysTriggerRef?: React.RefObject<HTMLButtonElement | null>;
  initialSsoDiscovery?: SsoDiscoveryResult | null;
  initialSsoLoginHint?: string;
  onEnterDetectedSso?: (discovery: SsoDiscoveryResult, email: string) => void;
  onClearDetectedSso?: () => void;
}

/**
 * Auth Campus step switchboard uniting Credentials, More Ways methods,
 * Enterprise SSO discovery/chooser, 2FA, and workspace selection.
 */
export function LoginFormRouter({
  vm,
  sso,
  tenantId,
  companyName,
  logoSrc,
  verifiedDomain = null,
  a11y,
  isRTL,
  safeModeActive,
  isPlatformMode = false,
  authenticationMode = "Hybrid",
  allowOwnerBreakGlassLocalLogin = true,
  termsOfServiceUrl = null,
  privacyPolicyUrl = null,
  moreWaysOpen = false,
  onOpenMoreWays,
  moreWaysTriggerRef,
  initialSsoDiscovery = null,
  initialSsoLoginHint = "",
  onEnterDetectedSso,
  onClearDetectedSso,
}: LoginFormRouterProps) {
  const { t } = useI18n();
  const { completeTokenLogin } = useTokenLogin({
    onTwoFactorRequired: (pendingToken, staySignedIn) =>
      vm.enterTwoFactor(pendingToken, staySignedIn),
  });

  const handleBackToCredentials = () => {
    onClearDetectedSso?.();
    vm.goBackToCredentials();
  };

  return (
    <div
      id="login-main-content"
      className="flex min-h-0 w-full flex-1 flex-col"
      {...(a11y.ariaLandmarks
        ? { role: "region", "aria-label": t("auth.loginFormAriaLabel") }
        : {})}
    >
      {safeModeActive && (
        <div
          className="mb-3 flex items-center gap-2 rounded-xl border border-warning/30 bg-warning/10 px-4 py-2.5 text-[12.5px] text-warning"
          role="alert"
        >
          <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
          {t("auth.branding.safeModeActive")}
        </div>
      )}

      {vm.loginStep === "workspace-selection" ? (
        <PostCredentialWorkspaceSelector
          email={vm.formData.identifier}
          workspaces={vm.availableWorkspaces}
          onSelect={vm.selectWorkspace}
          onUnlock={vm.unlockWorkspace}
          onBack={handleBackToCredentials}
          isLoading={vm.isLoading}
          error={vm.error}
        />
      ) : vm.loginStep === "magic-link-request" ? (
        <MagicLinkRequestForm
          isLoading={vm.isMagicLinkSending}
          error={vm.error}
          onBack={handleBackToCredentials}
          onSubmit={(email) => vm.requestMagicLink(email, tenantId ?? undefined)}
          isRTL={isRTL}
          initialEmail={vm.formData.identifier}
          placeholder={
            !isPlatformMode && verifiedDomain
              ? t("signinCampus.emailPlaceholderTenant", { domain: verifiedDomain })
              : t("signinCampus.emailPlaceholderPlatform")
          }
        />
      ) : vm.loginStep === "magic-link-sent" ? (
        <MagicLinkSentScreen
          email={vm.magicLinkEmail}
          onBack={vm.resetMagicLink}
          onResend={vm.resendMagicLink}
          isRTL={isRTL}
        />
      ) : vm.loginStep === "enterprise-sso" ? (
        <EnterpriseSsoPanel
          isPlatformMode={isPlatformMode}
          tenantId={tenantId}
          companyName={companyName}
          logoSrc={logoSrc}
          providers={sso.providers}
          isLoadingProviders={sso.isLoading}
          initialDiscovery={initialSsoDiscovery}
          initialLoginHint={initialSsoLoginHint}
          onInitiateProvider={sso.initiateSsoLogin}
          onBack={handleBackToCredentials}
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
            hideLegalLinks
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
            verifiedDomain={verifiedDomain}
            allowOwnerBreakGlassLocalLogin={allowOwnerBreakGlassLocalLogin}
            primaryProviders={sso.providers}
            ssoLoading={sso.isLoading}
            ssoError={sso.error}
            onProviderClick={sso.initiateSsoLogin}
            onOpenMoreWays={onOpenMoreWays}
            moreWaysOpen={moreWaysOpen}
            moreWaysTriggerRef={moreWaysTriggerRef}
            onEnterDetectedSso={onEnterDetectedSso}
            updateField={vm.updateField}
            togglePasswordVisibility={vm.togglePasswordVisibility}
            handleLogin={() => vm.handleLogin(tenantId ?? undefined)}
            errorAnnounce={a11y.errorAnnounce}
            isAccountNotActivated={vm.isAccountNotActivated}
            accountNotActivatedMessage={vm.accountNotActivatedMessage}
            cooldownSeconds={vm.cooldownSeconds}
            onResendSetupEmail={vm.resendSetupEmail}
            isPasswordResetSuccess={vm.isPasswordResetSuccess}
            forgotPasswordHref={vm.forgotPasswordHref}
          />
          <CredentialsFormFooter
            isPlatformMode={isPlatformMode}
            arrow={isRTL ? "←" : "→"}
            t={t}
            termsOfServiceUrl={termsOfServiceUrl}
            privacyPolicyUrl={privacyPolicyUrl}
            hideLegalLinks
          />
        </>
      ) : vm.loginStep === "phone-otp" ? (
        <Suspense fallback={null}>
          <PhoneOtpForm
            onSuccess={(result) => void completeTokenLogin(result)}
            onBack={handleBackToCredentials}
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
          onBack={handleBackToCredentials}
          isRTL={isRTL}
          tenantId={tenantId}
          identifier={vm.formData.identifier}
        />
      ) : vm.loginStep === "qr-login" ? (
        <QrSignInView
          onSuccess={(result) => void completeTokenLogin(result)}
          onBack={handleBackToCredentials}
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
          goBackToCredentials={handleBackToCredentials}
        />
      )}
    </div>
  );
}
