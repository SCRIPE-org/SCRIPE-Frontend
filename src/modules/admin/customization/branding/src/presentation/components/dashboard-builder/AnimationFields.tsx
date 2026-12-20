import { useCallback } from "react";
import { Label } from "@core/ui/label";
import { useI18n } from "@core/providers/i18n-provider";
import { OptionGrid, ToggleRow } from "./DashboardControls";
import type { DashboardFieldsProps } from "./DashboardFieldsProps";

const ANIMATION_LEVELS = ["none", "minimal", "moderate", "high"] as const;
// Only two real looks exist per the design bar (§5.3: hover = colour + hairline,
// nothing lifts) — "elevate" is the stored on-value so existing tenant settings
// (any of the old seven values) keep resolving without a migration; this picker
// only ever writes "none" or "elevate" going forward. Intensity is gone outright:
// both hover-class helpers in core/common/utils.ts ignore it now.
const HOVER_EFFECTS = ["none", "elevate"] as const;
const CARD_STYLES = ["default", "glass", "solid", "bordered", "elevated"] as const;
export function AnimationFields({ settings, set }: DashboardFieldsProps) {
  const { t } = useI18n();
  const cardLabel = useCallback((v: string) => t(`studio.dashboard.card.${v}`), [t]);
  const animationLabel = useCallback((v: string) => t(`studio.dashboard.animation.${v}`), [t]);
  const hoverLabel = useCallback((v: string) => t(`studio.dashboard.hover.${v}`), [t]);
  return (
    <>
      <div className="space-y-1">
        <Label className="text-[10px] font-medium uppercase tracking-wider text-nx-ink-3">
          {t("studio.dashboard.cardStyle")}
        </Label>
        <OptionGrid
          options={CARD_STYLES}
          selected={settings.cardStyle}
          onSelect={(v) => set("cardStyle", v)}
          cols={3}
          labelFn={cardLabel}
        />
      </div>
      <div className="space-y-1">
        <Label className="text-[10px] font-medium uppercase tracking-wider text-nx-ink-3">
          {t("studio.dashboard.animationLevel")}
        </Label>
        <OptionGrid
          options={ANIMATION_LEVELS}
          selected={settings.animationLevel}
          onSelect={(v) => set("animationLevel", v)}
          cols={2}
          labelFn={animationLabel}
        />
      </div>
      <div className="space-y-1">
        <Label className="text-[10px] font-medium uppercase tracking-wider text-nx-ink-3">
          {t("studio.dashboard.hoverEffect")}
        </Label>
        <OptionGrid
          options={HOVER_EFFECTS}
          selected={settings.hoverEffectType}
          onSelect={(v) => set("hoverEffectType", v)}
          cols={2}
          labelFn={hoverLabel}
        />
      </div>
      <ToggleRow
        label={t("studio.dashboard.reducedMotion")}
        checked={settings.reducedMotion}
        onChange={(v) => set("reducedMotion", v)}
      />
    </>
  );
}
