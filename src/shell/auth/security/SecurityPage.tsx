"use client";

import Link from "@core/routing/link";
import { ArrowLeft } from "lucide-react";
import { BRAND } from "@core/config/branding";
import { useI18n } from "@core/providers/i18n-provider";
import { useTheme } from "@core/providers/theme-provider";
import { AuthCampusBackdrop } from "@modules/auth/core";

/**
 * Placeholder public Security Policy page shell wired to `/security-policy`.
 * Replaced with the full document layout in the recovery/legal pass.
 */
export default function SecurityPage() {
  const { direction, t } = useI18n();
  const { resolvedTheme } = useTheme();

  return (
    <div
      data-auth-campus=""
      data-theme={resolvedTheme}
      dir={direction}
      className="legal-screen"
    >
      <AuthCampusBackdrop scene="legal" />
      <main className="legal-wrap">
        <div className="legal-hero">
          <p className="eyebrow">{BRAND.name}</p>
          <h1>{t("auth.security.title")}</h1>
          <p className="lsub2">{t("auth.security.subtitle")}</p>
        </div>
        <div className="mt-8">
          <Link href="/login" className="legal-back">
            <ArrowLeft className="auth-ic-flip h-4 w-4" aria-hidden="true" />
            <span>{t("auth.backToLogin")}</span>
          </Link>
        </div>
      </main>
    </div>
  );
}
