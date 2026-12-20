"use client";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@core/ui/card";
import { Button } from "@core/ui/button";
import { Switch } from "@core/ui/switch";
import { TimezonePicker } from "@core/ui/timezone-picker";
import { Clock, Globe } from "lucide-react";

/**
 * Props for RegionalPreferencesSection.
 */
export interface RegionalPreferencesSectionProps {
  t: (key: string, params?: Record<string, string | number>) => string;
  language: string;
  timezone: string;
  quickTimezones: string[];
  reducedMotion: boolean;
  onLanguageChange: (lang: "en" | "ar") => void;
  onTimezoneChange: (tz: string) => void;
  onReducedMotionChange: (enabled: boolean) => void;
}

/**
 * Regional localization cards: interface language, operating timezone picker,
 * and reduced motion accessibility toggle.
 */
export function RegionalPreferencesSection({
  t,
  language,
  timezone,
  quickTimezones,
  reducedMotion,
  onLanguageChange,
  onTimezoneChange,
  onReducedMotionChange,
}: RegionalPreferencesSectionProps) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 min-w-0">
      <Card className="border border-nx-line bg-nx-surface hover:border-nx-line-hi transition-colors min-w-0">
        <CardHeader className="pb-3">
          <div className="flex items-center gap-2">
            <Globe className="h-4 w-4 text-nx-accent shrink-0" aria-hidden="true" />
            <CardTitle className="text-sm font-bold text-nx-ink">
              {t("profile.preferences.languageTitle")}
            </CardTitle>
          </div>
        </CardHeader>
        <CardContent className="grid grid-cols-2 gap-2 min-w-0">
          {(["en", "ar"] as const).map((lang) => (
            <Button
              key={lang}
              type="button"
              variant={language === lang ? "default" : "outline"}
              size="sm"
              aria-pressed={language === lang}
              onClick={() => onLanguageChange(lang)}
              data-testid={`language-${lang}`}
              className="min-h-9 min-w-0 px-2 text-xs font-semibold"
            >
              <span className="truncate">
                {lang === "en"
                  ? t("profile.preferences.langEnglish")
                  : t("profile.preferences.langArabic")}
              </span>
            </Button>
          ))}
        </CardContent>
      </Card>

      <Card className="border border-nx-line bg-nx-surface hover:border-nx-line-hi transition-colors min-w-0">
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <Clock className="h-4 w-4 text-nx-accent shrink-0" aria-hidden="true" />
              <CardTitle className="text-sm font-bold text-nx-ink truncate">
                {t("profile.preferences.timezoneTitle")}
              </CardTitle>
            </div>
            <Switch
              checked={reducedMotion}
              onCheckedChange={onReducedMotionChange}
              aria-label={t("profile.preferences.reducedMotionLabel")}
            />
          </div>
          <CardDescription className="text-[max(11px,0.6875rem)] text-nx-ink-3">
            {t("profile.preferences.reducedMotionDesc")}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-2.5 min-w-0">
          <div className="flex flex-wrap gap-1.5">
            {quickTimezones.map((tz) => (
              <Button
                key={tz}
                type="button"
                variant={timezone === tz ? "default" : "outline"}
                size="sm"
                aria-pressed={timezone === tz}
                onClick={() => onTimezoneChange(tz)}
                data-testid={`timezone-${tz}`}
                className="min-h-9 h-auto py-1 px-2.5 text-[max(11px,0.6875rem)] font-mono"
              >
                <span dir="ltr">{tz}</span>
              </Button>
            ))}
          </div>
          <TimezonePicker
            value={timezone}
            onChange={onTimezoneChange}
            aria-label={t("profile.preferences.timezoneSearchLabel")}
          />
        </CardContent>
      </Card>
    </div>
  );
}
