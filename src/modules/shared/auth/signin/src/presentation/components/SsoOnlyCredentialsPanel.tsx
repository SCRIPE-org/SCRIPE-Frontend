/**
 * SsoOnlyCredentialsPanel — Auth Campus SSO-First Sign-In Surface with Optional
 * Audited Break-Glass Fallback.
 *
 * Rendered on the workspace login page when `PublicTenantBrandingDto.authenticationMode`
 * is `"SsoOnly"`.
 */
"use client";

import { ChevronDown, ChevronRight, ChevronUp, RefreshCw, ShieldAlert, ShieldCheck } from "lucide-react";
import { useI18n } from "@core/providers/i18n-provider";
import { Alert, AlertDescription, AlertTitle } from "@core/ui/alert";
import { Button } from "@core/ui/button";
import { Checkbox } from "@core/ui/checkbox";
import { Label } from "@core/ui/label";
import { LoadingSpinner } from "@core/ui/loading-spinner";
import { BrandIcon } from "@core/ui/brand-icons";
import { useResolvedFileUrl } from "@core/hooks/use-resolved-file-url";
import { AuthSecurityNote } from "@modules/auth/core";
import type { SsoProvider } from "@modules/auth/core/domain/entities/SsoProvider";
import type { LoginFormData } from "../types/loginTypes";
import { CredentialsFormHeader } from "./CredentialsFormHeader";
import { CredentialsErrorAlert } from "./CredentialsErrorAlert";
import { IdentifierInput } from "./IdentifierInput";
import { CredentialsPasswordInput } from "./CredentialsPasswordInput";

interface SsoOnlyCredentialsPanelProps {
  formData: LoginFormData;
  showPassword: boolean;
  isLoading: boolean;
  isFormValid: boolean;
  error: string;
  shakeKey: number;
  isRTL: boolean;
  errorAnnounce?: boolean;
  allowOwnerBreakGlassLocalLogin: boolean;
  isBreakGlassExpanded: boolean;
  onToggleBreakGlass: () => void;
  updateField: (field: keyof LoginFormData, value: string | boolean) => void;
  togglePasswordVisibility: () => void;
  handleBreakGlassLogin: () => void;
  providers: SsoProvider[];
  isProvidersLoading: boolean;
  ssoError: string | null;
  discoveryError?: string | null;
  onRetryProviders?: () => void;
  onProviderClick: (providerId: string, protocol?: string) => void;
}

function SsoOnlyProviderRow({
  provider,
  onClick,
}: {
  provider: SsoProvider;
  onClick: () => void;
}) {
  const { t } = useI18n();
  const resolvedIconUrl = useResolvedFileUrl(provider.iconUrl);
  const label = provider.buttonLabel || t("auth.sso.signInWithProvider", { provider: provider.name });

  return (
    <button
      type="button"
      className="idp-row"
      onClick={onClick}
    >
      <span className="idp-mark">
        {provider.iconUrl && resolvedIconUrl ? (
          <img
            src={resolvedIconUrl}
            alt=""
            className="h-5 w-5 object-contain"
            onError={(e) => {
              e.currentTarget.style.display = "none";
            }}
          />
        ) : (
          <BrandIcon slug={provider.slug} name={provider.name} protocol={provider.protocol} />
        )}
      </span>
      <span className="idp-meta">
        <span className="idp-name">{label}</span>
      </span>
      <span className="idp-tags">
        <span className="idp-proto">{provider.protocol.toLowerCase().includes("saml") ? "SAML" : "OIDC"}</span>
      </span>
      <ChevronRight className="ic sso-chev flip" aria-hidden="true" />
    </button>
  );
}

/**
 * Renders the SSO-enforced sign-in screen with an optional collapsible Break-Glass local login.
 */
export function SsoOnlyCredentialsPanel({
  formData,
  showPassword,
  isLoading,
  isFormValid,
  error,
  shakeKey,
  errorAnnounce = true,
  allowOwnerBreakGlassLocalLogin,
  isBreakGlassExpanded,
  onToggleBreakGlass,
  updateField,
  togglePasswordVisibility,
  handleBreakGlassLogin,
  providers,
  isProvidersLoading,
  ssoError,
  discoveryError = null,
  onRetryProviders,
  onProviderClick,
}: SsoOnlyCredentialsPanelProps) {
  const { t } = useI18n();

  return (
    <div className="login-state on" data-state="sso-only" data-testid="sso-only-login-panel">
      <CredentialsFormHeader t={t} />

      <div className="sso-detect mb-4 mt-0" role="status">
        <ShieldCheck className="fic-inline" aria-hidden="true" />
        <p>
          <strong>{t("auth.ssoOnly.title")}</strong> — {t("auth.ssoOnly.subtitle")}
        </p>
      </div>

      {ssoError && (
        <p className="msg err mb-3 mt-0" role="alert">
          {ssoError.startsWith("auth.") ? t(ssoError) : ssoError}
        </p>
      )}

      {isProvidersLoading ? (
        <div className="idp-list">
          {[1, 2].map((i) => (
            <div
              key={i}
              className="h-[54px] w-full animate-pulse rounded-[14px]"
              style={{ background: "rgba(255,255,255,0.05)" }}
            />
          ))}
        </div>
      ) : providers.length > 0 ? (
        <div className="idp-list">
          {providers.map((provider) => (
            <SsoOnlyProviderRow
              key={provider.id}
              provider={provider}
              onClick={() => onProviderClick(provider.id, provider.protocol)}
            />
          ))}
        </div>
      ) : discoveryError ? (
        <div className="sso-detect mt-0" role="alert">
          <p>{discoveryError.startsWith("auth.") ? t(discoveryError) : discoveryError}</p>
          {onRetryProviders && (
            <button type="button" onClick={onRetryProviders}>
              <RefreshCw className="inline h-3.5 w-3.5 me-1" aria-hidden="true" />
              {t("auth.sso.retryProviders")}
            </button>
          )}
        </div>
      ) : (
        <Alert variant="warning" className="rounded-xl">
          <ShieldAlert aria-hidden="true" />
          <AlertDescription>{t("auth.ssoOnly.noProvidersWarning")}</AlertDescription>
        </Alert>
      )}

      {allowOwnerBreakGlassLocalLogin ? (
        <div className="mt-4 border-t pt-3" style={{ borderColor: "var(--line)" }}>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            data-testid="break-glass-toggle"
            aria-expanded={isBreakGlassExpanded}
            onClick={onToggleBreakGlass}
            className="h-auto w-full justify-between px-2 py-2 text-xs font-medium"
            style={{ color: "var(--ink2)" }}
          >
            <span>{t("auth.ssoOnly.breakGlassToggle")}</span>
            {isBreakGlassExpanded ? (
              <ChevronUp className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            ) : (
              <ChevronDown className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            )}
          </Button>

          {isBreakGlassExpanded && (
            <form
              data-testid="break-glass-login-form"
              onSubmit={(e) => {
                e.preventDefault();
                if (!isLoading && isFormValid) handleBreakGlassLogin();
              }}
              className="mt-3 flex flex-col gap-3 rounded-xl border border-warning-strong/30 bg-warning/10 p-4"
              aria-label={t("auth.ssoOnly.breakGlassToggle")}
              noValidate
            >
              <Alert variant="warning">
                <ShieldAlert aria-hidden="true" />
                <AlertTitle>{t("auth.ssoOnly.breakGlassWarningTitle")}</AlertTitle>
                <AlertDescription>{t("auth.ssoOnly.breakGlassWarningDesc")}</AlertDescription>
              </Alert>

              {error && (
                <CredentialsErrorAlert
                  error={error}
                  shakeKey={shakeKey}
                  errorAnnounce={errorAnnounce}
                  t={t}
                />
              )}

              <IdentifierInput
                value={formData.identifier}
                onChange={(val) => updateField("identifier", val)}
                disabled={isLoading}
                hasError={!!error}
                t={t}
              />

              <CredentialsPasswordInput
                value={formData.password}
                onChange={(val) => updateField("password", val)}
                showPassword={showPassword}
                onToggleShowPassword={togglePasswordVisibility}
                disabled={isLoading}
                hasError={!!error}
                t={t}
              />

              <div className="remember">
                <Checkbox
                  id="break-glass-stay-signed-in"
                  checked={formData.staySignedIn}
                  onCheckedChange={(checked) => updateField("staySignedIn", checked === true)}
                  disabled={isLoading}
                />
                <Label htmlFor="break-glass-stay-signed-in" className="cursor-pointer text-xs">
                  {t("auth.staySignedIn")}
                </Label>
              </div>

              <Button
                type="submit"
                disabled={!isFormValid || isLoading}
                variant="destructive"
                className="h-11 w-full rounded-xl text-sm font-semibold"
              >
                {isLoading ? (
                  <>
                    <LoadingSpinner size="inline" showText={false} />
                    {t("auth.signingIn")}
                  </>
                ) : (
                  t("auth.ssoOnly.breakGlassSubmit")
                )}
              </Button>
            </form>
          )}
        </div>
      ) : (
        <AuthSecurityNote>{t("auth.ssoOnly.localDisabledNotice")}</AuthSecurityNote>
      )}
    </div>
  );
}
