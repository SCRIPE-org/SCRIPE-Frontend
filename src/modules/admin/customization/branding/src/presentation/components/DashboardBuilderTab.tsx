import {
  Layout,
  Palette,
  Type,
  Layers,
  Square,
  Sparkles,
  Navigation,
  Bell as BellIcon,
  Info,
  Paintbrush,
  Eye,
  Wand2,
} from "lucide-react";
import { useI18n } from "@core/providers/i18n-provider";
import type { DashboardThemeSettings } from "../../domain/entities/StudioDraft";
import { DashboardSection } from "./dashboard-builder/DashboardSection";
import { DASHBOARD_PRESETS } from "./dashboard-builder/dashboardPresets";
import { PresetsFields } from "./dashboard-builder/PresetsFields";
import { LayoutFields } from "./dashboard-builder/LayoutFields";
import { ColorsFields } from "./dashboard-builder/ColorsFields";
import { TypographyFields } from "./dashboard-builder/TypographyFields";
import { ComponentStylesFields } from "./dashboard-builder/ComponentStylesFields";
import { SelectionControlsFields } from "./dashboard-builder/SelectionControlsFields";
import { AnimationFields } from "./dashboard-builder/AnimationFields";
import { LogoFields } from "./dashboard-builder/LogoFields";
import { NavigationFields } from "./dashboard-builder/NavigationFields";
import { ToastFields } from "./dashboard-builder/ToastFields";
import { OverridesFields } from "./dashboard-builder/OverridesFields";
interface DashboardBuilderTabProps {
  settings: DashboardThemeSettings;
  onUpdate: (updates: Partial<DashboardThemeSettings>) => void;
}
export function DashboardBuilderTab({ settings, onUpdate }: DashboardBuilderTabProps) {
  const { t } = useI18n();
  const set = <K extends keyof DashboardThemeSettings>(
    key: K,
    value: DashboardThemeSettings[K],
  ) => {
    onUpdate({ [key]: value } as Partial<DashboardThemeSettings>);
  };
  return (
    <div className="space-y-0">
      {/* Info banner */}
      <div className="mb-3 flex items-start gap-2 rounded-nx-md border border-info/20 bg-info/5 p-3">
        <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-info" />
        <p className="text-[10px] leading-relaxed text-info">{t("studio.dashboard.info")}</p>
      </div>
      <DashboardSection
        icon={Wand2}
        title={t("studio.dashboard.section.presets")}
        count={DASHBOARD_PRESETS.length}
      >
        <PresetsFields onUpdate={onUpdate} />
      </DashboardSection>
      <DashboardSection
        icon={Layout}
        title={t("studio.dashboard.section.layout")}
        count={6}
        defaultOpen
      >
        <LayoutFields settings={settings} set={set} />
      </DashboardSection>
      <DashboardSection icon={Palette} title={t("studio.dashboard.section.colors")} count={21}>
        <ColorsFields settings={settings} set={set} />
      </DashboardSection>
      <DashboardSection icon={Type} title={t("studio.dashboard.section.typography")} count={4}>
        <TypographyFields settings={settings} set={set} />
      </DashboardSection>
      <DashboardSection icon={Layers} title={t("studio.dashboard.section.components")} count={14}>
        <ComponentStylesFields settings={settings} set={set} />
      </DashboardSection>
      <DashboardSection icon={Square} title={t("studio.dashboard.section.checkboxRadio")} count={2}>
        <SelectionControlsFields settings={settings} set={set} />
      </DashboardSection>
      <DashboardSection icon={Paintbrush} title={t("studio.dashboard.section.animation")} count={5}>
        <AnimationFields settings={settings} set={set} />
      </DashboardSection>
      <DashboardSection icon={Sparkles} title={t("studio.dashboard.section.logo")} count={5}>
        <LogoFields settings={settings} set={set} />
      </DashboardSection>
      <DashboardSection
        icon={Navigation}
        title={t("studio.dashboard.section.navigation")}
        count={9}
      >
        <NavigationFields settings={settings} set={set} />
      </DashboardSection>
      <DashboardSection icon={BellIcon} title={t("studio.dashboard.section.toast")} count={3}>
        <ToastFields settings={settings} set={set} />
      </DashboardSection>
      <DashboardSection icon={Eye} title={t("studio.dashboard.section.overrides")} count={2}>
        <OverridesFields />
      </DashboardSection>
    </div>
  );
}
