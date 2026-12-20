import { Label } from "@core/ui/label";
import { Lock } from "lucide-react";
import { useI18n } from "@core/providers/i18n-provider";

export function OverridesFields() {
  const { t } = useI18n();

  return (
    <>
      <div className="flex items-start gap-2 rounded-nx-md border border-warning/20 bg-warning/5 p-2.5">
        <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-warning" />
        <p className="text-[10px] leading-relaxed text-warning">
          {t("studio.dashboard.overrideInfo")}
        </p>
      </div>
      <div className="space-y-1 pt-1">
        <Label className="text-[10px] font-medium uppercase tracking-wider text-nx-ink-3">
          {t("studio.dashboard.allowOverride")}
        </Label>
        <p className="text-[9px] leading-relaxed text-nx-ink-3">
          {t("studio.dashboard.allowOverrideDesc")}
        </p>
      </div>
      <div className="space-y-1">
        <Label className="text-[10px] font-medium uppercase tracking-wider text-nx-ink-3">
          {t("studio.dashboard.overridePaths")}
        </Label>
        <p className="text-[9px] leading-relaxed text-nx-ink-3">
          {t("studio.dashboard.overridePathsDesc")}
        </p>
      </div>
    </>
  );
}
