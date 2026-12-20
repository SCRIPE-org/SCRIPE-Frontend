import { useCallback } from "react";
import { Label } from "@core/ui/label";
import { Slider } from "@core/ui/slider";
import { useI18n } from "@core/providers/i18n-provider";
import { OptionGrid, ToggleRow } from "./DashboardControls";
import type { DashboardFieldsProps } from "./DashboardFieldsProps";

const TOAST_STYLES = [
  "classic",
  "neon",
  "glassmorphism",
  "neumorphism",
  "aurora",
  "cosmic",
  "minimal",
  "modern",
  "gradient",
  "outlined",
] as const;
export function ToastFields({ settings, set }: DashboardFieldsProps) {
  const { t } = useI18n();
  const toastStyleLabel = useCallback((v: string) => t(`studio.dashboard.toastStyles.${v}`), [t]);
  return (
    <>
      <div className="space-y-1">
        <Label className="text-[10px] font-medium uppercase tracking-wider text-nx-ink-3">
          {t("studio.dashboard.toastStyle")}
        </Label>
        <OptionGrid
          options={TOAST_STYLES}
          selected={settings.toastStyle}
          onSelect={(v) => set("toastStyle", v)}
          cols={2}
          labelFn={toastStyleLabel}
        />
      </div>
      <ToggleRow
        label={t("studio.dashboard.showToastIcons")}
        checked={settings.showToastIcons}
        onChange={(v) => set("showToastIcons", v)}
      />
      <div className="space-y-1">
        <div className="flex items-center justify-between">
          <Label className="text-[10px] font-medium uppercase tracking-wider text-nx-ink-3">
            {t("studio.dashboard.toastDuration")}
          </Label>
          <span className="text-[9px] tabular-nums text-nx-ink-3">{settings.toastDuration}ms</span>
        </div>
        <Slider
          value={[settings.toastDuration]}
          onValueChange={([v]) => set("toastDuration", v)}
          min={1000}
          max={10000}
          step={500}
          className="w-full"
        />
      </div>
    </>
  );
}
