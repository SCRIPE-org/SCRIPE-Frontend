"use client";

import { useI18n } from "@core/providers/i18n-provider";
import { BRAND } from "@core/config/branding";
import {
  getInstitutionInitials,
  isDefaultPlatformLogo,
  splitInstitutionTitle,
} from "./splitInstitutionTitle";

export interface AuthCampusHeroProps {
  mode: "platform" | "tenant";
  logoSrc?: string;
  companyName?: string;
  headline?: string | null;
  subtitle?: string | null;
}

const SCRIPE_MARK_SRC = "/images/auth/scripe-mark-3d.webp";

/**
 * Left-column monumental identity showcase for the Auth Campus split shell.
 * - Platform mode: 3D SCRIPE mark + SCRIPE wordmark + localized headline + lime rule.
 * - Tenant mode: tenant logo (or neutral monogram fallback) + split Cinzel/Amiri title + gold rule.
 */
export function AuthCampusHero({
  mode,
  logoSrc,
  companyName,
  headline,
  subtitle,
}: AuthCampusHeroProps) {
  const { t } = useI18n();

  if (mode === "platform") {
    const resolvedHeadline =
      headline && headline.trim().length > 0
        ? headline.trim()
        : t("auth.campus.platformHeadline");

    return (
      <div className="login-left" aria-hidden="false">
        <div className="hero-id">
          <img
            src={SCRIPE_MARK_SRC}
            alt={BRAND.name}
            className="scripe-hero-logo"
            decoding="async"
          />
          <p className="scripe-word">{BRAND.name}</p>
          <p className="platform-headline">{resolvedHeadline}</p>
          <div className="rule rule-lime" aria-hidden="true" />
          {subtitle ? <p className="fac">{subtitle}</p> : null}
        </div>
      </div>
    );
  }

  const displayName = (companyName ?? "").trim() || BRAND.name;
  const titleParts = headline?.trim()
    ? splitInstitutionTitle(headline)
    : splitInstitutionTitle(displayName);
  const useCustomLogo = !isDefaultPlatformLogo(logoSrc);

  return (
    <div className="login-left">
      <div className="hero-id">
        {useCustomLogo ? (
          <img
            src={logoSrc}
            alt={displayName}
            className="crest"
            decoding="async"
          />
        ) : (
          <div className="crest-monogram" aria-hidden="true">
            {getInstitutionInitials(displayName)}
          </div>
        )}
        <p className="auth-hero-title-primary nile">{titleParts.primary}</p>
        {titleParts.secondary ? (
          <p className="auth-hero-title-secondary sports">{titleParts.secondary}</p>
        ) : null}
        <div className="rule" aria-hidden="true" />
        {subtitle ? <p className="fac">{subtitle}</p> : null}
      </div>
    </div>
  );
}
