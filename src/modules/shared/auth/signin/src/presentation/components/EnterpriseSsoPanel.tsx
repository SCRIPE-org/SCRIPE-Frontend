"use client";

import { useState } from "react";
import { ArrowLeft, Building2, ChevronRight, Globe, ShieldCheck } from "lucide-react";
import { useI18n } from "@core/providers/i18n-provider";
import { Button } from "@core/ui/button";
import { Input } from "@core/ui/input";
import { Label } from "@core/ui/label";
import { BrandIcon } from "@core/ui/brand-icons";
import { useResolvedFileUrl } from "@core/hooks/use-resolved-file-url";
import { AuthSecurityNote, isDefaultPlatformLogo } from "@modules/auth/core";
import type {
  SsoDiscoveryResult,
  SsoProvider,
} from "@modules/auth/core/domain/entities/SsoProvider";
import { useSsoDiscovery } from "../viewmodels/useSsoDiscovery";
import {
  readLastSsoProviderId,
  saveLastAuthMethod,
  saveLastSsoProviderId,
} from "../utils/authMethodStorage";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const DOMAIN_PATTERN = /^[a-z0-9][a-z0-9-]*(\.[a-z0-9][a-z0-9-]*)+$/;

type SsoSubView = "choose" | "discover" | "resolving" | "redirecting";

export interface EnterpriseSsoPanelProps {
  isPlatformMode: boolean;
  tenantId: string | null;
  companyName?: string;
  logoSrc?: string;
  providers: SsoProvider[];
  isLoadingProviders: boolean;
  initialDiscovery?: SsoDiscoveryResult | null;
  initialLoginHint?: string;
  onInitiateProvider: (providerId: string, protocol?: string) => Promise<void> | void;
  onBack: () => void;
  isRTL: boolean;
}

function IdpIcon({ provider }: { provider: SsoProvider }) {
  const resolvedIconUrl = useResolvedFileUrl(provider.iconUrl);
  if (provider.iconUrl && resolvedIconUrl) {
    return (
      <img
        src={resolvedIconUrl}
        alt=""
        className="h-5 w-5 object-contain"
        onError={(e) => {
          e.currentTarget.style.display = "none";
        }}
      />
    );
  }
  return <BrandIcon slug={provider.slug} name={provider.name} protocol={provider.protocol} />;
}

function normalizeDomain(raw: string): { domain: string; loginHint: string } | null {
  const trimmed = raw.trim().toLowerCase();
  if (EMAIL_PATTERN.test(trimmed)) {
    const [, domain] = trimmed.split("@");
    return domain ? { domain, loginHint: trimmed } : null;
  }
  if (DOMAIN_PATTERN.test(trimmed)) {
    return { domain: trimmed, loginHint: "" };
  }
  return null;
}

function formatProtocolBadge(protocol: string): string {
  return protocol.toLowerCase().includes("saml") ? "SAML" : "OIDC";
}

/**
 * Auth Campus Enterprise SSO panel.
 * - Tenant mode: lands on the resolved tenant's IdP chooser with `Last used` badge
 *   and an option to switch to discovery for a different organization.
 * - Platform mode: lands on work email / organization domain discovery wired to
 *   `ssoRepository.discoverByDomain(...)`.
 */
export function EnterpriseSsoPanel({
  isPlatformMode,
  tenantId,
  companyName,
  logoSrc,
  providers,
  isLoadingProviders,
  initialDiscovery = null,
  initialLoginHint = "",
  onInitiateProvider,
  onBack,
  isRTL,
}: EnterpriseSsoPanelProps) {
  const { t } = useI18n();
  const { discoverByDomain } = useSsoDiscovery();
  const initialView: SsoSubView = initialDiscovery
    ? initialDiscovery.providers.length === 1
      ? "redirecting"
      : "choose"
    : isPlatformMode
      ? "discover"
      : "choose";

  const [subView, setSubView] = useState<SsoSubView>(initialView);
  const [domainInput, setDomainInput] = useState(initialLoginHint);
  const [error, setError] = useState("");
  const [discovered, setDiscovered] = useState<SsoDiscoveryResult | null>(initialDiscovery);
  const [activeDomain, setActiveDomain] = useState(initialDiscovery?.domain ?? "");
  const [loginHint, setLoginHint] = useState(initialLoginHint);
  const [selectedProvider, setSelectedProvider] = useState<SsoProvider | null>(
    initialDiscovery?.providers.length === 1 ? initialDiscovery.providers[0] : null,
  );

  const scopeKey = discovered?.tenantId ?? tenantId ?? (isPlatformMode ? "platform" : companyName);
  const lastUsedId = readLastSsoProviderId(scopeKey);
  const activeProviders = discovered?.providers ?? providers;
  const orgDisplay = discovered?.tenantName || companyName || "";
  const useTenantCrest = !discovered && !isPlatformMode && !isDefaultPlatformLogo(logoSrc);

  const launchProvider = (
    provider: SsoProvider,
    domainForView: string,
    scopeOverride?: string | null,
  ) => {
    saveLastAuthMethod("sso");
    saveLastSsoProviderId(scopeOverride ?? scopeKey, provider.id);
    setSelectedProvider(provider);
    if (domainForView) setActiveDomain(domainForView);
    setSubView("redirecting");
    void onInitiateProvider(provider.id, provider.protocol);
  };

  const handleDiscoverSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    const parsed = normalizeDomain(domainInput);
    if (!parsed) {
      setError(t("signinCampus.enterpriseSso.invalidDomain"));
      return;
    }

    setActiveDomain(parsed.domain);
    setLoginHint(parsed.loginHint);
    setSubView("resolving");

    try {
      const result = await discoverByDomain(parsed.loginHint || parsed.domain);
      if (!result?.found || result.providers.length === 0) {
        setDiscovered(null);
        setSubView("discover");
        setError(t("signinCampus.enterpriseSso.noSsoConfigured", { domain: parsed.domain }));
        return;
      }

      setDiscovered(result);
      if (result.providers.length === 1) {
        launchProvider(
          result.providers[0],
          result.domain || parsed.domain,
          result.tenantId ?? scopeKey,
        );
      } else {
        setSubView("choose");
      }
    } catch {
      setDiscovered(null);
      setSubView("discover");
      setError(t("signinCampus.enterpriseSso.noSsoConfigured", { domain: parsed.domain }));
    }
  };

  const handleResetToTenant = () => {
    setError("");
    setDiscovered(null);
    setLoginHint("");
    setSubView("choose");
  };

  const handleCancelRedirect = () => {
    setSelectedProvider(null);
    setSubView(discovered?.providers.length === 1 || isPlatformMode ? "discover" : "choose");
  };

  return (
    <div className="login-state" data-state="sso" dir={isRTL ? "rtl" : "ltr"}>
      <button type="button" className="state-back" onClick={onBack}>
        <ArrowLeft className="ic flip" aria-hidden="true" />
        <span>{t("signinCampus.backToPassword")}</span>
      </button>

      {subView === "choose" && (
        <div className="state-view" data-testid="enterprise-sso-chooser">
          <h1>{t("signinCampus.enterpriseSso.chooseTitle")}</h1>
          <p className="state-sub">
            {t("signinCampus.enterpriseSso.chooseSubtitle", { org: orgDisplay || activeDomain })}
          </p>

          {loginHint && (
            <p className="sso-hint">
              {t("signinCampus.enterpriseSso.signingInAs", { email: loginHint })}
            </p>
          )}

          {isLoadingProviders && !discovered ? (
            <div className="idp-list">
              {[1, 2].map((i) => (
                <div
                  key={i}
                  className="h-[54px] w-full animate-pulse rounded-[14px]"
                  style={{ background: "rgba(255,255,255,0.05)" }}
                />
              ))}
            </div>
          ) : activeProviders.length === 0 ? (
            <output className="msg err mt-0">
              {t("signinCampus.enterpriseSso.noProvidersYet")}
            </output>
          ) : (
            <div className="idp-list">
              {activeProviders.map((provider) => {
                const isLast = lastUsedId === provider.id;
                return (
                  <button
                    key={provider.id}
                    type="button"
                    className={isLast ? "idp-row last" : "idp-row"}
                    data-testid={`sso-idp-row-${provider.slug}`}
                    onClick={() => launchProvider(provider, activeDomain)}
                  >
                    <span className="idp-mark">
                      <IdpIcon provider={provider} />
                    </span>
                    <span className="idp-meta">
                      <span className="idp-name">{provider.name}</span>
                      <span className="idp-sub">{provider.buttonLabel || provider.slug}</span>
                    </span>
                    <span className="idp-tags">
                      {isLast && (
                        <span className="idp-last">{t("signinCampus.enterpriseSso.lastUsed")}</span>
                      )}
                      <span className="idp-proto">{formatProtocolBadge(provider.protocol)}</span>
                    </span>
                    <ChevronRight className="ic sso-chev flip" aria-hidden="true" />
                  </button>
                );
              })}
            </div>
          )}

          <button
            type="button"
            className="sso-alt"
            data-testid="sso-different-org-btn"
            onClick={() => {
              setError("");
              setSubView("discover");
            }}
          >
            <Globe className="ic h-4 w-4" aria-hidden="true" />
            <span>{t("signinCampus.enterpriseSso.differentOrg")}</span>
          </button>

          <AuthSecurityNote>{t("signinCampus.enterpriseSso.note")}</AuthSecurityNote>
        </div>
      )}

      {subView === "discover" && (
        <div className="state-view" data-testid="enterprise-sso-discovery">
          <h1>{t("signinCampus.enterpriseSso.findTitle")}</h1>
          <p className="state-sub">{t("signinCampus.enterpriseSso.findSubtitle")}</p>

          <form onSubmit={(e) => void handleDiscoverSubmit(e)} noValidate>
            <Label htmlFor="sso-domain-input" className="fl">
              {t("signinCampus.enterpriseSso.workEmailLabel")}
            </Label>
            <div className={error ? "field field-error" : "field"}>
              <Input
                id="sso-domain-input"
                type="text"
                dir="ltr"
                value={domainInput}
                onChange={(e) => {
                  setDomainInput(e.target.value);
                  if (error) setError("");
                }}
                placeholder={t("signinCampus.enterpriseSso.workEmailPlaceholder")}
                autoComplete="email"
                spellCheck={false}
              />
              <Building2 className="ic fic" aria-hidden="true" />
            </div>

            <Button type="submit" className="auth-campus-btn-lime signin-btn">
              <ShieldCheck className="ic h-4 w-4" aria-hidden="true" />
              <span>{t("signinCampus.enterpriseSso.continueSso")}</span>
            </Button>

            {error && (
              <p className="msg err" role="alert" data-testid="sso-discovery-error-msg">
                {error}
              </p>
            )}
          </form>

          {!isPlatformMode && providers.length > 0 && (
            <button type="button" className="sso-alt" onClick={handleResetToTenant}>
              <ShieldCheck className="ic h-4 w-4" aria-hidden="true" />
              <span>
                {t("signinCampus.enterpriseSso.useTenantSso", {
                  org: companyName || "",
                })}
              </span>
            </button>
          )}

          <AuthSecurityNote>{t("signinCampus.enterpriseSso.note")}</AuthSecurityNote>
        </div>
      )}

      {subView === "resolving" && (
        <div className="state-view state-center" data-testid="enterprise-sso-resolving">
          <span className="ring-ic">
            <span className="spinner" aria-hidden="true" />
          </span>
          <h1>{t("signinCampus.enterpriseSso.resolvingTitle")}</h1>
          <p className="state-sub">
            {t("signinCampus.enterpriseSso.checking", { domain: activeDomain })}
          </p>
          <div className="sso-progress" aria-hidden="true">
            <i />
          </div>
          <Button
            type="button"
            variant="ghost"
            className="btn-ghost state-action"
            onClick={handleCancelRedirect}
          >
            {t("signinCampus.enterpriseSso.cancel")}
          </Button>
        </div>
      )}

      {subView === "redirecting" && selectedProvider && (
        <div className="state-view state-center" data-testid="enterprise-sso-redirecting">
          <span className="ring-ic sso-ring">
            <span className="idp-mark-lg">
              <IdpIcon provider={selectedProvider} />
            </span>
            {useTenantCrest && <img src={logoSrc} alt="" className="sso-ring-crest" />}
          </span>
          <h1>
            {t("signinCampus.enterpriseSso.redirectingTo", {
              provider: selectedProvider.name,
            })}
          </h1>
          <p className="state-sub">
            {t("signinCampus.enterpriseSso.redirectingDesc", {
              provider: selectedProvider.name,
              domain: activeDomain || orgDisplay,
            })}
          </p>
          <div className="sso-progress" aria-hidden="true">
            <i />
          </div>
          <Button
            type="button"
            variant="ghost"
            className="btn-ghost state-action"
            onClick={handleCancelRedirect}
          >
            {t("signinCampus.enterpriseSso.cancel")}
          </Button>
        </div>
      )}
    </div>
  );
}
