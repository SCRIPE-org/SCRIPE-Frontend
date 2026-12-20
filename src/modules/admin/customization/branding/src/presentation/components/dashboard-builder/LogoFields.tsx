import { useCallback } from "react";
import { Label } from "@core/ui/label";
import { Input } from "@core/ui/input";
import { useI18n } from "@core/providers/i18n-provider";
import { OptionGrid, ToggleRow } from "./DashboardControls";
import type { DashboardFieldsProps } from "./DashboardFieldsProps";

const LOGO_TYPES = ["sparkles", "shield", "image", "custom"] as const;
const LOGO_ANIMATIONS = ["none", "spin", "pulse", "fancy"] as const;
const LOGO_SIZES = ["xs", "sm", "md", "lg", "xl"] as const;
export function LogoFields({ settings, set }: DashboardFieldsProps) {
  const { t } = useI18n();
  const logoTypeLabel = useCallback((v: string) => t(`studio.dashboard.logoTypes.${v}`), [t]);
  const logoAnimLabel = useCallback((v: string) => t(`studio.dashboard.logoAnimations.${v}`), [t]);
  const logoSizeLabel = useCallback((v: string) => t(`studio.dashboard.logoSizes.${v}`), [t]);
  return (
    <>
      <div className="space-y-1">
        <Label className="text-[10px] font-medium uppercase tracking-wider text-nx-ink-3">
          {t("studio.dashboard.logoType")}
        </Label>
        <OptionGrid
          options={LOGO_TYPES}
          selected={settings.logoType}
          onSelect={(v) => set("logoType", v)}
          cols={2}
          labelFn={logoTypeLabel}
        />
      </div>
      <div className="space-y-1">
        <Label className="text-[10px] font-medium uppercase tracking-wider text-nx-ink-3">
          {t("studio.dashboard.logoAnimation")}
        </Label>
        <OptionGrid
          options={LOGO_ANIMATIONS}
          selected={settings.logoAnimation}
          onSelect={(v) => set("logoAnimation", v)}
          cols={2}
          labelFn={logoAnimLabel}
        />
      </div>
      <div className="space-y-1">
        <Label className="text-[10px] font-medium uppercase tracking-wider text-nx-ink-3">
          {t("studio.dashboard.logoSize")}
        </Label>
        <OptionGrid
          options={LOGO_SIZES}
          selected={settings.logoSize}
          onSelect={(v) => set("logoSize", v)}
          cols={5}
          labelFn={logoSizeLabel}
        />
      </div>
      <div className="space-y-1">
        <Label className="text-[10px] font-medium text-nx-ink">
          {t("studio.dashboard.logoText")}
        </Label>
        <Input
          value={settings.logoText}
          onChange={(e) => set("logoText", e.target.value)}
          className="h-7 text-[10px]"
          placeholder={t("studio.dashboard.logoTextPlaceholder")}
          maxLength={50}
        />
      </div>
      <ToggleRow
        label={t("studio.dashboard.showLogo")}
        checked={settings.showLogo}
        onChange={(v) => set("showLogo", v)}
      />
    </>
  );
}
