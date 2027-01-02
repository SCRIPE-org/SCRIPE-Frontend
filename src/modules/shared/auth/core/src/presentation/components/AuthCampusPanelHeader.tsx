"use client";

import { ChevronDown, Moon, Sun } from "lucide-react";
import { BRAND } from "@core/config/branding";
import { useI18n } from "@core/providers/i18n-provider";
import { useTheme } from "@core/providers/theme-provider";
import { Button } from "@core/ui/button";
import { getInstitutionInitials, isDefaultPlatformLogo } from "./splitInstitutionTitle";

export interface AuthCampusPanelHeaderProps {
  mode: "platform" | "tenant";
  logoSrc?: string;
  companyName?: string;
}

const SCRIPE_MARK_SRC = "/images/auth/scripe-mark-3d.webp";

/**
 * Compact header bar inside the Auth Campus panel featuring the active identity
 * (platform mark or tenant crest/monogram) plus uniform 44px language and theme toggles.
 */
export function AuthCampusPanelHeader({
  mode,
  logoSrc,
  companyName,
}: AuthCampusPanelHeaderProps) {
  const { language, setLanguage, t } = useI18n();
  const { resolvedTheme, setTheme } = useTheme();

  const isArabic = language === "ar";
  const isDark = resolvedTheme === "dark";
  const displayName = mode === "platform" ? BRAND.name : (companyName ?? "").trim() || BRAND.name;
  const useCustomLogo = mode === "tenant" && !isDefaultPlatformLogo(logoSrc);

  const handleToggleLanguage = () => {
    setLanguage(isArabic ? "en" : "ar");
  };

  const handleToggleTheme = () => {
    setTheme(isDark ? "light" : "dark");
  };

  return (
    <header className="tenant-head" data-mode={mode}>
      {mode === "platform" ? (
        <img src={SCRIPE_MARK_SRC} alt={BRAND.name} className="crest-s" />
      ) : useCustomLogo ? (
        <img src={logoSrc} alt={displayName} className="crest-s" />
      ) : (
        <div className="crest-s-monogram" aria-hidden="true">
          {getInstitutionInitials(displayName)}
        </div>
      )}

      <div className="tenant-meta">
        {mode === "platform" ? (
          <>
            <div className="platform-name">{BRAND.name}</div>
            <div className="tsub">{t("auth.campus.platformSubtitle")}</div>
          </>
        ) : (
          <div className="tname" dir="auto" title={displayName}>
            {displayName}
          </div>
        )}
      </div>

      <fieldset
        className="tools m-0 border-0 p-0"
        aria-label={t("auth.a11y.topActionsLabel")}
      >
        <Button
          type="button"
          variant="ghost"
          className="pill-btn lang-btn"
          onClick={handleToggleLanguage}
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
          onClick={handleToggleTheme}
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
  );
}
