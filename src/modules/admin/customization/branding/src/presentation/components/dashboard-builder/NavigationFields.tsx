import { useCallback } from "react";
import { Label } from "@core/ui/label";
import { useI18n } from "@core/providers/i18n-provider";
import { OptionGrid, ToggleRow } from "./DashboardControls";
import type { DashboardFieldsProps } from "./DashboardFieldsProps";

const NAV_STYLES = ["default", "pills", "underline", "sidebar"] as const;
const ICON_STYLES = ["outline", "filled", "duotone", "minimal"] as const;
export function NavigationFields({ settings, set }: DashboardFieldsProps) {
  const { t } = useI18n();
  const navStyleLabel = useCallback((v: string) => t(`studio.dashboard.navStyles.${v}`), [t]);
  const iconStyleLabel = useCallback((v: string) => t(`studio.dashboard.iconStyles.${v}`), [t]);
  return (
    <>
      <div className="space-y-1">
        <Label className="text-[10px] font-medium uppercase tracking-wider text-nx-ink-3">
          {t("studio.dashboard.navigationStyle")}
        </Label>
        <OptionGrid
          options={NAV_STYLES}
          selected={settings.navigationStyle}
          onSelect={(v) => set("navigationStyle", v)}
          cols={2}
          labelFn={navStyleLabel}
        />
      </div>
      <div className="space-y-1">
        <Label className="text-[10px] font-medium uppercase tracking-wider text-nx-ink-3">
          {t("studio.dashboard.iconStyle")}
        </Label>
        <OptionGrid
          options={ICON_STYLES}
          selected={settings.iconStyle}
          onSelect={(v) => set("iconStyle", v)}
          cols={2}
          labelFn={iconStyleLabel}
        />
      </div>
      <ToggleRow
        label={t("studio.dashboard.showUserAvatar")}
        checked={settings.showUserAvatar}
        onChange={(v) => set("showUserAvatar", v)}
      />
      <ToggleRow
        label={t("studio.dashboard.showNotifications")}
        checked={settings.showNotifications}
        onChange={(v) => set("showNotifications", v)}
      />
      <ToggleRow
        label={t("studio.dashboard.stickyHeader")}
        checked={settings.stickyHeader}
        onChange={(v) => set("stickyHeader", v)}
      />
      <ToggleRow
        label={t("studio.dashboard.showFooter")}
        checked={settings.showFooter}
        onChange={(v) => set("showFooter", v)}
      />
      <ToggleRow
        label={t("studio.dashboard.autoSave")}
        checked={settings.autoSave}
        onChange={(v) => set("autoSave", v)}
      />
      <ToggleRow
        label={t("studio.dashboard.highContrast")}
        checked={settings.highContrast}
        onChange={(v) => set("highContrast", v)}
      />
      <ToggleRow
        label={t("studio.dashboard.showDetailPanel")}
        checked={settings.showDetailPanel}
        onChange={(v) => set("showDetailPanel", v)}
      />
    </>
  );
}
