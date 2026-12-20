import { useCallback, useMemo } from "react";
import { cn } from "@/core/common/utils";
import { Button } from "@core/ui/button";
import { Label } from "@core/ui/label";
import { useI18n } from "@core/providers/i18n-provider";
import type { DashboardFieldsProps } from "./DashboardFieldsProps";
import { COMPONENT_STYLES } from "./componentStyles";

export function ComponentStylesFields({ settings, set }: DashboardFieldsProps) {
  const { t } = useI18n();
  const componentStyleLabel = useCallback((v: string) => t(`studio.dashboard.styles.${v}`), [t]);

  // Localized component style items (memoized so the list rebuilds on language change)
  const componentStyles = useMemo(
    () =>
      COMPONENT_STYLES.map((cs) => ({
        ...cs,
        label: t(`studio.dashboard.component.${cs.localeKey}`),
      })),
    [t],
  );

  // Localized "N styles" text
  const nStylesLabel = useCallback(
    (count: number) => {
      const tpl = t("studio.dashboard.nStyles");
      return tpl ? tpl.replace("{{count}}", String(count)) : `${count} styles`;
    },
    [t],
  );
  return (
    <>
      {componentStyles.map((cs) => (
        <div key={cs.key} className="space-y-1">
          <div className="flex items-center justify-between">
            <Label className="text-[10px] font-medium text-nx-ink">{cs.label}</Label>
            <span className="text-[8px] text-[color:color-mix(in_srgb,var(--nx-ink-3)_50%,transparent)]">
              {nStylesLabel(cs.options.length)}
            </span>
          </div>
          <div className="scrollbar-thin grid max-h-[100px] grid-cols-3 gap-1 overflow-y-auto pe-1">
            {cs.options.map((opt) => (
              <Button
                key={opt}
                type="button"
                variant="ghost"
                onClick={() => set(cs.key, opt)}
                className={cn(
                  "h-auto min-w-0 justify-center truncate rounded-nx-sm border px-1.5 py-1 text-[9px] font-medium transition-[color,background-color,border-color] duration-nx-micro ease-nx-enter motion-reduce:transition-none",
                  settings[cs.key] === opt
                    ? "border-nx-accent bg-nx-accent-wash text-nx-accent hover:bg-nx-accent-wash hover:text-nx-accent"
                    : "border-[color:color-mix(in_srgb,var(--nx-line)_50%,transparent)] text-nx-ink-3 hover:border-[color:color-mix(in_srgb,var(--nx-accent)_30%,transparent)] hover:bg-nx-hover",
                )}
              >
                {componentStyleLabel(opt)}
              </Button>
            ))}
          </div>
        </div>
      ))}
    </>
  );
}
