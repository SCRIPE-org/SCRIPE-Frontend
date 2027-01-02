"use client";

import Link from "@core/routing/link";
import { BRAND } from "@core/config/branding";
import { useI18n } from "@core/providers/i18n-provider";
import { resolveSafeLegalUrl } from "../viewmodels/branding/resolveBrandingDisplay";

export interface AuthCampusLegalFooterProps {
  isPlatformMode: boolean;
  termsOfServiceUrl?: string | null;
  privacyPolicyUrl?: string | null;
  securityPolicyUrl?: string | null;
}

const SCRIPE_MARK_SRC = "/images/auth/scripe-mark-3d.webp";

function LegalLink({
  href,
  external,
  label,
}: {
  href: string;
  external: boolean;
  label: string;
}) {
  if (external) {
    return (
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        className="foot-legal"
      >
        {label}
      </a>
    );
  }
  return (
    <Link href={href} className="foot-legal">
      {label}
    </Link>
  );
}

/**
 * Footer anchored inside Auth Campus panels.
 * - Tenant mode: renders `Powered by SCRIPE` mark above the legal row.
 * - Both modes: renders sanitized `Terms · Privacy · Security` links falling back
 *   to first-party `/terms`, `/privacy`, and `/security-policy` routes.
 */
export function AuthCampusLegalFooter({
  isPlatformMode,
  termsOfServiceUrl,
  privacyPolicyUrl,
  securityPolicyUrl,
}: AuthCampusLegalFooterProps) {
  const { t } = useI18n();

  const terms = resolveSafeLegalUrl(termsOfServiceUrl, "/terms");
  const privacy = resolveSafeLegalUrl(privacyPolicyUrl, "/privacy");
  const security = resolveSafeLegalUrl(securityPolicyUrl, "/security-policy");

  return (
    <>
      {!isPlatformMode ? (
        <div className="powered">
          <img src={SCRIPE_MARK_SRC} alt="" aria-hidden="true" decoding="async" />
          <div>
            <p className="p1">{t("auth.campus.poweredBy")}</p>
            <p className="p2">{BRAND.name}</p>
          </div>
        </div>
      ) : null}

      <nav className="auth-legal" aria-label={t("auth.legal.navAriaLabel")}>
        <LegalLink href={terms.href} external={terms.external} label={t("auth.legal.terms")} />
        <span className="sep" aria-hidden="true">
          ·
        </span>
        <LegalLink
          href={privacy.href}
          external={privacy.external}
          label={t("auth.legal.privacy")}
        />
        <span className="sep" aria-hidden="true">
          ·
        </span>
        <LegalLink
          href={security.href}
          external={security.external}
          label={t("auth.legal.security")}
        />
      </nav>
    </>
  );
}
