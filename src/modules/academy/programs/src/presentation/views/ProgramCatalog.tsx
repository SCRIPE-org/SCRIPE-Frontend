import { useMemo } from "react";
import {
  Layers,
  Plus,
  Activity,
  Dumbbell,
  RefreshCw,
  CheckCircle2,
  Check,
  Eye,
} from "lucide-react";
import { CellIdentity, CellNumeric, CellStatusDot } from "@core/crud/cells";
import {
  GenericCrudView,
  type CrudAction,
  type CrudColumn,
  type CrudConfig,
  type StatGridItem,
} from "@core/crud/components/generic-crud-view";
import { GenericSelect, type GenericSelectOption } from "@core/crud/components/generic-select";
import { Button } from "@core/ui/button";
import { EmptyState } from "@core/ui/empty-state";
import { preferredName } from "@modules/academy/shared";
import type { AcademyProgram } from "../../domain/entities/AcademyProgram";
import type { ProgramViewModel, ProgramDetails } from "./programViewTypes";
import { ProgramCard } from "./ProgramCard";
import { useProgramLabels } from "./programLabels";
export function ProgramCatalog({
  vm,
  detailSheet,
}: {
  vm: ProgramViewModel;
  detailSheet: ProgramDetails;
}) {
  const { state, openCreateDialog, requestPublishProgram, statusFilter, setStatusFilter, reload } =
    vm;
  const { t, lang, levelLabel, genderLabel, statusLabel } = useProgramLabels();
  const { sports, programs } = state;
  const sportsById = useMemo(() => new Map(sports.map((sport) => [sport.id, sport])), [sports]);
  const totalProgramsCount = programs.length;
  let publishedCount = 0,
    draftCount = 0,
    totalProgramGroupsCount = 0;
  for (const program of programs) {
    if (program.status === "Published") publishedCount++;
    if (program.status === "Draft") draftCount++;
    totalProgramGroupsCount += program.groupsCount ?? 0;
  }
  const activeSportsCount = sports.filter((sport) => sport.isActive).length;
  const statusFilterOptions: GenericSelectOption[] = useMemo(
    () => [
      { value: "all", label: t("academyPrograms.allStatuses") },
      { value: "Published", label: t("academyPrograms.published") },
      { value: "Draft", label: t("academyPrograms.draft") },
      { value: "Archived", label: t("academyPrograms.archived") },
    ],
    [t],
  );

  const kpiCards: StatGridItem[] = [
    {
      label: t("academyPrograms.kpiTotalLabel"),
      value: totalProgramsCount,
      subtitle: `${totalProgramGroupsCount} ${t("academyPrograms.kpiGroupsSuffix")}`,
      icon: Layers,
      featured: true,
    },
    {
      label: t("academyPrograms.kpiPublishedLabel"),
      value: publishedCount,
      icon: CheckCircle2,
    },
    {
      label: t("academyPrograms.kpiDraftLabel"),
      value: draftCount,
      icon: Activity,
    },
    {
      label: t("academyPrograms.kpiSportsLabel"),
      value: activeSportsCount,
      icon: Dumbbell,
    },
  ];

  const columns: CrudColumn<AcademyProgram>[] = useMemo(
    () => [
      {
        key: "nameEn",
        label: t("academyPrograms.columns.program"),
        sortable: true,
        locked: true,
        priority: "core",
        render: (_val, program) => (
          <CellIdentity
            primary={preferredName(program.nameEn, program.nameAr, lang)}
            secondary={<span className="font-mono text-nx-accent">{program.code}</span>}
          />
        ),
      },
      {
        key: "sportId",
        label: t("academyPrograms.columns.sport"),
        sortable: true,
        priority: "secondary",
        render: (_val, program) => {
          const sport = sportsById.get(program.sportId);
          return (
            <span className="text-xs text-nx-ink-2">
              {sport
                ? preferredName(sport.nameEn, sport.nameAr, lang)
                : t("academyPrograms.multiSportFallback")}
            </span>
          );
        },
      },
      {
        key: "minAge",
        label: t("academyPrograms.columns.age"),
        sortable: true,
        priority: "secondary",
        render: (_val, program) => (
          <span className="font-mono text-xs text-nx-ink tabular-nums">
            {program.minAge}–{program.maxAge} {t("academyPrograms.ageUnit")}
          </span>
        ),
      },
      {
        key: "level",
        label: t("academyPrograms.columns.level"),
        sortable: true,
        priority: "detail",
        render: (_val, program) => (
          <span className="text-xs text-nx-ink-2">
            {levelLabel(program.level)} • {genderLabel(program.genderCriteria)}
          </span>
        ),
      },
      {
        key: "groupsCount",
        label: t("academyPrograms.columns.groups"),
        sortable: true,
        priority: "secondary",
        numeric: true,
        align: "end",
        render: (_val, program) => <CellNumeric value={program.groupsCount ?? 0} emphasize />,
      },
      {
        key: "status",
        label: t("academyPrograms.columns.status"),
        sortable: true,
        priority: "core",
        render: (_val, program) => (
          <CellStatusDot
            label={statusLabel(program.status)}
            tone={program.status === "Published" ? "success" : "neutral"}
          />
        ),
      },
    ],
    [genderLabel, lang, levelLabel, sportsById, statusLabel, t],
  );

  const crudConfig: CrudConfig<AcademyProgram> = {
    tableId: "academy.programs",
    defaultSummaryCollapsed: true,
    titleKey: "academyPrograms.title",
    subtitleKey: "academyPrograms.subtitle",
    resource: "academy.programs",
    hidePageHeader: true,
    hideAddButton: true,
    hideActionButtons: true,
    stickyActions: true,
    viewModes: ["CardGrid", "Table"],
    defaultView: "CardGrid",
    viewSwitchPosition: "toolbar",
    integratedToolbar: true,
    kpiStyle: "compact",
    kpiCollapsible: true,
    enableDensityToggle: true,
    cardGridClassName: "grid grid-cols-1 xl:grid-cols-2 gap-5",
    kpiCards,
    searchConfig: {
      enabled: true,
      placeholder: t("academyPrograms.searchPlaceholder"),
    },
    permissions: {
      canView: vm.canView,
      canCreate: vm.canCreate,
      canUpdate: vm.canPublish,
      canDelete: false,
    },
    toolbarContent: (
      <div className="flex flex-wrap items-center gap-2">
        <div className="w-44">
          <GenericSelect
            aria-label={t("academyPrograms.allStatuses")}
            options={statusFilterOptions}
            value={statusFilter}
            onValueChange={(val: string | string[]) => setStatusFilter(val as string)}
          />
        </div>
        <Button
          type="button"
          variant="outline"
          size="icon"
          onClick={() => void reload()}
          aria-label={t("academyPrograms.refresh")}
          title={t("academyPrograms.refresh")}
        >
          <RefreshCw
            className={`size-4 ${state.stage === "loading" ? "animate-spin" : ""}`}
            aria-hidden="true"
          />
        </Button>
      </div>
    ),
    columns,
    getItemDisplayName: (program) => preferredName(program.nameEn, program.nameAr, lang),
    getActions: (): CrudAction<AcademyProgram>[] => [
      {
        label: t("academyPrograms.publish"),
        icon: <Check className="size-3.5" aria-hidden="true" />,
        show: (program) => vm.canPublish && program.status === "Draft",
        onClick: (program) => requestPublishProgram(program),
      },
      {
        label: t("academyPrograms.manage"),
        icon: <Eye className="size-3.5" aria-hidden="true" />,
        onClick: (program) => detailSheet.open(program.id),
      },
    ],
    customTableProps: {
      selectedRowId: detailSheet.selectedId ?? undefined,
      onRowClick: (program: AcademyProgram) => detailSheet.open(program.id),
      searchValue: vm.searchValue,
      onSearch: vm.handleSearchChange,
      searchPlaceholder: t("academyPrograms.searchPlaceholder"),
    },
    renderCardGridItem: (program) => (
      <ProgramCard
        key={program.id}
        program={program}
        sport={sportsById.get(program.sportId)}
        canPublish={vm.canPublish}
        publishing={state.publishingId === program.id}
        onPublish={requestPublishProgram}
        onOpen={detailSheet.open}
      />
    ),
  };
  return (
    <GenericCrudView<AcademyProgram>
      config={crudConfig}
      columns={columns}
      viewModel={vm}
      pagination={vm.pagination}
      emptyState={
        <EmptyState
          icon={Layers}
          title={t("academyPrograms.noPrograms")}
          description={t("academyPrograms.noProgramsDescription")}
          action={
            vm.canCreate ? (
              <Button type="button" size="sm" onClick={openCreateDialog}>
                <Plus className="me-1.5 size-3.5" aria-hidden="true" />
                {t("academyPrograms.createFirstProgram")}
              </Button>
            ) : undefined
          }
        />
      }
    />
  );
}
