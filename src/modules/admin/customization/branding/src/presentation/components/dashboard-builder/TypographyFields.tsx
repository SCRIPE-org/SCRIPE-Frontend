import { useCallback } from "react";
import { Label } from "@core/ui/label";
import { useI18n } from "@core/providers/i18n-provider";
import { OptionGrid, ToggleRow } from "./DashboardControls";
import type { DashboardFieldsProps } from "./DashboardFieldsProps";

const FONT_SIZES = ["xs", "small", "medium", "default", "large", "xl"] as const;
const BORDER_RADII = ["none", "small", "default", "large", "full"] as const;
const SPACING_SIZES = ["compact", "default", "comfortable", "spacious"] as const;
export function TypographyFields({ settings, set }: DashboardFieldsProps) {
  const { t } = useI18n();
  const fontSizeLabel = useCallback((v: string) => t(`studio.dashboard.fontSizes.${v}`), [t]);
  const radiusLabel = useCallback((v: string) => t(`studio.dashboard.radii.${v}`), [t]);
  const spacingLabel = useCallback((v: string) => t(`studio.dashboard.spacing.${v}`), [t]);
  return (
    <>
      <div className="space-y-1">
        <Label className="text-[10px] font-medium uppercase tracking-wider text-nx-ink-3">
          {t("studio.dashboard.fontSize")}
        </Label>
        <OptionGrid
          options={FONT_SIZES}
          selected={settings.fontSize}
          onSelect={(v) => set("fontSize", v)}
          cols={3}
          labelFn={fontSizeLabel}
        />
      </div>
      <div className="space-y-1">
        <Label className="text-[10px] font-medium uppercase tracking-wider text-nx-ink-3">
          {t("studio.dashboard.borderRadius")}
        </Label>
        <OptionGrid
          options={BORDER_RADII}
          selected={settings.borderRadius}
          onSelect={(v) => set("borderRadius", v)}
          cols={3}
          labelFn={radiusLabel}
        />
      </div>
      <div className="space-y-1">
        <Label className="text-[10px] font-medium uppercase tracking-wider text-nx-ink-3">
          {t("studio.dashboard.spacingSize")}
        </Label>
        <OptionGrid
          options={SPACING_SIZES}
          selected={settings.spacingSize}
          onSelect={(v) => set("spacingSize", v)}
          cols={2}
          labelFn={spacingLabel}
        />
      </div>
      <ToggleRow
        label={t("studio.dashboard.compactMode")}
        checked={settings.compactMode}
        onChange={(v) => set("compactMode", v)}
      />
    </>
  );
}
