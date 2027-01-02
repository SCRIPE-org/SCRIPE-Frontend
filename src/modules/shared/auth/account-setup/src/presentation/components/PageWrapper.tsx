"use client";

import React from "react";
import { ChevronDown, Moon, Sun } from "lucide-react";
import { BRAND } from "@core/config/branding";
import { useI18n } from "@core/providers/i18n-provider";
import { useTheme } from "@core/providers/theme-provider";
import { Button } from "@core/ui/button";
import { AuthCampusBackdrop } from "@modules/auth/core";
import "../styles/account-setup-campus.css";

const SCRIPE_MARK_SRC = "/images/auth/scripe-mark-3d.webp";

export interface PageWrapperProps {
  children: React.ReactNode;
}

/**
 * Full-screen Auth Campus layout for onboarding and account activation screens.
 */
export function PageWrapper({ children }: PageWrapperProps) {
  const { direction, language, setLanguage, t } = useI18n();
  const { resolvedTheme, setTheme } = useTheme();
  const isArabic = language === "ar";
  const isDark = resolvedTheme === "dark";

  return (
    <div
      data-auth-campus=""
      data-theme={resolvedTheme}
      dir={direction}
      className="setup-shell"
    >
      <AuthCampusBackdrop scene="lifecycle" />

      <header className="setup-topbar">
        <div className="brand">
          <img src={SCRIPE_MARK_SRC} alt={BRAND.name} decoding="async" />
          <div className="bname">{BRAND.name}</div>
        </div>

        <fieldset className="tools m-0 border-0 p-0" aria-label={t("auth.a11y.topActionsLabel")}>
          <Button
            type="button"
            variant="ghost"
            className="pill-btn lang-btn"
            onClick={() => setLanguage(isArabic ? "en" : "ar")}
            aria-label={t("auth.campus.switchLanguage")}
          >
            <span>{isArabic ? "عربي" : "EN"}</span>
            <ChevronDown className="h-3.5 w-3.5 opacity-75" aria-hidden="true" />
          </Button>

          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="circle-btn theme-btn"
            onClick={() => setTheme(isDark ? "light" : "dark")}
            aria-label={isDark ? t("auth.campus.switchToLight") : t("auth.campus.switchToDark")}
            title={isDark ? t("auth.campus.switchToLight") : t("auth.campus.switchToDark")}
          >
            {isDark ? (
              <Sun className="h-[18px] w-[18px]" aria-hidden="true" />
            ) : (
              <Moon className="h-[18px] w-[18px]" aria-hidden="true" />
            )}
          </Button>
        </fieldset>
      </header>

      <main className="setup-main">{children}</main>

      <footer className="setup-foot">
        © {new Date().getFullYear()} {BRAND.name} — {t("auth.accountSetup.platformTagline")}
      </footer>
    </div>
  );
}
