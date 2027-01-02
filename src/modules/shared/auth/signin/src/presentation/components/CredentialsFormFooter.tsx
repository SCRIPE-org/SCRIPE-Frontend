"use client";

import Link from "@core/routing/link";
import { resolveSafeLegalUrl } from "@modules/auth/core/src/presentation/viewmodels/branding/resolveBrandingDisplay";

interface CredentialsFormFooterProps {
  isPlatformMode: boolean;
  arrow: string;
  t: (key: string) => string;
  termsOfServiceUrl?: string | null;
  privacyPolicyUrl?: string | null;
  /** Suppresses duplicate legal links when `AuthCampusSplitShell` already renders `AuthCampusLegalFooter`. */
  hideLegalLinks?: boolean;
}

/**
 * Auth Campus footer section beneath the sign-in stage.
 * Renders the platform-only `Create your workspace` ghost button (strictly hidden
 * on tenant subdomains) and optional sanitized legal links when rendered standalone.
 */
export function CredentialsFormFooter({
  isPlatformMode,
  t,
  termsOfServiceUrl,
  privacyPolicyUrl,
  hideLegalLinks = false,
}: CredentialsFormFooterProps) {
  const termsLink = resolveSafeLegalUrl(termsOfServiceUrl, "/terms");
  const privacyLink = resolveSafeLegalUrl(privacyPolicyUrl, "/privacy");

  if (!isPlatformMode && hideLegalLinks) {
    return null;
  }

  return (
    <>
      {isPlatformMode && (
        <Link href="/signup" className="btn-ghost create-ws" data-testid="create-workspace-cta">
          {t("signinCampus.createWorkspace")}
        </Link>
      )}

      {!hideLegalLinks && (
        <nav
          aria-label={t("tenantStatus.legalNavLabel") || "Legal"}
          className="auth-legal mt-4 inline-flex w-full items-center justify-center gap-2 text-[11px]"
        >
          {termsLink.external ? (
            <a
              href={termsLink.href}
              target="_blank"
              rel="noopener noreferrer"
              className="foot-legal"
            >
              {t("tenantStatus.termsLink") || "Terms"}
            </a>
          ) : (
            <Link href={termsLink.href} className="foot-legal">
              {t("tenantStatus.termsLink") || "Terms"}
            </Link>
          )}
          <span className="sep" aria-hidden="true">
            ·
          </span>
          {privacyLink.external ? (
            <a
              href={privacyLink.href}
              target="_blank"
              rel="noopener noreferrer"
              className="foot-legal"
            >
              {t("tenantStatus.privacyLink") || "Privacy"}
            </a>
          ) : (
            <Link href={privacyLink.href} className="foot-legal">
              {t("tenantStatus.privacyLink") || "Privacy"}
            </Link>
          )}
        </nav>
      )}
    </>
  );
}
