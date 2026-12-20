"use client";

import Link from "@core/routing/link";
import { resolveSafeLegalUrl } from "@modules/auth/core/src/presentation/viewmodels/branding/resolveBrandingDisplay";

interface CredentialsFormFooterProps {
  isPlatformMode: boolean;
  arrow: string;
  t: (key: string) => string;
  termsOfServiceUrl?: string | null;
  privacyPolicyUrl?: string | null;
}

/**
 * Presentation UI component rendering the credentials form footer, including
 * sanitized tenant legal document links (`http:`/`https:` only, falling back to
 * first-party `/terms` and `/privacy`).
 */
export function CredentialsFormFooter({
  isPlatformMode,
  arrow,
  t,
  termsOfServiceUrl,
  privacyPolicyUrl,
}: CredentialsFormFooterProps) {
  const termsLink = resolveSafeLegalUrl(termsOfServiceUrl, "/terms");
  const privacyLink = resolveSafeLegalUrl(privacyPolicyUrl, "/privacy");

  return (
    <div
      className="flex flex-col gap-2 border-t pt-[18px] sm:flex-row sm:items-center sm:justify-between"
      style={{
        marginTop: "var(--login-footer-margin, 22px)",
        borderColor: "var(--sx-divider, hsl(var(--border)))",
        fontSize: 12,
        color: "var(--sx-text-mute, hsl(var(--muted-foreground)))",
      }}
    >
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <span>
          {isPlatformMode ? (
            <>
              {t("auth.newHere") || "New here?"}{" "}
              <Link
                href="/signup"
                className="font-semibold transition-colors hover:opacity-80"
                style={{
                  color: "var(--sx-accent-text, hsl(var(--foreground)))",
                  textDecoration: "none",
                }}
              >
                {t("auth.createWorkspace")} {arrow}
              </Link>
            </>
          ) : (
            <span style={{ color: "var(--sx-text-faint)" }}>
              {t("auth.needAccount") || "Contact your workspace admin for access."}
            </span>
          )}
        </span>
        <nav
          aria-label={t("tenantStatus.legalNavLabel") || "Legal"}
          className="inline-flex items-center gap-2 text-[11px]"
        >
          {termsLink.external ? (
            <a
              href={termsLink.href}
              target="_blank"
              rel="noopener noreferrer"
              className="underline-offset-2 hover:underline"
            >
              {t("tenantStatus.termsLink") || "Terms"}
            </a>
          ) : (
            <Link href={termsLink.href} className="underline-offset-2 hover:underline">
              {t("tenantStatus.termsLink") || "Terms"}
            </Link>
          )}
          <span aria-hidden="true">·</span>
          {privacyLink.external ? (
            <a
              href={privacyLink.href}
              target="_blank"
              rel="noopener noreferrer"
              className="underline-offset-2 hover:underline"
            >
              {t("tenantStatus.privacyLink") || "Privacy"}
            </a>
          ) : (
            <Link href={privacyLink.href} className="underline-offset-2 hover:underline">
              {t("tenantStatus.privacyLink") || "Privacy"}
            </Link>
          )}
        </nav>
      </div>
      <span
        className="inline-flex shrink-0 items-center gap-1.5"
        style={{
          fontFamily: "var(--font-mono, ui-monospace, monospace)",
          fontSize: 10,
          letterSpacing: "0.1em",
          textTransform: "uppercase",
          color: "var(--sx-text-faint)",
        }}
      >
        <span
          className="h-1.5 w-1.5 rounded-full"
          style={{
            background: "var(--sx-success-dot)",
            boxShadow: "0 0 6px var(--sx-success-dot)",
          }}
        />
        {t("auth.systemsOperational") || "systems · operational"}
      </span>
    </div>
  );
}
