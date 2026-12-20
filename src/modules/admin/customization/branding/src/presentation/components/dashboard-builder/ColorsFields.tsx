import { useCallback } from "react";
import { cn } from "@/core/common/utils";
import { Button } from "@core/ui/button";
import { Label } from "@core/ui/label";
import { Input } from "@core/ui/input";

import { useI18n } from "@core/providers/i18n-provider";
import { OptionGrid, ColorSwatch, HexInput } from "./DashboardControls";
import type { DashboardFieldsProps } from "./DashboardFieldsProps";
import {
  COLOR_THEMES,
  SHADOW_OPTIONS,
  BG_MODES,
  GRADIENT_DIRS,
  LIGHT_BG_THEMES,
  DARK_BG_THEMES,
  LIGHT_GRADIENT_THEMES,
  DARK_GRADIENT_THEMES,
} from "./themeOptions";

export function ColorsFields({ settings, set }: DashboardFieldsProps) {
  const { t } = useI18n();
  const shadowLabel = useCallback((v: string) => t(`studio.dashboard.shadow.${v}`), [t]);
  const bgModeLabel = useCallback((v: string) => t(`studio.dashboard.bgMode.${v}`), [t]);
  const bgThemeLabel = useCallback((v: string) => t(`studio.dashboard.bgTheme.${v}`), [t]);
  const gradientThemeLabel = useCallback(
    (v: string) => t(`studio.dashboard.gradientTheme.${v}`),
    [t],
  );
  return (
    <>
      {/* Primary Color Theme */}
      <div className="space-y-1.5">
        <Label className="text-[10px] font-medium uppercase tracking-wider text-nx-ink-3">
          {t("studio.dashboard.colorTheme")}
        </Label>
        <div className="flex flex-wrap gap-1.5">
          {COLOR_THEMES.map((c) => (
            <ColorSwatch
              key={c.value}
              value={c.value}
              color={c.color}
              selected={settings.colorTheme === c.value}
              onSelect={(v) => set("colorTheme", v)}
            />
          ))}
        </div>
      </div>

      {/* Secondary Color Theme */}
      <div className="space-y-1.5">
        <Label className="text-[10px] font-medium uppercase tracking-wider text-nx-ink-3">
          {t("studio.dashboard.secondaryColor")}
        </Label>
        <div className="flex flex-wrap gap-1.5">
          {COLOR_THEMES.map((c) => (
            <ColorSwatch
              key={c.value}
              value={c.value}
              color={c.color}
              selected={settings.secondaryColorTheme === c.value}
              onSelect={(v) => set("secondaryColorTheme", v)}
            />
          ))}
        </div>
      </div>

      {/* Shadow Intensity */}
      <div className="space-y-1">
        <Label className="text-[10px] font-medium uppercase tracking-wider text-nx-ink-3">
          {t("studio.dashboard.shadowIntensity")}
        </Label>
        <OptionGrid
          options={SHADOW_OPTIONS}
          selected={settings.shadowIntensity}
          onSelect={(v) => set("shadowIntensity", v)}
          cols={4}
          labelFn={shadowLabel}
        />
      </div>

      {/* Background Mode */}
      <div className="space-y-1">
        <Label className="text-[10px] font-medium uppercase tracking-wider text-nx-ink-3">
          {t("studio.dashboard.backgroundMode")}
        </Label>
        <OptionGrid
          options={BG_MODES}
          selected={settings.backgroundMode}
          onSelect={(v) => set("backgroundMode", v)}
          cols={3}
          labelFn={bgModeLabel}
        />
      </div>

      {/* Gradient controls (shown when gradient mode) */}
      {settings.backgroundMode === "gradient" && (
        <div className="space-y-2 rounded-nx-md border border-[color:color-mix(in_srgb,var(--nx-line)_30%,transparent)] bg-[color:color-mix(in_srgb,var(--nx-raised)_20%,transparent)] p-2">
          <Label className="text-[9px] font-medium uppercase text-nx-ink-3">
            {t("studio.dashboard.gradientDirection")}
          </Label>
          <div className="grid grid-cols-4 gap-1">
            {GRADIENT_DIRS.map((dir) => (
              <Button
                key={dir}
                type="button"
                variant="ghost"
                onClick={() => set("gradientDirection", dir)}
                className={cn(
                  "h-auto rounded-nx-sm border px-1.5 py-1 text-[9px] font-normal transition-[color,background-color,border-color] duration-nx-micro ease-nx-enter motion-reduce:transition-none",
                  settings.gradientDirection === dir
                    ? "border-nx-accent bg-nx-accent-wash text-nx-accent hover:bg-nx-accent-wash hover:text-nx-accent"
                    : "border-[color:color-mix(in_srgb,var(--nx-line)_30%,transparent)] text-nx-ink-3 hover:border-[color:color-mix(in_srgb,var(--nx-accent)_30%,transparent)]",
                )}
              >
                {dir}
              </Button>
            ))}
          </div>
          <HexInput
            label={t("studio.dashboard.gradientStart")}
            value={settings.gradientStartColor}
            onChange={(v) => set("gradientStartColor", v)}
          />
          <HexInput
            label={t("studio.dashboard.gradientEnd")}
            value={settings.gradientEndColor}
            onChange={(v) => set("gradientEndColor", v)}
          />

          {/* Light Gradient Theme */}
          <div className="space-y-1 pt-1">
            <Label className="text-[9px] font-medium uppercase text-nx-ink-3">
              {t("studio.dashboard.lightGradientTheme")}
            </Label>
            <div className="scrollbar-thin grid max-h-[120px] grid-cols-3 gap-1 overflow-y-auto pe-1">
              {LIGHT_GRADIENT_THEMES.map((gt) => (
                <Button
                  key={gt}
                  type="button"
                  variant="ghost"
                  onClick={() => set("lightGradientTheme", gt)}
                  className={cn(
                    "h-auto min-w-0 justify-center truncate rounded-nx-sm border px-1.5 py-1 text-[9px] font-medium transition-[color,background-color,border-color] duration-nx-micro ease-nx-enter motion-reduce:transition-none",
                    settings.lightGradientTheme === gt
                      ? "border-nx-accent bg-nx-accent-wash text-nx-accent hover:bg-nx-accent-wash hover:text-nx-accent"
                      : "border-[color:color-mix(in_srgb,var(--nx-line)_50%,transparent)] text-nx-ink-3 hover:border-[color:color-mix(in_srgb,var(--nx-accent)_30%,transparent)]",
                  )}
                >
                  {gradientThemeLabel(gt)}
                </Button>
              ))}
            </div>
          </div>

          {/* Dark Gradient Theme */}
          <div className="space-y-1">
            <Label className="text-[9px] font-medium uppercase text-nx-ink-3">
              {t("studio.dashboard.darkGradientTheme")}
            </Label>
            <div className="scrollbar-thin grid max-h-[120px] grid-cols-3 gap-1 overflow-y-auto pe-1">
              {DARK_GRADIENT_THEMES.map((gt) => (
                <Button
                  key={gt}
                  type="button"
                  variant="ghost"
                  onClick={() => set("darkGradientTheme", gt)}
                  className={cn(
                    "h-auto min-w-0 justify-center truncate rounded-nx-sm border px-1.5 py-1 text-[9px] font-medium transition-[color,background-color,border-color] duration-nx-micro ease-nx-enter motion-reduce:transition-none",
                    settings.darkGradientTheme === gt
                      ? "border-nx-accent bg-nx-accent-wash text-nx-accent hover:bg-nx-accent-wash hover:text-nx-accent"
                      : "border-[color:color-mix(in_srgb,var(--nx-line)_50%,transparent)] text-nx-ink-3 hover:border-[color:color-mix(in_srgb,var(--nx-accent)_30%,transparent)]",
                  )}
                >
                  {gradientThemeLabel(gt)}
                </Button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Preset background themes (shown when preset mode) */}
      {settings.backgroundMode === "preset" && (
        <div className="space-y-2 rounded-nx-md border border-[color:color-mix(in_srgb,var(--nx-line)_30%,transparent)] bg-[color:color-mix(in_srgb,var(--nx-raised)_20%,transparent)] p-2">
          {/* Light Background Theme */}
          <div className="space-y-1">
            <Label className="text-[9px] font-medium uppercase text-nx-ink-3">
              {t("studio.dashboard.lightBgTheme")}
            </Label>
            <div className="scrollbar-thin grid max-h-[120px] grid-cols-3 gap-1 overflow-y-auto pe-1">
              {LIGHT_BG_THEMES.map((bg) => (
                <Button
                  key={bg}
                  type="button"
                  variant="ghost"
                  onClick={() => set("lightBackgroundTheme", bg)}
                  className={cn(
                    "h-auto min-w-0 justify-center truncate rounded-nx-sm border px-1.5 py-1 text-[9px] font-medium transition-[color,background-color,border-color] duration-nx-micro ease-nx-enter motion-reduce:transition-none",
                    settings.lightBackgroundTheme === bg
                      ? "border-nx-accent bg-nx-accent-wash text-nx-accent hover:bg-nx-accent-wash hover:text-nx-accent"
                      : "border-[color:color-mix(in_srgb,var(--nx-line)_50%,transparent)] text-nx-ink-3 hover:border-[color:color-mix(in_srgb,var(--nx-accent)_30%,transparent)]",
                  )}
                >
                  {bgThemeLabel(bg)}
                </Button>
              ))}
            </div>
          </div>

          {/* Dark Background Theme */}
          <div className="space-y-1">
            <Label className="text-[9px] font-medium uppercase text-nx-ink-3">
              {t("studio.dashboard.darkBgTheme")}
            </Label>
            <div className="scrollbar-thin grid max-h-[120px] grid-cols-3 gap-1 overflow-y-auto pe-1">
              {DARK_BG_THEMES.map((bg) => (
                <Button
                  key={bg}
                  type="button"
                  variant="ghost"
                  onClick={() => set("darkBackgroundTheme", bg)}
                  className={cn(
                    "h-auto min-w-0 justify-center truncate rounded-nx-sm border px-1.5 py-1 text-[9px] font-medium transition-[color,background-color,border-color] duration-nx-micro ease-nx-enter motion-reduce:transition-none",
                    settings.darkBackgroundTheme === bg
                      ? "border-nx-accent bg-nx-accent-wash text-nx-accent hover:bg-nx-accent-wash hover:text-nx-accent"
                      : "border-[color:color-mix(in_srgb,var(--nx-line)_50%,transparent)] text-nx-ink-3 hover:border-[color:color-mix(in_srgb,var(--nx-accent)_30%,transparent)]",
                  )}
                >
                  {bgThemeLabel(bg)}
                </Button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Custom color controls (shown when custom mode) */}
      {settings.backgroundMode === "custom" && (
        <div className="space-y-2 rounded-nx-md border border-[color:color-mix(in_srgb,var(--nx-line)_30%,transparent)] bg-[color:color-mix(in_srgb,var(--nx-raised)_20%,transparent)] p-2">
          <HexInput
            label={t("studio.dashboard.customPrimary")}
            value={settings.customPrimaryColor}
            onChange={(v) => set("customPrimaryColor", v)}
          />
          <HexInput
            label={t("studio.dashboard.customSecondary")}
            value={settings.customSecondaryColor}
            onChange={(v) => set("customSecondaryColor", v)}
          />
          <HexInput
            label={t("studio.dashboard.customLightBg")}
            value={settings.customLightBgColor}
            onChange={(v) => set("customLightBgColor", v)}
          />
          <HexInput
            label={t("studio.dashboard.customDarkBg")}
            value={settings.customDarkBgColor}
            onChange={(v) => set("customDarkBgColor", v)}
          />
        </div>
      )}

      {/* Active Palette (open-ended palette ID) */}
      <div className="space-y-1">
        <Label className="text-[10px] font-medium uppercase tracking-wider text-nx-ink-3">
          {t("studio.dashboard.activePalette")}
        </Label>
        <Input
          value={settings.activePalette}
          onChange={(e) => set("activePalette", e.target.value)}
          className="h-7 text-[10px]"
          placeholder={t("studio.dashboard.activePalettePlaceholder")}
        />
      </div>
    </>
  );
}
