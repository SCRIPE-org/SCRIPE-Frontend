/**
 * TenantStatusView — Displays tenant suspension/cancellation/not-found/error status pages.
 *
 * Restyled onto the Auth Campus backdrop and frosted lifecycle panel while
 * preserving BAM-04 fail-closed semantics, `data-testid` hooks, and ARIA roles.
 */
"use client";

import { useI18n } from "@core/providers/i18n-provider";
import { useModuleLocales } from "@core/hooks/use-module-locales";
import { useTheme } from "@core/providers/theme-provider";
import { BRAND } from "@core/config/branding";
import { useResolvedFileUrl } from "@core/hooks/use-resolved-file-url";
import { AlertTriangle, XCircle, SearchX, RefreshCw } from "lucide-react";
import Link from "@core/routing/link";
import Image from "@core/routing/image";
import { Button } from "@core/ui/button";
import { AuthCampusBackdrop } from "@modules/auth/core";
import type { TenantBranding } from "@modules/auth/core/domain/entities/TenantBranding";
import {
  finalizeBrandingLogoSrc,
  resolveBrandingDisplayName,
  resolveEffectiveAuthDarkMode,
  selectBrandingLogoCandidate,
} from "@modules/auth/core/src/presentation/viewmodels/branding/resolveBrandingDisplay";
import "../styles/signin-campus.css";

const SCRIPE_MARK_SRC = "/images/auth/scripe-mark-3d.webp";

// ─── Suspended / Canceled View ────────────────────────────

interface TenantSuspendedViewProps {
  branding: TenantBranding;
}

/**
 * Branded fail-closed screen when a resolved tenant is suspended or canceled.
 */
export function TenantSuspendedView({ branding }: TenantSuspendedViewProps) {
  useModuleLocales(() => import("../../../locales"), "signin");
  const { t, direction } = useI18n();
  const { resolvedTheme } = useTheme();
  const isCanceled = branding.status === "canceled";
  const companyName = resolveBrandingDisplayName(branding, BRAND.name);
  const effectiveIsDark = resolveEffectiveAuthDarkMode(branding.governedThemeMode, resolvedTheme);
  const rawLogoCandidate = selectBrandingLogoCandidate(branding, effectiveIsDark);
  const resolvedLogoSrc = useResolvedFileUrl(rawLogoCandidate);
  const logoSrc = finalizeBrandingLogoSrc(rawLogoCandidate, resolvedLogoSrc);

  return (
    <div
      data-auth-campus=""
      data-auth-mode="tenant"
      data-theme={resolvedTheme}
      dir={direction}
      className="screen auth-campus-fixed items-center justify-center px-4"
    >
      <AuthCampusBackdrop scene="lifecycle" />
      <main className="auth-campus-panel lifecycle-panel" role="alert">
        <div className="tenant-status-logo">
          <Image
            src={logoSrc}
            alt={companyName}
            width={68}
            height={68}
            priority
            unoptimized
            className="h-full w-full object-contain p-2"
            onError={(e) => {
              e.currentTarget.style.display = "none";
            }}
          />
        </div>

        <div className="status-ring">
          {isCanceled ? (
            <XCircle className="h-7 w-7 text-nx-danger" aria-hidden="true" />
          ) : (
            <AlertTriangle className="h-7 w-7 text-nx-warning-strong" aria-hidden="true" />
          )}
        </div>

        <h1>
          {isCanceled
            ? t("tenantStatus.canceledTitle") || "Organization Canceled"
            : t("tenantStatus.suspendedTitle") || "Organization Suspended"}
        </h1>

        <p className="mb-5 text-[14.5px] leading-relaxed" style={{ color: "var(--ink2)" }}>
          {isCanceled
            ? t("tenantStatus.canceledDescription") ||
              `The organization "${companyName}" has been canceled. Contact support to reactivate your subscription.`
            : t("tenantStatus.suspendedDescription") ||
              `The organization "${companyName}" has been temporarily suspended. Please contact your operator.`}
        </p>

        {branding.statusReason && (
          <div
            className="mb-6 rounded-xl border px-4 py-3 text-[13.5px]"
            style={{
              borderColor: "var(--line)",
              background: "rgba(255,255,255,0.035)",
              color: "var(--ink2)",
            }}
          >
            <span className="font-semibold" style={{ color: "var(--ink)" }}>
              {t("tenantStatus.reason") || "Reason"}:{" "}
            </span>
            {branding.statusReason}
          </div>
        )}

        <Button asChild className="auth-campus-btn-lime">
          <a href={`mailto:support@${BRAND.domain || "scripe.org"}`}>
            {t("tenantStatus.contactSupport") || "Contact Support"}
          </a>
        </Button>
      </main>
    </div>
  );
}

// ─── Not Found View ───────────────────────────────────────

/**
 * Fail-closed screen when a requested tenant domain or code does not exist.
 */
export function TenantNotFoundView() {
  useModuleLocales(() => import("../../../locales"), "signin");
  const { t, direction } = useI18n();
  const { resolvedTheme } = useTheme();

  return (
    <div
      data-auth-campus=""
      data-auth-mode="platform"
      data-theme={resolvedTheme}
      dir={direction}
      className="screen auth-campus-fixed items-center justify-center px-4"
    >
      <AuthCampusBackdrop scene="lifecycle" />
      <main className="auth-campus-panel lifecycle-panel">
        <div className="tenant-status-logo">
          <img src={SCRIPE_MARK_SRC} alt={BRAND.name} className="h-12 w-12 object-contain" />
        </div>

        <div className="status-ring">
          <SearchX className="h-7 w-7" style={{ color: "var(--ink2)" }} aria-hidden="true" />
        </div>

        <h1>{t("tenantStatus.notFoundTitle") || "Organization Not Found"}</h1>

        <p className="mb-7 text-[14.5px] leading-relaxed" style={{ color: "var(--ink2)" }}>
          {t("tenantStatus.notFoundDescription") ||
            "This organization doesn’t exist on our platform. Please check the URL and try again."}
        </p>

        <Button asChild className="auth-campus-btn-lime">
          <Link href="/">{t("tenantStatus.visitPlatform") || `Visit ${BRAND.name}`}</Link>
        </Button>
      </main>
    </div>
  );
}

// ─── Resolution API Error View (BAM-04 Fail-Closed) ───────

/** Props for {@link TenantResolutionErrorView}. */
export interface TenantResolutionErrorViewProps {
  onRetry: () => void;
}

/**
 * Distinct fail-closed view rendered when tenant resolution fails with a transient
 * network or server error (5xx/timeout) instead of falsely claiming the organization
 * does not exist or falling back to platform SSO.
 */
export function TenantResolutionErrorView({ onRetry }: TenantResolutionErrorViewProps) {
  useModuleLocales(() => import("../../../locales"), "signin");
  const { t, direction } = useI18n();
  const { resolvedTheme } = useTheme();

  return (
    <div
      data-auth-campus=""
      data-auth-mode="platform"
      data-theme={resolvedTheme}
      dir={direction}
      data-testid="tenant-resolution-error-view"
      className="screen auth-campus-fixed items-center justify-center px-4"
    >
      <AuthCampusBackdrop scene="lifecycle" />
      <main className="auth-campus-panel lifecycle-panel" role="alert" aria-live="assertive">
        <div className="tenant-status-logo">
          <img src={SCRIPE_MARK_SRC} alt={BRAND.name} className="h-12 w-12 object-contain" />
        </div>

        <div className="status-ring">
          <AlertTriangle className="h-7 w-7 text-nx-warning-strong" aria-hidden="true" />
        </div>

        <h1>{t("tenantStatus.errorTitle") || "Unable to Verify Organization"}</h1>

        <p className="mb-7 text-[14.5px] leading-relaxed" style={{ color: "var(--ink2)" }}>
          {t("tenantStatus.errorDescription") ||
            "We couldn’t reach the server to verify this organization. Please try again in a moment."}
        </p>

        <Button
          type="button"
          onClick={onRetry}
          data-testid="tenant-resolution-retry-btn"
          className="auth-campus-btn-lime"
        >
          <RefreshCw className="h-4 w-4" aria-hidden="true" />
          {t("tenantStatus.retry") || "Try Again"}
        </Button>
      </main>
    </div>
  );
}
