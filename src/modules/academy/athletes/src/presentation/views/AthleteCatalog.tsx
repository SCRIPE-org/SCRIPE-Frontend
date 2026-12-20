import { useMemo, useState } from "react";
import { Eye, Plus, Users } from "lucide-react";
import { useI18n } from "@core/providers/i18n-provider";
import { GenericCrudView, type CrudAction, type CrudConfig } from "@core/crud";
import { DataExchangeToolbarActions } from "@core/data-exchange";
import { Badge } from "@core/ui/badge";
import { Button } from "@core/ui/button";
import { Card, CardContent } from "@core/ui/card";
import { EmptyState } from "@core/ui/empty-state";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@core/ui/select";
import { preferredName } from "@modules/academy/shared";
import type { AcademyAthlete } from "../../domain/entities/AcademyAthlete";
import type { AthleteModel } from "./athleteViewTypes";
import { useAthleteColumns, useAthleteSummary } from "./athleteRoster";
import { filterAthletes, uniqueParticipations } from "./athleteRosterData";

const ALL_SPORTS = "all";
const ALL_STATUS = "all";

export function AthleteCatalog({
  vm,
  openDetail,
  onIntake,
  onAddSport,
}: {
  vm: AthleteModel;
  openDetail: (id: string) => void;
  onIntake: () => void;
  onAddSport: (athlete: AcademyAthlete) => void;
}) {
  const { t, language } = useI18n();
  const [selectedStatus, setSelectedStatus] = useState<string>(ALL_STATUS);
  const [selectedItems, setSelectedItems] = useState<string[]>([]);
  const athletesList = vm.athletes;
  const filteredAthletes = useMemo(
    () => filterAthletes(athletesList, selectedStatus),
    [athletesList, selectedStatus],
  );

  const { kpiCards, statusTabs } = useAthleteSummary(athletesList);
  const columns = useAthleteColumns();
  const crudViewModel = useMemo(
    () => ({
      items: filteredAthletes,
      loading: vm.loading,
      error: vm.error,
      selectedItems,
      setSelectedItems,
      sortBy: vm.sortBy,
      sortDirection: vm.sortDirection,
      handleSortChange: vm.handleSortChange,
      refreshItems: async () => {
        await vm.fetchAthletes(undefined, vm.selectedSportId, vm.searchQuery);
      },
      isCreateModalOpen: false,
      setIsCreateModalOpen: () => onIntake(),
      isEditModalOpen: false,
      closeEditModal: () => undefined,
    }),
    [filteredAthletes, selectedItems, vm, onIntake],
  );

  const crudConfig: CrudConfig<AcademyAthlete> = useMemo(
    () => ({
      tableId: "academy.athletes",
      defaultSummaryCollapsed: true,
      titleKey: "academyAthletes.title",
      subtitleKey: "academyAthletes.subtitle",
      resource: "academy.athlete",
      viewModes: ["CardGrid", "Table"],
      defaultView: "CardGrid",
      viewSwitchPosition: "toolbar",
      integratedToolbar: true,
      kpiStyle: "compact",
      kpiCollapsible: true,
      enableDensityToggle: true,
      statusTabsVariant: "underline",
      kpiCards,
      statusTabs,
      activeStatusTab: selectedStatus,
      onStatusTabChange: setSelectedStatus,
      hidePageHeader: true,
      hideActionButtons: true,
      hideAddButton: true,
      columns,
      getRowHref: (athlete) => `/academy/athletes?selected=${encodeURIComponent(athlete.id)}`,
      onRowClick: (athlete) => {
        openDetail(athlete.id);
        void vm.selectAthlete(athlete.id);
      },
      permissions: {
        canView: vm.canView,
        canCreate: vm.canCreate,
        canUpdate: vm.canUpdate,
        canDelete: false,
      },
      searchConfig: { enabled: true },
      getActions: (): CrudAction<AcademyAthlete>[] => [
        {
          label: t("academyAthletes.viewDetails"),
          icon: <Eye className="h-4 w-4" aria-hidden="true" />,
          onClick: async (item) => {
            openDetail(item.id);
            await vm.selectAthlete(item.id);
          },
        },
        {
          label: t("academyAthletes.addSport"),
          icon: <Plus className="h-4 w-4" aria-hidden="true" />,
          show: () => vm.canUpdate,
          onClick: async (item) => {
            onAddSport(item);
          },
        },
      ],
      toolbarContent: (
        <div className="flex flex-wrap items-center gap-2">
          <Select
            value={vm.selectedSportId || ALL_SPORTS}
            onValueChange={(val) => vm.setSelectedSportId(val === ALL_SPORTS ? "" : val)}
          >
            <SelectTrigger className="w-44" aria-label={t("academyAthletes.filterBySport")}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL_SPORTS}>{t("academyAthletes.allSports")}</SelectItem>
              {vm.sports.map((s) => (
                <SelectItem key={s.id} value={s.id}>
                  {preferredName(s.nameEn, s.nameAr, language)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <DataExchangeToolbarActions
            entityKey="academy.athlete"
            activeSearch={vm.searchQuery}
            onImportComplete={() =>
              void vm.fetchAthletes(undefined, vm.selectedSportId, vm.searchQuery)
            }
          />
        </div>
      ),
      renderCardGridItem: (item) => {
        const nameEn = `${item.firstNameEn} ${item.lastNameEn}`.trim();
        const nameAr = `${item.firstNameAr} ${item.lastNameAr}`.trim();
        const unique = uniqueParticipations(item);
        return (
          <Card className="border-nx-line bg-nx-raised hover:border-nx-line-hi transition-colors">
            <CardContent className="p-4 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <h3 className="font-bold text-sm text-nx-ink truncate">
                    <bdi>{preferredName(nameEn, nameAr, language)}</bdi>
                  </h3>
                  <p className="text-xs font-mono text-nx-ink-3">{item.membershipNumber}</p>
                </div>
                <Badge variant={item.isMinor ? "info" : "secondary"}>
                  {item.isMinor ? t("academyAthletes.minorBadge") : t("academyAthletes.adultBadge")}
                </Badge>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {unique.length ? (
                  unique.map((p) => (
                    <Badge key={p.id} variant="outline">
                      {preferredName(p.sportNameEn, p.sportNameAr, language)}
                    </Badge>
                  ))
                ) : (
                  <span className="text-xs text-nx-ink-3">
                    {t("academyAthletes.noActiveSports")}
                  </span>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-nx-line text-xs">
                <span className="text-nx-ink-2 whitespace-nowrap">
                  {t("academyAthletes.dobLabel")}: <span dir="ltr">{item.dateOfBirth}</span>
                </span>
                <div className="flex items-center gap-1.5">
                  {vm.canUpdate && (
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      onClick={() => {
                        onAddSport(item);
                      }}
                    >
                      {t("academyAthletes.addSport")}
                    </Button>
                  )}
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      openDetail(item.id);
                      void vm.selectAthlete(item.id);
                    }}
                  >
                    {t("academyAthletes.viewDetails")}
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        );
      },
    }),
    [columns, kpiCards, language, openDetail, selectedStatus, statusTabs, t, vm, onAddSport],
  );
  const hasActiveFilters =
    selectedStatus !== ALL_STATUS || Boolean(vm.selectedSportId) || Boolean(vm.searchQuery.trim());

  const handleResetFilters = () => {
    setSelectedStatus(ALL_STATUS);
    vm.setSelectedSportId("");
    vm.setSearchQuery("");
  };

  const emptyStateNode =
    athletesList.length > 0 && hasActiveFilters ? (
      <EmptyState
        bare
        variant="filtered"
        icon={Users}
        title={t("academyAthletes.noFilteredAthletes")}
        action={
          <Button variant="outline" size="sm" onClick={handleResetFilters} className="text-xs">
            {t("academyAthletes.resetFilters")}
          </Button>
        }
      />
    ) : (
      <EmptyState
        bare
        icon={Users}
        title={t("academyAthletes.noAthletes")}
        description={t("academyAthletes.noAthletesDesc")}
        action={
          vm.canCreate ? (
            <Button type="button" size="sm" onClick={() => onIntake()} className="gap-1.5">
              <Plus className="size-3.5" aria-hidden="true" />
              <span>{t("academyAthletes.intakeAthlete")}</span>
            </Button>
          ) : undefined
        }
      />
    );

  return (
    <GenericCrudView<AcademyAthlete>
      config={crudConfig}
      viewModel={crudViewModel}
      emptyState={emptyStateNode}
      search={{
        value: vm.searchQuery,
        onChange: vm.setSearchQuery,
        placeholder: t("academyAthletes.searchPlaceholder"),
      }}
    />
  );
}
