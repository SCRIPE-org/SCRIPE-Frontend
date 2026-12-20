/**
 * TenantStatusView — Displays tenant suspension/cancellation/not-found status pages.
 *
 * Branded page showing the tenant logo and a clear message about why access is blocked.
 * Follows industry standards (Shopify, Vercel, Slack).
 */
"use client";

import { useI18n } from "@core/providers/i18n-provider";
import { useModuleLocales } from "@core/hooks/use-module-locales";
import { useTheme } from "@core/providers/theme-provider";
import { BRAND } from "@core/config/branding";
import { useResolvedFileUrl } from "@core/hooks/use-resolved-file-url";
import { AlertTriangle, XCircle, SearchX, RefreshCw } from "lucide-react";
import Link from "@core/routing/link";
import { Button } from "@core/ui/button";
import type { TenantBranding } from "@modules/auth/core/domain/entities/TenantBranding";
import {
  finalizeBrandingLogoSrc,
  resolveBrandingDisplayName,
  resolveEffectiveAuthDarkMode,
  selectBrandingLogoCandidate,
} from "@modules/auth/core/src/presentation/viewmodels/branding/resolveBrandingDisplay";
import Image from "@core/routing/image";

// ─── Suspended / Canceled View ────────────────────────────

interface TenantSuspendedViewProps {
  branding: TenantBranding;
}

/**
 * Presentation UI component rendering the tenant suspended view.
 * Arranges layout boundaries and accessibility targets (WCAG, tab index) using the core design library (@core/ui/*). Coordinates text fields, submit indicators, and validation warning messages.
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
    <main
      className="flex min-h-[100dvh] items-center justify-center bg-nx-ground px-4 text-nx-ink"
      dir={direction}
    >
      <div className="mx-auto w-full max-w-md text-center">
        {/* Tenant Logo */}
        <div className="mx-auto mb-8 flex h-20 w-20 items-center justify-center overflow-hidden rounded-2xl border border-nx-line bg-nx-surface">
          <Image
            src={logoSrc}
            alt={companyName}
            width={80}
            height={80}
            priority
            unoptimized
            className="h-full w-full object-cover"
            onError={(e) => {
              e.currentTarget.style.display = "none";
            }}
          />
        </div>

        {/* Status Icon */}
        <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-full bg-destructive/10">
          {isCanceled ? (
            <XCircle className="h-8 w-8 text-nx-danger" />
          ) : (
            <AlertTriangle className="h-8 w-8 text-nx-warning-strong" />
          )}
        </div>

        {/* Title */}
        <h1 className="mb-3 text-2xl font-bold text-nx-ink">
          {isCanceled
            ? t("tenantStatus.canceledTitle") || "Organization Canceled"
            : t("tenantStatus.suspendedTitle") || "Organization Suspended"}
        </h1>

        {/* Description */}
        <p className="mb-4 text-nx-ink-2">
          {isCanceled
            ? t("tenantStatus.canceledDescription") ||
              `The organization "${companyName}" has been canceled. Contact support to reactivate your subscription.`
            : t("tenantStatus.suspendedDescription") ||
              `The organization "${companyName}" has been temporarily suspended. Please contact your administrator.`}
        </p>

        {/* Reason (if provided) */}
        {branding.statusReason && (
          <div className="mb-6 rounded-lg border border-nx-line bg-nx-raised px-4 py-3 text-sm text-nx-ink-2">
            <span className="font-medium text-nx-ink">
              {t("tenantStatus.reason") || "Reason"}:{" "}
            </span>
            {branding.statusReason}
          </div>
        )}

        {/* Contact Support Link */}
        <a
          href={`mailto:support@${BRAND.domain || "scripe.org"}`}
          className="inline-flex items-center gap-2 rounded-lg bg-nx-accent-fill px-6 py-2.5 text-sm font-semibold text-nx-on-fill transition-colors hover:brightness-95 focus-visible:outline-none focus-visible:shadow-nx-focus"
        >
          {t("tenantStatus.contactSupport") || "Contact Support"}
        </a>
      </div>
    </main>
  );
}

// ─── Not Found View ───────────────────────────────────────

/**
 * Presentation UI component rendering the tenant not found view.
 * Arranges layout boundaries and accessibility targets (WCAG, tab index) using the core design library (@core/ui/*). Coordinates text fields, submit indicators, and validation warning messages.
 */
export function TenantNotFoundView() {
  useModuleLocales(() => import("../../../locales"), "signin");
  const { t, direction } = useI18n();

  return (
    <main
      className="flex min-h-[100dvh] items-center justify-center bg-nx-ground px-4 text-nx-ink"
      dir={direction}
    >
      <div className="mx-auto w-full max-w-md text-center">
        {/* Platform Logo */}
        <div className="mx-auto mb-8 flex h-20 w-20 items-center justify-center overflow-hidden rounded-2xl border border-nx-line bg-nx-surface">
          <Image
            src="/brand/app-logo.svg"
            alt={BRAND.name}
            width={80}
            height={80}
            priority
            className="h-full w-full object-contain p-2"
            onError={(e) => {
              e.currentTarget.style.display = "none";
            }}
          />
        </div>

        {/* Icon */}
        <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-full border border-nx-line bg-nx-raised">
          <SearchX className="h-8 w-8 text-nx-ink-2" />
        </div>

        {/* Title */}
        <h1 className="mb-3 text-2xl font-bold text-nx-ink">
          {t("tenantStatus.notFoundTitle") || "Organization Not Found"}
        </h1>

        {/* Description */}
        <p className="mb-8 text-nx-ink-2">
          {t("tenantStatus.notFoundDescription") ||
            "This organization doesn\u2019t exist on our platform. Please check the URL and try again."}
        </p>

        {/* Go to Platform */}
        <Link
          href="/"
          className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-nx-accent-fill px-6 py-2.5 text-sm font-semibold text-nx-on-fill transition-colors hover:brightness-95 focus-visible:outline-none focus-visible:shadow-nx-focus"
        >
          {t("tenantStatus.visitPlatform") || `Visit ${BRAND.name}`}
        </Link>
      </div>
    </main>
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

  return (
    <main
      className="flex min-h-[100dvh] items-center justify-center bg-nx-ground px-4 text-nx-ink"
      dir={direction}
      data-testid="tenant-resolution-error-view"
    >
      <div className="mx-auto w-full max-w-md text-center" role="alert" aria-live="assertive">
        <div className="mx-auto mb-8 flex h-20 w-20 items-center justify-center overflow-hidden rounded-2xl border border-nx-line bg-nx-surface">
          <Image
            src="/brand/app-logo.svg"
            alt={BRAND.name}
            width={80}
            height={80}
            priority
            className="h-full w-full object-contain p-2"
            onError={(e) => {
              e.currentTarget.style.display = "none";
            }}
          />
        </div>

        <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-full border border-nx-line bg-warning/10">
          <AlertTriangle className="h-8 w-8 text-nx-warning-strong" aria-hidden="true" />
        </div>

        <h1 className="mb-3 text-2xl font-bold text-nx-ink">
          {t("tenantStatus.errorTitle") || "Unable to Verify Organization"}
        </h1>

        <p className="mb-8 text-nx-ink-2">
          {t("tenantStatus.errorDescription") ||
            "We couldn\u2019t reach the server to verify this organization. Please try again in a moment."}
        </p>

        <div className="flex flex-wrap items-center justify-center gap-3">
          <Button
            type="button"
            onClick={onRetry}
            data-testid="tenant-resolution-retry-btn"
            className="min-h-[44px] gap-2 bg-nx-accent-fill px-6 text-sm font-semibold text-nx-on-fill hover:brightness-95"
          >
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
            {t("tenantStatus.retry") || "Try Again"}
          </Button>
        </div>
      </div>
    </main>
  );
}
