"use client";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@core/ui/card";
import { Button } from "@core/ui/button";
import { Switch } from "@core/ui/switch";
import {
  FONT_SIZE_SCALES,
  FONT_SIZE_SCALE_MAP,
  type FontSizeScale,
} from "../../utils/preferences-ergonomics.utils";
import { Contrast, Monitor, Moon, Sun, Type } from "lucide-react";

/**
 * Props for AppearancePreferencesSection.
 */
export interface AppearancePreferencesSectionProps {
  t: (key: string, params?: Record<string, string | number>) => string;
  theme: string;
  highContrast: boolean;
  fontSizeScale: FontSizeScale;
  onThemeChange: (theme: string) => void;
  onHighContrastChange: (enabled: boolean) => void;
  onFontSizeScaleChange: (scale: FontSizeScale) => void;
}

const FONT_SCALE_LABEL_KEYS: Record<FontSizeScale, string> = {
  xs: "profile.preferences.fontScaleXs",
  small: "profile.preferences.fontScaleSmall",
  medium: "profile.preferences.fontScaleMedium",
  large: "profile.preferences.fontScaleLarge",
  xl: "profile.preferences.fontScaleXl",
};

/**
 * Theme mode (light/dark/system), high contrast, and root font-size scale cards.
 */
export function AppearancePreferencesSection({
  t,
  theme,
  highContrast,
  fontSizeScale,
  onThemeChange,
  onHighContrastChange,
  onFontSizeScaleChange,
}: AppearancePreferencesSectionProps) {
  return (
    <div className="grid grid-cols-1 xl:grid-cols-2 gap-4 min-w-0">
      <Card className="border border-nx-line bg-nx-surface hover:border-nx-line-hi transition-colors min-w-0">
        <CardHeader className="pb-3">
          <div className="flex items-center gap-2">
            <Monitor className="h-4 w-4 text-nx-accent shrink-0" />
            <CardTitle className="text-sm font-bold text-nx-ink">
              {t("profile.preferences.themeTitle")}
            </CardTitle>
          </div>
          <CardDescription className="text-xs text-nx-ink-3">
            {t("profile.preferences.themeDesc")}
          </CardDescription>
        </CardHeader>
        <CardContent className="grid grid-cols-3 gap-2 sm:gap-2.5 min-w-0">
          {[
            { id: "light", icon: Sun, labelKey: "profile.preferences.themeLight" },
            { id: "dark", icon: Moon, labelKey: "profile.preferences.themeDark" },
            { id: "system", icon: Monitor, labelKey: "profile.preferences.themeSystem" },
          ].map((item) => {
            const Icon = item.icon;
            const isSelected = theme === item.id;
            return (
              <Button
                key={item.id}
                type="button"
                variant={isSelected ? "default" : "outline"}
                size="sm"
                aria-pressed={isSelected}
                onClick={() => onThemeChange(item.id)}
                data-testid={`theme-mode-${item.id}`}
                className="min-h-16 h-auto py-2 px-2 min-w-0 flex flex-col items-center justify-center gap-1.5 text-xs overflow-hidden"
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span className="truncate max-w-full">{t(item.labelKey)}</span>
              </Button>
            );
          })}
        </CardContent>
      </Card>

      <Card className="border border-nx-line bg-nx-surface hover:border-nx-line-hi transition-colors min-w-0">
        <CardHeader className="pb-3 flex flex-row items-start justify-between gap-3 min-w-0">
          <div className="min-w-0 flex-1 space-y-1">
            <div className="flex items-center gap-2">
              <Contrast className="h-4 w-4 text-nx-accent shrink-0" aria-hidden="true" />
              <CardTitle className="text-sm font-bold text-nx-ink">
                {t("profile.preferences.highContrastTitle")}
              </CardTitle>
            </div>
            <CardDescription className="text-xs text-nx-ink-3">
              {t("profile.preferences.highContrastDesc")}
            </CardDescription>
          </div>
          <Switch
            checked={highContrast}
            onCheckedChange={onHighContrastChange}
            aria-label={t("profile.preferences.highContrastTitle")}
            data-testid="high-contrast-toggle"
            className="shrink-0"
          />
        </CardHeader>
        <CardContent className="space-y-2.5 min-w-0">
          <div className="flex items-center gap-2 text-xs font-semibold text-nx-ink">
            <Type className="h-3.5 w-3.5 text-nx-accent shrink-0" aria-hidden="true" />
            <span>{t("profile.preferences.fontScaleTitle")}</span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 min-w-0">
            {FONT_SIZE_SCALES.map((scale) => {
              const isSelected = fontSizeScale === scale;
              return (
                <Button
                  key={scale}
                  type="button"
                  variant={isSelected ? "default" : "outline"}
                  size="sm"
                  aria-pressed={isSelected}
                  onClick={() => onFontSizeScaleChange(scale)}
                  data-testid={`font-scale-${scale}`}
                  className="min-h-9 h-auto py-1.5 px-2 min-w-0 flex flex-col items-center gap-0.5 text-xs"
                >
                  <span className="truncate font-semibold">{t(FONT_SCALE_LABEL_KEYS[scale])}</span>
                  <span
                    className={`font-mono text-[max(11px,0.6875rem)] ${
                      isSelected ? "text-nx-on-fill opacity-85" : "text-nx-ink-3"
                    }`}
                  >
                    {FONT_SIZE_SCALE_MAP[scale]}
                  </span>
                </Button>
              );
            })}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
