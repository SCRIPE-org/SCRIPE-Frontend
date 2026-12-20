import { useCallback } from "react";
import { cn } from "@/core/common/utils";
import { Button } from "@core/ui/button";
import { Label } from "@core/ui/label";
import { useI18n } from "@core/providers/i18n-provider";
import { OptionGrid, ToggleRow } from "./DashboardControls";
import type { DashboardFieldsProps } from "./DashboardFieldsProps";

const LAYOUT_TEMPLATES = [
  "modern",
  "minimal",
  "classic",
  "compact",
  "floating",
  "elegant",
  "navigation",
  "tabbed",
  "dual",
  "command",
  "stacked",
  "hud",
  "dock",
  "executive",
  "magazine",
  "spotlight",
  "glassmorphism",
  "galaxy",
  "neon",
  "retro",
  "aurora",
  "rail",
  "newspaper",
  "cinema",
  "vault",
  "bottombar",
  "megamenu",
  "breadcrumb",
  "ribbon",
  "treeview",
  "overlay",
  "hub",
  "wizard",
  "shelf",
  "collapseheader",
  "splitpane",
  "inbox",
  "dualheader",
  "topside",
  "focus",
  "multipanel",
  "kanban",
  "bento",
  "chat",
  "map",
  "feed",
  "calendar",
  "crm",
  "terminal",
] as const;
const SIDEBAR_STYLES = ["default", "compact", "floating", "minimal"] as const;
const HEADER_STYLES = ["default", "compact", "elevated", "transparent"] as const;
export function LayoutFields({ settings, set }: DashboardFieldsProps) {
  const { t } = useI18n();
  const sidebarStyleLabel = useCallback((v: string) => t(`studio.dashboard.styles.${v}`), [t]);
  const headerStyleLabel = useCallback((v: string) => t(`studio.dashboard.styles.${v}`), [t]);
  const sidebarPosLabel = useCallback(
    (v: string) => {
      return v === "left"
        ? t("studio.dashboard.sidebarPositionLeft")
        : t("studio.dashboard.sidebarPositionRight");
    },
    [t],
  );
  return (
    <>
      {/* Layout Template Grid */}
      <div className="space-y-1.5">
        <Label className="text-[10px] font-medium uppercase tracking-wider text-nx-ink-3">
          {t("studio.dashboard.layoutTemplate")}
        </Label>
        <div className="scrollbar-thin grid max-h-[180px] grid-cols-3 gap-1 overflow-y-auto pe-1">
          {LAYOUT_TEMPLATES.map((tmpl) => (
            <Button
              key={tmpl}
              type="button"
              variant="ghost"
              onClick={() => set("layoutTemplate", tmpl)}
              className={cn(
                "h-auto min-w-0 justify-center truncate rounded-nx-sm border px-1.5 py-1 text-[9px] font-medium transition-[color,background-color,border-color] duration-nx-micro ease-nx-enter motion-reduce:transition-none",
                settings.layoutTemplate === tmpl
                  ? "border-nx-accent bg-nx-accent-wash text-nx-accent hover:bg-nx-accent-wash hover:text-nx-accent"
                  : "border-[color:color-mix(in_srgb,var(--nx-line)_50%,transparent)] text-nx-ink-3 hover:border-[color:color-mix(in_srgb,var(--nx-accent)_30%,transparent)]",
              )}
            >
              {tmpl}
            </Button>
          ))}
        </div>
      </div>

      {/* Sidebar Position */}
      <div className="space-y-1">
        <Label className="text-[10px] font-medium uppercase tracking-wider text-nx-ink-3">
          {t("studio.dashboard.sidebarPosition")}
        </Label>
        <OptionGrid
          options={["left", "right"] as const}
          selected={settings.sidebarPosition}
          onSelect={(v) => set("sidebarPosition", v)}
          cols={2}
          labelFn={sidebarPosLabel}
        />
      </div>

      {/* Sidebar & Header Style */}
      <div className="space-y-1">
        <Label className="text-[10px] font-medium uppercase tracking-wider text-nx-ink-3">
          {t("studio.dashboard.sidebarStyle")}
        </Label>
        <OptionGrid
          options={SIDEBAR_STYLES}
          selected={settings.sidebarStyle}
          onSelect={(v) => set("sidebarStyle", v)}
          cols={2}
          labelFn={sidebarStyleLabel}
        />
      </div>
      <div className="space-y-1">
        <Label className="text-[10px] font-medium uppercase tracking-wider text-nx-ink-3">
          {t("studio.dashboard.headerStyle")}
        </Label>
        <OptionGrid
          options={HEADER_STYLES}
          selected={settings.headerStyle}
          onSelect={(v) => set("headerStyle", v)}
          cols={2}
          labelFn={headerStyleLabel}
        />
      </div>

      {/* Toggles */}
      <ToggleRow
        label={t("studio.dashboard.collapsibleSidebar")}
        checked={settings.collapsibleSidebar}
        onChange={(v) => set("collapsibleSidebar", v)}
      />
      <ToggleRow
        label={t("studio.dashboard.showBreadcrumbs")}
        checked={settings.showBreadcrumbs}
        onChange={(v) => set("showBreadcrumbs", v)}
      />
    </>
  );
}
