import { useCallback } from "react";
import { cn } from "@/core/common/utils";
import { Button } from "@core/ui/button";
import { Label } from "@core/ui/label";
import { useI18n } from "@core/providers/i18n-provider";
import type { DashboardFieldsProps } from "./DashboardFieldsProps";

const CHECKBOX_STYLES = [
  "default",
  "modern",
  "glass",
  "neon",
  "gradient",
  "neumorphism",
  "cyberpunk",
  "luxury",
  "aurora",
  "cosmic",
  "minimal",
  "elegant",
  "organic",
  "retro",
  "matrix",
  "diamond",
  "liquid",
  "crystal",
  "plasma",
  "quantum",
  "holographic",
  "stellar",
  "vortex",
  "phoenix",
] as const;
const RADIO_STYLES = [
  "default",
  "modern",
  "glass",
  "neon",
  "gradient",
  "neumorphism",
  "cyberpunk",
  "luxury",
  "aurora",
  "cosmic",
  "minimal",
  "elegant",
  "organic",
  "retro",
  "matrix",
  "diamond",
  "liquid",
  "crystal",
  "plasma",
  "quantum",
  "holographic",
  "stellar",
  "vortex",
  "phoenix",
] as const;
export function SelectionControlsFields({ settings, set }: DashboardFieldsProps) {
  const { t } = useI18n();
  const componentStyleLabel = useCallback((v: string) => t(`studio.dashboard.styles.${v}`), [t]);
  return (
    <>
      <div className="space-y-1">
        <Label className="text-[10px] font-medium text-nx-ink">
          {t("studio.dashboard.checkboxStyle")}
        </Label>
        <div className="scrollbar-thin grid max-h-[120px] grid-cols-3 gap-1 overflow-y-auto pe-1">
          {CHECKBOX_STYLES.map((opt) => (
            <Button
              key={opt}
              type="button"
              variant="ghost"
              onClick={() => set("checkboxStyle", opt)}
              className={cn(
                "h-auto min-w-0 justify-center truncate rounded-nx-sm border px-1.5 py-1 text-[9px] font-medium transition-[color,background-color,border-color] duration-nx-micro ease-nx-enter motion-reduce:transition-none",
                settings.checkboxStyle === opt
                  ? "border-nx-accent bg-nx-accent-wash text-nx-accent hover:bg-nx-accent-wash hover:text-nx-accent"
                  : "border-[color:color-mix(in_srgb,var(--nx-line)_50%,transparent)] text-nx-ink-3 hover:border-[color:color-mix(in_srgb,var(--nx-accent)_30%,transparent)] hover:bg-nx-hover",
              )}
            >
              {componentStyleLabel(opt)}
            </Button>
          ))}
        </div>
      </div>
      <div className="space-y-1">
        <Label className="text-[10px] font-medium text-nx-ink">
          {t("studio.dashboard.radioStyle")}
        </Label>
        <div className="scrollbar-thin grid max-h-[120px] grid-cols-3 gap-1 overflow-y-auto pe-1">
          {RADIO_STYLES.map((opt) => (
            <Button
              key={opt}
              type="button"
              variant="ghost"
              onClick={() => set("radioStyle", opt)}
              className={cn(
                "h-auto min-w-0 justify-center truncate rounded-nx-sm border px-1.5 py-1 text-[9px] font-medium transition-[color,background-color,border-color] duration-nx-micro ease-nx-enter motion-reduce:transition-none",
                settings.radioStyle === opt
                  ? "border-nx-accent bg-nx-accent-wash text-nx-accent hover:bg-nx-accent-wash hover:text-nx-accent"
                  : "border-[color:color-mix(in_srgb,var(--nx-line)_50%,transparent)] text-nx-ink-3 hover:border-[color:color-mix(in_srgb,var(--nx-accent)_30%,transparent)] hover:bg-nx-hover",
              )}
            >
              {componentStyleLabel(opt)}
            </Button>
          ))}
        </div>
      </div>
    </>
  );
}
