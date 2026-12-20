import { useEffect } from "react";
import { getRouteApi } from "@tanstack/react-router";
import { CalendarRange, Plus, RefreshCw, AlertCircle, Archive, ShieldAlert } from "lucide-react";
import { useI18n } from "@core/providers/i18n-provider";
import { useModuleLocales } from "@core/hooks/use-module-locales";
import { PageHeader } from "@core/ui/page-header";
import { Button } from "@core/ui/button";
import { Badge } from "@core/ui/badge";
import { Alert, AlertTitle, AlertDescription } from "@core/ui/alert";
import { AcademyWorkspaceGate, useAcademyScope } from "@modules/academy/shared";
import {
  deriveSeasonCode,
  useAcademySeasonsViewModel,
} from "../viewmodels/useAcademySeasonsViewModel";
import { SeasonCreateDialog } from "./SeasonCreateDialog";
import { SeasonCatalog } from "./SeasonCatalog";
export { validateCreateSeason, type CreateSeasonValidationInput } from "./SeasonCreateDialog";

const seasonsRoute = getRouteApi("/_modules/academy/seasons");

export function AcademySeasonsView() {
  useModuleLocales(() => import("../../../locales"), "academy.seasons");

  const [tenant, user] = useAcademyScope();
  return (
    <AcademyWorkspaceGate routePattern="/academy/seasons">
      <SeasonsWorkspace key={JSON.stringify([tenant, user])} />
    </AcademyWorkspaceGate>
  );
}
function SeasonsWorkspace() {
  const { t, direction } = useI18n();
  const navigate = seasonsRoute.useNavigate();
  const { seasonId: urlSeasonId, tab: activeTab = "overview" } = seasonsRoute.useSearch();

  const vm = useAcademySeasonsViewModel(undefined, urlSeasonId);

  const { state, selectSeason, openCreateDialog, reloadRelated, refresh: refreshAll } = vm;
  useEffect(() => {
    selectSeason(urlSeasonId ?? null);
  }, [selectSeason, urlSeasonId]);
  const selectedSeason =
    state.seasons.find((season) => season.id === state.selectedSeasonId) ??
    state.seasons.find((season) => season.status === "Active") ??
    state.seasons[0] ??
    null;
  const navigateSeason = (seasonId: string, tab: "overview" | "settings") =>
    void navigate({
      to: ".",
      search: (previous) => ({ ...previous, seasonId, tab }),
      hash: true,
      resetScroll: false,
    });

  const handleSelectSeason = (seasonId: string) => navigateSeason(seasonId, activeTab);

  const handleTabChange = (
    tab: "overview" | "offerings" | "groups" | "enrollment" | "settings",
  ) => {
    if (!selectedSeason) return;
    if (tab === "overview" || tab === "settings") {
      navigateSeason(selectedSeason.id, tab);
      return;
    }
    const destinations = {
      offerings: "/academy/offerings",
      groups: "/academy/groups",
      enrollment: "/academy/enrollments",
    } as const;
    void navigate({ to: destinations[tab], search: { seasonId: selectedSeason.id } });
  };

  return !vm.canView ? (
    <div className="mx-auto my-12 max-w-xl p-6" dir={direction}>
      <Alert variant="destructive">
        <ShieldAlert className="size-4" aria-hidden="true" />
        <AlertTitle>{t("academySeasons.accessRestrictedTitle")}</AlertTitle>
        <AlertDescription className="mt-1 text-xs">
          {t("academySeasons.accessRestrictedDesc")}
        </AlertDescription>
      </Alert>
    </div>
  ) : (
    <div
      className="mx-auto min-h-[calc(100vh-3.5rem)] max-w-[1600px] space-y-6 p-4 text-nx-ink md:p-6"
      dir={direction}
    >
      <PageHeader
        icon={CalendarRange}
        title={t("academySeasons.title")}
        description={t("academySeasons.subtitle")}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {selectedSeason && (
              <Badge variant="outline" className="font-mono text-[11px]">
                {deriveSeasonCode(selectedSeason)}
              </Badge>
            )}
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => void refreshAll()}
              className="gap-1.5 text-xs"
            >
              <Archive className="size-3.5" aria-hidden="true" />
              <span>{t("academySeasons.refreshRecords")}</span>
            </Button>
            {vm.canCreate && (
              <Button
                type="button"
                size="sm"
                onClick={openCreateDialog}
                className="gap-1.5 text-xs"
              >
                <Plus className="size-3.5" aria-hidden="true" />
                <span>{t("academySeasons.createSeason")}</span>
              </Button>
            )}
            <Button
              type="button"
              variant="outline"
              size="icon"
              onClick={() => void refreshAll()}
              aria-label={t("academySeasons.refresh")}
              title={t("academySeasons.refresh")}
            >
              <RefreshCw
                className={`size-4 ${
                  state.stage === "loading" || state.metricsLoading ? "animate-spin" : ""
                }`}
                aria-hidden="true"
              />
            </Button>
          </div>
        }
      />

      {state.metricsError && (
        <Alert variant="destructive" className="flex items-start justify-between gap-4">
          <div className="flex items-start gap-2.5">
            <AlertCircle className="size-5 shrink-0" aria-hidden="true" />
            <div>
              <AlertTitle>{t("academySeasons.metricsUnavailableTitle")}</AlertTitle>
              <AlertDescription className="text-xs">{state.metricsError}</AlertDescription>
            </div>
          </div>
          <Button type="button" variant="outline" size="sm" onClick={() => void reloadRelated()}>
            {t("academySeasons.retry")}
          </Button>
        </Alert>
      )}

      <SeasonCatalog
        vm={vm}
        selectedSeason={selectedSeason}
        handleSelectSeason={handleSelectSeason}
        activeTab={activeTab}
        handleTabChange={handleTabChange}
      />
      {vm.canCreate && <SeasonCreateDialog vm={vm} />}
    </div>
  );
}
