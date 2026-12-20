import {
  CalendarRange,
  Layers,
  Users,
  CheckCircle2,
  Settings as SettingsIcon,
  ExternalLink,
} from "lucide-react";
import { useI18n } from "@core/providers/i18n-provider";
import { Button } from "@core/ui/button";
import { Badge } from "@core/ui/badge";
import { Tabs, TabsList, TabsTrigger } from "@core/ui/tabs";
import { preferredName } from "@modules/academy/shared";
import type { SeasonStatus } from "../../domain/entities/AcademySeason";
import { deriveSeasonCode } from "../viewmodels/useAcademySeasonsViewModel";
import type { SeasonDetails } from "./seasonTypes";
import { SeasonOverview } from "./SeasonOverview";
import { SeasonSettings, type useSeasonEditor } from "./SeasonSettings";

function seasonStatusVariant(status: SeasonStatus | string): "default" | "secondary" | "outline" {
  switch (status) {
    case "Active":
      return "default";
    case "Draft":
      return "secondary";
    default:
      return "outline";
  }
}

export function SeasonBadge({ status }: { status: SeasonStatus | string }) {
  const { t } = useI18n();
  return (
    <Badge variant={seasonStatusVariant(status)}>
      {t(`academySeasons.statuses.${status}`, { defaultValue: String(status) })}
    </Badge>
  );
}
export function SeasonDetail(
  props: SeasonDetails & {
    activeTab: "overview" | "settings";
    editor: ReturnType<typeof useSeasonEditor>;
  },
) {
  const { vm, target, activeTab, handleTabChange, seasonMetrics } = props;
  const { state } = vm;
  const { t, language } = useI18n();
  const lang = language === "ar" ? "ar" : "en";
  const targetCode = deriveSeasonCode(target);
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-nx-line pb-3">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-medium text-nx-accent">
              {t("academySeasons.selectedSeasonLabel")}
            </span>
            <Badge variant="outline" className="font-mono text-[10px]">
              {targetCode}
            </Badge>
          </div>
          <h3 className="mt-0.5 text-lg font-semibold text-nx-ink">
            {preferredName(target.nameEn, target.nameAr, lang)}
          </h3>
        </div>
        <div>
          <SeasonBadge status={target.status} />
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-nx-line pb-2">
        <Tabs
          value={activeTab}
          onValueChange={(value) => {
            if (value === "overview" || value === "settings") {
              handleTabChange(value);
            }
          }}
        >
          <TabsList>
            <TabsTrigger value="overview" className="gap-1.5 text-xs">
              <CalendarRange className="size-3.5" aria-hidden="true" />
              {t("academySeasons.tabs.overview")}
            </TabsTrigger>
            <TabsTrigger value="settings" className="gap-1.5 text-xs">
              <SettingsIcon className="size-3.5" aria-hidden="true" />
              {t("academySeasons.tabs.settings")}
            </TabsTrigger>
          </TabsList>
        </Tabs>

        <div className="flex flex-wrap items-center gap-1.5">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => handleTabChange("offerings")}
            className="h-8 gap-1.5 text-xs"
          >
            <Layers className="size-3.5 text-nx-accent" aria-hidden="true" />
            {t("academySeasons.tabs.offerings")}
            <Badge variant="secondary" className="font-mono text-[10px]">
              {state.metricsLoaded ? seasonMetrics.seasonOfferings.length : "—"}
            </Badge>
            <ExternalLink className="size-3 opacity-60" aria-hidden="true" />
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => handleTabChange("groups")}
            className="h-8 gap-1.5 text-xs"
          >
            <Users className="size-3.5 text-nx-warning-strong" aria-hidden="true" />
            {t("academySeasons.tabs.groups")}
            <Badge variant="secondary" className="font-mono text-[10px]">
              {state.metricsLoaded ? seasonMetrics.seasonGroups.length : "—"}
            </Badge>
            <ExternalLink className="size-3 opacity-60" aria-hidden="true" />
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => handleTabChange("enrollment")}
            className="h-8 gap-1.5 text-xs"
          >
            <CheckCircle2 className="size-3.5 text-info" aria-hidden="true" />
            {t("academySeasons.tabs.enrollment")}
            <Badge variant="secondary" className="font-mono text-[10px]">
              {state.metricsLoaded ? seasonMetrics.seasonActiveEnrollments.length : "—"}
            </Badge>
            <ExternalLink className="size-3 opacity-60" aria-hidden="true" />
          </Button>
        </div>
      </div>

      {activeTab === "overview" && <SeasonOverview {...props} />}
      {activeTab === "settings" && <SeasonSettings {...props} />}
    </div>
  );
}
