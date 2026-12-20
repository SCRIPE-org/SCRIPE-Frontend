import { cn } from "@/core/common/utils";
import { Button } from "@core/ui/button";
import { useI18n } from "@core/providers/i18n-provider";
import type { DashboardThemeSettings } from "../../../domain/entities/StudioDraft";
import { DASHBOARD_PRESETS } from "./dashboardPresets";

export function PresetsFields({
  onUpdate,
}: {
  onUpdate: (updates: Partial<DashboardThemeSettings>) => void;
}) {
  const { t } = useI18n();

  return (
    <>
      <div className="grid grid-cols-2 gap-1.5">
        {DASHBOARD_PRESETS.map((preset) => (
          <Button
            key={preset.id}
            type="button"
            variant="ghost"
            onClick={() => onUpdate(preset.settings)}
            className={cn(
              "group relative flex h-auto flex-col items-start justify-start gap-1 whitespace-normal rounded-nx-md border p-2.5 text-start font-normal transition-[border-color,box-shadow] duration-nx-micro ease-nx-enter hover:bg-transparent motion-reduce:transition-none",
              "border-[color:color-mix(in_srgb,var(--nx-line)_50%,transparent)] hover:border-[color:color-mix(in_srgb,var(--nx-accent)_40%,transparent)] hover:shadow-nx-sm",
            )}
          >
            {/* Accent bar */}
            <div
              className="absolute inset-x-0 top-0 h-1 rounded-t-nx-md transition-opacity duration-nx-micro ease-nx-enter group-hover:opacity-100 motion-reduce:transition-none"
              style={{
                background: preset.accentEnd
                  ? `linear-gradient(to right, ${preset.accent}, ${preset.accentEnd})`
                  : preset.accent,
                opacity: 0.7,
              }}
            />
            <div className="flex items-center gap-1.5 pt-0.5">
              <span className="text-sm" aria-hidden="true">
                {preset.icon}
              </span>
              <span className="text-[10px] font-semibold text-nx-ink">
                {t(`studio.dashboard.preset.${preset.localeKey}`)}
              </span>
            </div>
            <span className="text-[9px] leading-tight text-[color:color-mix(in_srgb,var(--nx-ink-3)_70%,transparent)]">
              {t(`studio.dashboard.presetDesc.${preset.localeKey}`)}
            </span>
          </Button>
        ))}
      </div>
    </>
  );
}
