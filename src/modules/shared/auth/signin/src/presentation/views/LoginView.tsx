/**
 * LoginView — Auth Campus Login Portal.
 * Supports Platform and Tenant modes with BAM-04 fail-closed tenant resolution,
 * identifier-first SSO detection, More Ways sheet, and governed theme/language defaults.
 */
"use client";

import { useEffect, useRef, useState } from "react";
import { useI18n } from "@core/providers/i18n-provider";
import { useModuleLocales } from "@core/hooks/use-module-locales";
import { useTheme } from "@core/providers/theme-provider";
import { readPersonalThemeFromStorage } from "@core/common/theme-storage";
import { BRAND } from "@core/config/branding";
import { useResolvedFileUrl } from "@core/hooks/use-resolved-file-url";
import { sanitizeCssUrl } from "@modules/auth/core/src/presentation/viewmodels/branding/sanitizeBrandingCss";
import {
  finalizeBrandingLogoSrc,
  resolveBrandingDisplayName,
  resolveEffectiveAuthDarkMode,
  selectBrandingLogoCandidate,
} from "@modules/auth/core/src/presentation/viewmodels/branding/resolveBrandingDisplay";
import type { SsoDiscoveryResult } from "@modules/auth/core/domain/entities/SsoProvider";
import { STORAGE_KEYS } from "@core/config/storage-keys";
import {
  readSafeStorageItem,
  resolveTenantDisplayDefaults,
} from "@core/common/dashboard-theme-prefs";

import { useLoginViewModel } from "../viewmodels/use-login-viewmodel";
import { useSsoProviders } from "../viewmodels/useSsoProviders";
import { useTenantResolution, isPlatformDomain } from "../viewmodels/useTenantResolution";
import { useLoginBrandingTokens } from "../viewmodels/useLoginBrandingTokens";
import { usePreviewMode } from "../viewmodels/usePreviewMode";
import {
  readLastAuthMethod,
  saveLastAuthMethod,
  type RememberedAuthMethod,
} from "../utils/authMethodStorage";

import { LoginFormRouter } from "../components/LoginFormRouter";
import { LoginLayoutRouter } from "../components/LoginLayoutRouter";
import { LoginTopActions } from "../components/LoginTopActions";
import { MoreWaysSheet } from "../components/MoreWaysSheet";
import {
  TenantSuspendedView,
  TenantNotFoundView,
  TenantResolutionErrorView,
} from "./TenantStatusView";

/**
 * LoginView represents the main customizable portal for tenant-scoped and platform authentication.
 */
export function LoginView() {
  useModuleLocales(() => import("../../../locales"), "signin");
  const vm = useLoginViewModel();
  const { t, language, direction, setLanguage } = useI18n();
  const { resolvedTheme } = useTheme();
  const isRTL = language === "ar";
  const hasCheckedAuth = useRef(false);
  const moreWaysTriggerRef = useRef<HTMLButtonElement | null>(null);

  const [moreWaysOpen, setMoreWaysOpen] = useState(false);
  const [lastUsedMethod, setLastUsedMethod] = useState<RememberedAuthMethod | null>(() =>
    readLastAuthMethod(),
  );
  const [detectedSsoContext, setDetectedSsoContext] = useState<{
    discovery: SsoDiscoveryResult;
    email: string;
  } | null>(null);

  // Pre-auth domain resolution for white-label branding
  const {
    tenantId,
    branding,
    isResolved,
    isLoading: isTenantLoading,
    isTenantExpected,
    isApiError,
    isNotFound,
    retry,
  } = useTenantResolution("login");

  // Studio preview mode (§22)
  const { isPreviewMode, previewOverrides } = usePreviewMode();

  // One-time sync: apply resolved tenant default language only when no explicit visitor choice exists
  const hasAppliedInitialPrefs = useRef(false);
  const resolvedDefaultLanguage = resolveTenantDisplayDefaults(branding).language;
  useEffect(() => {
    if (hasAppliedInitialPrefs.current || !resolvedDefaultLanguage) return;
    hasAppliedInitialPrefs.current = true;
    const savedLang = readSafeStorageItem(STORAGE_KEYS.LANGUAGE);
    if (savedLang === "en" || savedLang === "ar") return;
    setLanguage(resolvedDefaultLanguage);
  }, [resolvedDefaultLanguage, setLanguage]);

  // Honor BE #241 governedThemeMode strictly as a default when the visitor has no explicit local theme choice.
  const governedThemeMode = branding?.governedThemeMode;
  useEffect(() => {
    if (isPreviewMode || typeof window === "undefined") return;
    if (governedThemeMode !== "light" && governedThemeMode !== "dark") return;
    if (readPersonalThemeFromStorage()) return;
    const root = document.documentElement;
    const prevWasDark = root.classList.contains("dark");
    const prevColorScheme = root.style.colorScheme;
    root.classList.toggle("dark", governedThemeMode === "dark");
    root.style.colorScheme = governedThemeMode;
    return () => {
      if (readPersonalThemeFromStorage()) return;
      root.classList.toggle("dark", prevWasDark);
      root.style.colorScheme = prevColorScheme;
    };
  }, [governedThemeMode, isPreviewMode, resolvedTheme]);

  const { layout, slotConfig, a11y } = useLoginBrandingTokens({
    loginBrandingJson: previewOverrides?.loginBrandingJson ?? branding?.loginBrandingJson ?? null,
    isSafeMode: branding?.isSafeMode ?? false,
  });

  // BAM-04 fail-closed: only query SSO providers once tenant resolution completes cleanly
  const sso = useSsoProviders({
    tenantId,
    mode: branding?.identityProviderMode ?? "inherit",
    staySignedIn: vm.formData.staySignedIn,
    enabled: !isTenantLoading && (!isTenantExpected || isResolved),
  });

  const effectiveIsDark = resolveEffectiveAuthDarkMode(
    governedThemeMode,
    resolvedTheme,
    isPreviewMode,
  );
  const rawLogoCandidate = selectBrandingLogoCandidate(branding, effectiveIsDark);
  const resolvedLogoSrc = useResolvedFileUrl(rawLogoCandidate);
  const logoSrc = finalizeBrandingLogoSrc(rawLogoCandidate, resolvedLogoSrc);
  const companyName = resolveBrandingDisplayName(branding, BRAND.name);
  const logoAlt = companyName;

  const hasHydrated = vm.hasHydrated;
  const checkAndRedirect = vm.checkAndRedirect;
  useEffect(() => {
    if (hasCheckedAuth.current || !hasHydrated || isPreviewMode) return;
    hasCheckedAuth.current = true;
    checkAndRedirect();
  }, [hasHydrated, checkAndRedirect, isPreviewMode]);

  const setTenantId = vm.setTenantId;
  useEffect(() => {
    setTenantId(tenantId ?? undefined);
  }, [tenantId, setTenantId]);

  // Dynamic localized title + favicon
  const pageTitle = a11y.pageTitle;
  useEffect(() => {
    if (typeof document === "undefined") return;
    const resolvedName = isResolved ? companyName : BRAND.name;
    document.title =
      pageTitle || t("tenantStatus.loginPageTitle", { name: resolvedName }) || `${resolvedName}`;
  }, [isResolved, companyName, pageTitle, t]);

  const faviconUrl = branding?.faviconUrl;
  useEffect(() => {
    if (typeof document === "undefined" || !faviconUrl) return;
    const safeFaviconUrl = sanitizeCssUrl(faviconUrl);
    if (!safeFaviconUrl) return;
    let link = document.querySelector<HTMLLinkElement>("link[rel~='icon']");
    if (!link) {
      link = document.createElement("link");
      link.rel = "icon";
      document.head.appendChild(link);
    }
    link.href = safeFaviconUrl;
  }, [faviconUrl]);

  // ── Loading gate ──────────────────────────────────────────────────────────
  if (!isPreviewMode && (!vm.hasHydrated || vm.isRedirecting || isTenantLoading)) {
    return (
      <div className="flex min-h-[100dvh] items-center justify-center bg-nx-ground">
        <div className="flex flex-col items-center gap-6">
          <div className="flex items-center gap-2">
            {[0, 150, 300].map((delay) => (
              <div
                key={delay}
                className="h-2 w-2 animate-pulse rounded-full bg-nx-ink-3 motion-reduce:animate-none"
                style={{ animationDelay: `${delay}ms` }}
              />
            ))}
          </div>
        </div>
      </div>
    );
  }

  // ── Tenant status routing ─────────────────────────────────────────────────
  if (!isPreviewMode && (branding?.status === "suspended" || branding?.status === "canceled")) {
    return <TenantSuspendedView branding={branding} />;
  }

  // BAM-04 fail-closed: never fall back to platform login or platform SSO list
  if (!isPreviewMode && !isTenantLoading && !isResolved && typeof window !== "undefined") {
    const hostname = window.location.hostname;
    const devCode = new URLSearchParams(window.location.search).get("_tenant");
    const expectsTenant = isTenantExpected || devCode !== null || !isPlatformDomain(hostname);
    if (expectsTenant) {
      if (isApiError && !isNotFound) {
        return <TenantResolutionErrorView onRetry={retry} />;
      }
      return <TenantNotFoundView />;
    }
  }

  const safeModeActive = branding?.isSafeMode === true;
  const isPlatformMode = !tenantId;
  const overflowProviders = sso.providers.slice(2);

  const selectMethod = (method: RememberedAuthMethod, step: Parameters<typeof vm.setLoginStep>[0]) => {
    saveLastAuthMethod(method);
    setLastUsedMethod(method);
    vm.setLoginStep(step);
  };

  const handleEnterDetectedSso = (discovery: SsoDiscoveryResult, email: string) => {
    saveLastAuthMethod("sso");
    setLastUsedMethod("sso");
    setDetectedSsoContext({ discovery, email });
    vm.setLoginStep("enterprise-sso");
  };

  const formContent = (
    <LoginFormRouter
      vm={vm}
      sso={sso}
      tenantId={tenantId}
      companyName={companyName}
      logoSrc={logoSrc}
      verifiedDomain={branding?.verifiedDomain ?? null}
      slotConfig={slotConfig}
      a11y={a11y}
      isRTL={isRTL}
      safeModeActive={safeModeActive}
      isPlatformMode={isPlatformMode}
      authenticationMode={branding?.authenticationMode ?? "Hybrid"}
      allowOwnerBreakGlassLocalLogin={branding?.allowOwnerBreakGlassLocalLogin ?? true}
      termsOfServiceUrl={branding?.termsOfServiceUrl ?? null}
      privacyPolicyUrl={branding?.privacyPolicyUrl ?? null}
      moreWaysOpen={moreWaysOpen}
      onOpenMoreWays={() => setMoreWaysOpen(true)}
      moreWaysTriggerRef={moreWaysTriggerRef}
      initialSsoDiscovery={detectedSsoContext?.discovery ?? null}
      initialSsoLoginHint={detectedSsoContext?.email ?? ""}
      onEnterDetectedSso={handleEnterDetectedSso}
      onClearDetectedSso={() => setDetectedSsoContext(null)}
    />
  );

  const topActions = (
    <LoginTopActions skipLinkEnabled={a11y.skipLinkEnabled} ariaLandmarks={a11y.ariaLandmarks} />
  );

  const overlay = (
    <MoreWaysSheet
      open={moreWaysOpen}
      onClose={() => setMoreWaysOpen(false)}
      triggerRef={moreWaysTriggerRef}
      isPlatformMode={isPlatformMode}
      companyName={companyName}
      logoSrc={logoSrc}
      overflowProviders={overflowProviders}
      lastUsedMethod={lastUsedMethod}
      onSelectProvider={(id, protocol) => void sso.initiateSsoLogin(id, protocol)}
      onSelectPasskey={() => selectMethod("passkey", "passkey")}
      onSelectMagicLink={() => selectMethod("magic", "magic-link-request")}
      onSelectPhoneOtp={() => selectMethod("phone", "phone-otp")}
      onSelectQrLogin={() => selectMethod("qr", "qr-login")}
      onSelectEnterpriseSso={() => {
        setDetectedSsoContext(null);
        selectMethod("sso", "enterprise-sso");
      }}
    />
  );

  return (
    <LoginLayoutRouter
      layout={layout}
      slotConfig={slotConfig}
      loginBrandingJson={previewOverrides?.loginBrandingJson ?? branding?.loginBrandingJson ?? null}
      branding={branding}
      formContent={formContent}
      topActions={topActions}
      footer={null}
      footerSlot={null}
      logoSrc={logoSrc}
      logoAlt={logoAlt}
      companyName={companyName}
      direction={direction}
      loginStep={vm.loginStep}
      isPlatformMode={isPlatformMode}
      termsOfServiceUrl={branding?.termsOfServiceUrl ?? null}
      privacyPolicyUrl={branding?.privacyPolicyUrl ?? null}
      compact={vm.loginStep !== "credentials"}
      overlay={overlay}
      t={t}
    />
  );
}

export default LoginView;
