import { useMemo } from "react";
import { CalendarRange, Calendar, ChevronRight } from "lucide-react";
import { useI18n } from "@core/providers/i18n-provider";
import { CellDate, CellIdentity, CellStatusDot } from "@core/crud/cells";
import {
  GenericCrudView,
  type CrudColumn,
  type CrudConfig,
  type StatGridItem,
} from "@core/crud/components/generic-crud-view";
import { Button } from "@core/ui/button";
import { EmptyState } from "@core/ui/empty-state";
import { preferredName } from "@modules/academy/shared";
import type { AcademySeason } from "../../domain/entities/AcademySeason";
import { deriveSeasonCode } from "../viewmodels/useAcademySeasonsViewModel";
import type { SeasonModel, SeasonDetails } from "./seasonTypes";
import { SeasonDetail, SeasonBadge } from "./SeasonDetail";
import { useSeasonEditor } from "./SeasonSettings";
import { seasonMetricsFor } from "./seasonMetrics";

export function SeasonCatalog({
  vm,
  selectedSeason,
  handleSelectSeason,
  handleTabChange,
  activeTab,
}: {
  vm: SeasonModel;
  selectedSeason: AcademySeason | null;
  handleSelectSeason: (id: string) => void;
  handleTabChange: SeasonDetails["handleTabChange"];
  activeTab: "overview" | "settings";
}) {
  const { state } = vm;
  const { t, language } = useI18n();
  const lang = language === "ar" ? "ar" : "en";
  const editor = useSeasonEditor(vm, selectedSeason);
  const { offerings, groups, enrollments, sessions, programs, seasons } = state;
  const programCount = programs.length;
  const seasonMetrics = useMemo(
    () =>
      seasonMetricsFor(selectedSeason, { offerings, groups, enrollments, sessions }, programCount),
    [selectedSeason, offerings, groups, enrollments, sessions, programCount],
  );
  const activeSeasonCount = seasons.filter((s) => s.status === "Active").length;
  const metricDisplay = (value: number) =>
    state.metricsLoading ? "..." : state.metricsLoaded ? value : "—";

  const kpiCards: StatGridItem[] = [
    {
      label: t("academySeasons.kpiActiveSeasons"),
      value: activeSeasonCount,
      subtitle: selectedSeason
        ? preferredName(selectedSeason.nameEn, selectedSeason.nameAr, lang)
        : "—",
      featured: true,
    },
    {
      label: t("academySeasons.kpiPublishedOfferings"),
      value: metricDisplay(seasonMetrics.seasonOfferings.length),
      subtitle: t("academySeasons.kpiPublishedOfferingsHint"),
    },
    {
      label: t("academySeasons.kpiActiveEnrollments"),
      value: metricDisplay(seasonMetrics.seasonActiveEnrollments.length),
      subtitle: t("academySeasons.kpiActiveEnrollmentsHint"),
    },
    {
      label: t("academySeasons.kpiTrainingGroups"),
      value: metricDisplay(seasonMetrics.seasonGroups.length),
      subtitle: t("academySeasons.kpiTrainingGroupsHint"),
    },
  ];

  const columns: CrudColumn<AcademySeason>[] = useMemo(
    () => [
      {
        key: "nameEn",
        label: t("academySeasons.columns.name"),
        sortable: true,
        locked: true,
        priority: "core",
        render: (_val, season) => (
          <CellIdentity
            primary={preferredName(season.nameEn, season.nameAr, lang)}
            secondary={<span className="font-mono">{deriveSeasonCode(season)}</span>}
          />
        ),
      },
      {
        key: "startDate",
        label: t("academySeasons.columns.dates"),
        sortable: true,
        priority: "secondary",
        render: (_val, season) => (
          <span className="inline-flex items-center gap-1 text-xs text-nx-ink-2 tabular-nums">
            <CellDate value={season.startDate} format="short" />
            <span>→</span>
            <CellDate value={season.endDate} format="short" />
          </span>
        ),
      },
      {
        key: "status",
        label: t("academySeasons.columns.status"),
        sortable: true,
        priority: "core",
        render: (_val, season) => (
          <CellStatusDot
            label={t(`academySeasons.statuses.${season.status}`, {
              defaultValue: String(season.status),
            })}
            tone={season.status === "Active" ? "success" : "neutral"}
          />
        ),
      },
    ],
    [lang, t],
  );

  const crudConfig: CrudConfig<AcademySeason> = {
    tableId: "academy.seasons",
    defaultSummaryCollapsed: true,
    titleKey: "academySeasons.title",
    subtitleKey: "academySeasons.subtitle",
    resource: "academy.seasons",
    hidePageHeader: true,
    hideAddButton: true,
    hideActionButtons: true,
    hideActionsColumn: true,
    viewModes: ["SplitPane", "Table"],
    defaultView: "SplitPane",
    viewSwitchPosition: "toolbar",
    integratedToolbar: true,
    kpiStyle: "compact",
    kpiCollapsible: true,
    enableDensityToggle: true,
    kpiCards,
    searchConfig: {
      enabled: true,
      placeholder: t("academySeasons.searchPlaceholder"),
    },
    permissions: {
      canView: vm.canView,
      canCreate: vm.canCreate,
      canUpdate: vm.canUpdate,
      canDelete: false,
    },
    columns,
    getItemDisplayName: (season) => preferredName(season.nameEn, season.nameAr, lang),
    customTableProps: {
      selectedRowId: selectedSeason?.id ?? undefined,
      onRowClick: (season: AcademySeason) => handleSelectSeason(season.id),
      searchValue: vm.searchValue,
      onSearch: vm.handleSearchChange,
      searchPlaceholder: t("academySeasons.searchPlaceholder"),
    },
    renderSplitListItem: (season, isSelected) => {
      const activeRow = isSelected || selectedSeason?.id === season.id;
      const code = deriveSeasonCode(season);
      return (
        <Button
          type="button"
          variant="ghost"
          onClick={() => handleSelectSeason(season.id)}
          className={`flex h-auto w-full items-center justify-between gap-3 rounded-xl border p-3.5 text-start transition-colors ${
            activeRow
              ? "border-primary/40 bg-nx-accent-wash"
              : "border-nx-line bg-nx-raised hover:border-primary/30"
          }`}
        >
          <div className="flex min-w-0 items-center gap-3">
            <div
              className={`flex size-9 shrink-0 items-center justify-center rounded-xl border ${
                activeRow
                  ? "border-primary/40 bg-nx-accent-wash text-nx-accent"
                  : "border-nx-line bg-nx-surface text-nx-ink-2"
              }`}
            >
              <Calendar className="size-4" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="truncate text-xs font-bold text-nx-ink">
                  {preferredName(season.nameEn, season.nameAr, lang)}
                </span>
                <span className="shrink-0 font-mono text-[10px] text-nx-accent">[{code}]</span>
              </div>
              <div className="mt-0.5 truncate text-[10px] text-nx-ink-2">
                {new Date(season.startDate).toLocaleDateString(language, {
                  month: "short",
                  day: "numeric",
                  year: "numeric",
                })}{" "}
                –{" "}
                {new Date(season.endDate).toLocaleDateString(language, {
                  month: "short",
                  day: "numeric",
                  year: "numeric",
                })}
              </div>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            <SeasonBadge status={season.status} />
            <ChevronRight
              className={`size-4 ${activeRow ? "text-nx-accent" : "text-nx-ink-2"}`}
              aria-hidden="true"
            />
          </div>
        </Button>
      );
    },
    renderSplitDetail: (item) => {
      const target = selectedSeason ?? item;
      if (!target) {
        return <EmptyState icon={CalendarRange} title={t("academySeasons.selectSeasonPrompt")} />;
      }

      return (
        <SeasonDetail
          vm={vm}
          target={target}
          seasonMetrics={seasonMetrics}
          activeTab={activeTab}
          editor={editor}
          handleTabChange={handleTabChange}
        />
      );
    },
  };
  return (
    <GenericCrudView<AcademySeason>
      config={crudConfig}
      columns={columns}
      viewModel={vm}
      pagination={vm.pagination}
      emptyState={<EmptyState icon={CalendarRange} title={t("academySeasons.emptySeasons")} />}
    />
  );
}
