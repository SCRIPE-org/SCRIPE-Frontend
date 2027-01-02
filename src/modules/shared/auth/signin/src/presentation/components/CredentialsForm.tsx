/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import { useEffect, useRef, useState } from "react";
import { CheckCircle2, ChevronRight, ShieldCheck } from "lucide-react";
import { useI18n } from "@core/providers/i18n-provider";
import { Button } from "@core/ui/button";
import { LoadingSpinner } from "@core/ui/loading-spinner";
import { BrandIcon } from "@core/ui/brand-icons";
import { useResolvedFileUrl } from "@core/hooks/use-resolved-file-url";
import { getAuthContainer } from "@modules/auth/di";
import type {
  SsoDiscoveryResult,
  SsoProvider,
} from "@modules/auth/core/domain/entities/SsoProvider";
import type { LoginFormData } from "../viewmodels/use-login-viewmodel";
import { CredentialsFormHeader } from "./CredentialsFormHeader";
import { IdentifierInput } from "./IdentifierInput";
import { CredentialsPasswordInput } from "./CredentialsPasswordInput";
import { FormOptions } from "./FormOptions";
import { UnactivatedAccountAlert } from "./UnactivatedAccountAlert";
import { CredentialsErrorAlert } from "./CredentialsErrorAlert";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const HRD_DEBOUNCE_MS = 400;

interface CredentialsFormProps {
  formData: LoginFormData;
  showPassword: boolean;
  isLoading: boolean;
  isFormValid: boolean;
  error: string;
  shakeKey: number;
  isRTL: boolean;
  isPlatformMode?: boolean;
  verifiedDomain?: string | null;
  allowOwnerBreakGlassLocalLogin?: boolean;
  primaryProviders?: SsoProvider[];
  ssoLoading?: boolean;
  ssoError?: string | null;
  onProviderClick?: (providerId: string, protocol?: string) => void;
  onOpenMoreWays?: () => void;
  moreWaysOpen?: boolean;
  moreWaysTriggerRef?: React.RefObject<HTMLButtonElement | null>;
  onEnterDetectedSso?: (discovery: SsoDiscoveryResult, email: string) => void;
  updateField: (field: keyof LoginFormData, value: any) => void;
  togglePasswordVisibility: () => void;
  handleLogin: () => void;
  errorAnnounce?: boolean;
  isAccountNotActivated?: boolean;
  accountNotActivatedMessage?: string;
  cooldownSeconds?: number;
  onResendSetupEmail?: () => void;
  isPasswordResetSuccess?: boolean;
  forgotPasswordHref?: string;
}

function PrimarySocialButton({
  provider,
  disabled,
  onClick,
}: {
  provider: SsoProvider;
  disabled: boolean;
  onClick: () => void;
}) {
  const resolvedIconUrl = useResolvedFileUrl(provider.iconUrl);
  const label = resolveShortProviderName(provider);
  return (
    <button
      type="button"
      className="social-btn"
      disabled={disabled}
      onClick={onClick}
      aria-label={provider.buttonLabel || provider.name}
    >
      {provider.iconUrl && resolvedIconUrl ? (
        <img
          src={resolvedIconUrl}
          alt=""
          className="h-[18px] w-[18px] object-contain"
          onError={(e) => {
            e.currentTarget.style.display = "none";
          }}
        />
      ) : (
        <BrandIcon slug={provider.slug} name={provider.name} protocol={provider.protocol} />
      )}
      <span className="truncate">{label}</span>
    </button>
  );
}

function resolveShortProviderName(provider: SsoProvider): string {
  const lower = `${provider.name} ${provider.slug}`.toLowerCase();
  if (lower.includes("google")) return "Google";
  if (lower.includes("microsoft") || lower.includes("entra") || lower.includes("azure")) {
    return "Microsoft";
  }
  if (lower.includes("apple")) return "Apple";
  if (lower.includes("github")) return "GitHub";
  return provider.name;
}

function extractEmailDomain(value: string): string | null {
  const trimmed = value.trim().toLowerCase();
  if (!EMAIL_PATTERN.test(trimmed)) return null;
  const parts = trimmed.split("@");
  return parts[1] || null;
}

/**
 * Auth Campus credentials form with debounced identifier-first SSO detection
 * (Entra HRD pattern), Signal Lime CTA, up to 2 configured primary OIDC buttons,
 * and the `More ways to sign in` trigger.
 */
export function CredentialsForm({
  formData,
  showPassword,
  isLoading,
  isFormValid,
  error,
  shakeKey,
  isPlatformMode = false,
  verifiedDomain = null,
  allowOwnerBreakGlassLocalLogin = true,
  primaryProviders = [],
  ssoError = null,
  onProviderClick,
  onOpenMoreWays,
  moreWaysOpen = false,
  moreWaysTriggerRef,
  onEnterDetectedSso,
  updateField,
  togglePasswordVisibility,
  handleLogin,
  errorAnnounce = true,
  isAccountNotActivated = false,
  accountNotActivatedMessage = "",
  cooldownSeconds = 0,
  onResendSetupEmail,
  isPasswordResetSuccess = false,
  forgotPasswordHref,
}: CredentialsFormProps) {
  const { t } = useI18n();
  const [detectedSso, setDetectedSso] = useState<SsoDiscoveryResult | null>(null);
  const [overrideDomain, setOverrideDomain] = useState<string | null>(null);
  const lastQueriedDomainRef = useRef<string | null>(null);

  const emailDomain = extractEmailDomain(formData.identifier);
  const canOverrideSso = isPlatformMode || allowOwnerBreakGlassLocalLogin;

  // Debounced identifier-first HRD check
  useEffect(() => {
    if (!emailDomain) {
      setDetectedSso(null);
      setOverrideDomain(null);
      lastQueriedDomainRef.current = null;
      return;
    }

    if (overrideDomain === emailDomain) {
      setDetectedSso(null);
      return;
    }

    if (lastQueriedDomainRef.current === emailDomain) {
      return;
    }

    let cancelled = false;
    const timer = window.setTimeout(() => {
      lastQueriedDomainRef.current = emailDomain;
      const repo = getAuthContainer()?.ssoRepository;
      if (!repo?.discoverByDomain) return;

      void repo
        .discoverByDomain(formData.identifier.trim())
        .then((result) => {
          if (cancelled) return;
          if (result?.found && result.enforced && result.providers.length > 0) {
            setDetectedSso(result);
          } else {
            setDetectedSso(null);
          }
        })
        .catch(() => {
          if (!cancelled) setDetectedSso(null);
        });
    }, HRD_DEBOUNCE_MS);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [emailDomain, formData.identifier, overrideDomain]);

  const activeSsoDetection =
    detectedSso && emailDomain && overrideDomain !== emailDomain && detectedSso.domain.toLowerCase() === emailDomain
      ? detectedSso
      : null;

  const placeholder =
    !isPlatformMode && verifiedDomain
      ? t("signinCampus.emailPlaceholderTenant", { domain: verifiedDomain })
      : t("signinCampus.emailPlaceholderPlatform");

  const visibleProviders = primaryProviders.slice(0, 2);

  const detectedCtaLabel = activeSsoDetection
    ? activeSsoDetection.providers.length === 1
      ? t("signinCampus.ssoDetect.continueWith", {
          provider: resolveShortProviderName(activeSsoDetection.providers[0]),
        })
      : t("signinCampus.ssoDetect.continueSso")
    : t("signinCampus.signIn");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isLoading) return;
    if (activeSsoDetection) {
      onEnterDetectedSso?.(activeSsoDetection, formData.identifier.trim());
      return;
    }
    if (isFormValid) handleLogin();
  };

  return (
    <div className="login-state on" data-state="password">
      <CredentialsFormHeader t={t} />

      <form
        onSubmit={handleSubmit}
        className="flex flex-col"
        aria-label={t("auth.loginFormAriaLabel")}
        noValidate
      >
        {isPasswordResetSuccess && !error && !isAccountNotActivated && (
          <div
            data-testid="login-reset-success-banner"
            role="status"
            aria-live="polite"
            className="msg good mb-3 mt-0 flex items-start gap-2.5"
          >
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <div className="space-y-0.5">
              <p className="text-[13px] font-semibold">{t("auth.resetPasswordBannerTitle")}</p>
              <p className="text-[12px] opacity-90">{t("auth.resetPasswordBannerDesc")}</p>
            </div>
          </div>
        )}

        {isAccountNotActivated ? (
          <div className="mb-3">
            <UnactivatedAccountAlert
              t={t}
              accountNotActivatedMessage={accountNotActivatedMessage}
              cooldownSeconds={cooldownSeconds}
              isLoading={isLoading}
              onResendSetupEmail={onResendSetupEmail}
            />
          </div>
        ) : error ? (
          <div className="mb-3">
            <CredentialsErrorAlert
              error={error}
              shakeKey={shakeKey}
              errorAnnounce={errorAnnounce}
              t={t}
            />
          </div>
        ) : null}

        <IdentifierInput
          value={formData.identifier}
          onChange={(val) => updateField("identifier", val)}
          disabled={isLoading}
          hasError={!!error}
          placeholder={placeholder}
          t={t}
        />

        {!activeSsoDetection ? (
          <div id="pw-block">
            <CredentialsPasswordInput
              value={formData.password}
              onChange={(val) => updateField("password", val)}
              showPassword={showPassword}
              onToggleShowPassword={togglePasswordVisibility}
              disabled={isLoading}
              hasError={!!error}
              t={t}
            />
            <FormOptions
              staySignedIn={formData.staySignedIn}
              onStaySignedInChange={(val) => updateField("staySignedIn", val)}
              disabled={isLoading}
              forgotPasswordHref={forgotPasswordHref}
              t={t}
            />
          </div>
        ) : (
          <div className="sso-detect" data-testid="sso-detect-banner" role="status">
            <ShieldCheck className="fic-inline" aria-hidden="true" />
            <p>
              {t("signinCampus.ssoDetect.enforced", { domain: activeSsoDetection.domain })}
            </p>
            {canOverrideSso && (
              <button
                type="button"
                data-testid="sso-detect-use-password"
                onClick={() => {
                  setOverrideDomain(activeSsoDetection.domain.toLowerCase());
                  setDetectedSso(null);
                }}
              >
                {t("signinCampus.ssoDetect.usePasswordInstead")}
              </button>
            )}
          </div>
        )}

        <Button
          type="submit"
          disabled={isLoading || (!activeSsoDetection && !isFormValid)}
          className="auth-campus-btn-lime signin-btn"
          data-testid="login-submit-btn"
        >
          {isLoading ? (
            <>
              <LoadingSpinner size="inline" showText={false} />
              <span>{t("signinCampus.signingIn")}</span>
            </>
          ) : (
            <span>{detectedCtaLabel}</span>
          )}
        </Button>

        {ssoError && (
          <p className="msg err" role="alert">
            {ssoError.startsWith("auth.") ? t(ssoError) : ssoError}
          </p>
        )}
      </form>

      <div className="ls-spacer" />

      {visibleProviders.length > 0 && (
        <>
          <div className="divider">
            <span>{t("signinCampus.orContinueWith")}</span>
          </div>
          <div
            className="social-row"
            style={
              visibleProviders.length === 1
                ? { gridTemplateColumns: "minmax(0, 1fr)" }
                : undefined
            }
          >
            {visibleProviders.map((provider) => (
              <PrimarySocialButton
                key={provider.id}
                provider={provider}
                disabled={isLoading}
                onClick={() => onProviderClick?.(provider.id, provider.protocol)}
              />
            ))}
          </div>
        </>
      )}

      {onOpenMoreWays && (
        <button
          ref={moreWaysTriggerRef}
          type="button"
          className="more-ways"
          data-testid="more-ways-trigger"
          aria-expanded={moreWaysOpen}
          aria-haspopup="dialog"
          onClick={onOpenMoreWays}
        >
          <span>{t("signinCampus.moreWays.trigger")}</span>
          <ChevronRight className="ic more-chev" aria-hidden="true" />
        </button>
      )}

      <div className="ls-spacer ls-spacer-2" />
    </div>
  );
}
