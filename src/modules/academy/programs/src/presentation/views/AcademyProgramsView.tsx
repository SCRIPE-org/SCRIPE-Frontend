"use client";

import { useState, useMemo, useCallback, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Image from "next/image";
import {
  Layers,
  Plus,
  Users,
  User,
  Activity,
  Dumbbell,
  ShieldAlert,
  RefreshCw,
  CheckCircle2,
  Check,
  Award,
  ExternalLink,
  ArrowLeft,
  ArrowRight,
  Download,
  CalendarDays,
  AlertCircle,
  Eye,
} from "lucide-react";
import { useI18n } from "@core/providers/i18n-provider";
import { useModuleLocales } from "@core/hooks/use-module-locales";
import { useEnhancedToast } from "@core/hooks/use-enhanced-toast";
import { useDetailSheetUrlState } from "@core/hooks/use-detail-sheet-url-state";
import { CellIdentity, CellNumeric, CellStatusDot } from "@core/crud/cells";
import {
  GenericCrudView,
  type CrudAction,
  type CrudColumn,
  type CrudConfig,
  type StatGridItem,
} from "@core/crud/components/generic-crud-view";
import { GenericSelect, type GenericSelectOption } from "@core/crud/components/generic-select";
import { PageHeader } from "@core/ui/page-header";
import { Button } from "@core/ui/button";
import { Input } from "@core/ui/input";
import { Label } from "@core/ui/label";
import { Textarea } from "@core/ui/textarea";
import { Badge } from "@core/ui/badge";
import { Alert, AlertTitle, AlertDescription } from "@core/ui/alert";
import { EmptyState } from "@core/ui/empty-state";
import { LoadingSpinner } from "@core/ui/loading-spinner";
import { ConfirmationDialog } from "@core/ui/confirmation-dialog";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@core/ui/dialog";
import {
  DetailSheet,
  DetailSheetHeader,
  DetailSheetBody,
  DetailSheetFooter,
} from "@core/ui/detail-sheet";
import {
  AcademyWorkspaceGate,
  downloadSanitizedCsv,
  preferredName,
} from "@modules/academy/shared";
import type {
  AcademyProgram,
  ProgramLevel,
  GenderCriteria,
  ProgramStatus,
} from "../../domain/entities/AcademyProgram";
import { useAcademyProgramsViewModel } from "../viewmodels/useAcademyProgramsViewModel";

export function getProgramImage(
  sportCode?: string,
  sportName?: string,
  programName?: string
): string | null {
  const terms = [sportCode, sportName, programName]
    .filter(Boolean)
    .join(" ")
    .toUpperCase();

  if (
    terms.includes("ELITE") ||
    terms.includes("TRAINING") ||
    (terms.includes("FOOT") && terms.includes("U12"))
  ) {
    return "/images/academy/backgrounds/sport-cards/football-training-card-reference.webp";
  }
  if (
    terms.includes("SWIM") ||
    terms.includes("AQUATIC") ||
    terms.includes("WATER") ||
    terms.includes("سباحة")
  ) {
    return "/images/academy/backgrounds/sport-cards/swimming-card-reference.webp";
  }
  if (
    terms.includes("PADEL") ||
    terms.includes("PADDLE") ||
    terms.includes("باديل") ||
    terms.includes("بادل")
  ) {
    return "/images/academy/backgrounds/sport-cards/padel-card-reference.webp";
  }
  if (
    terms.includes("BASKET") ||
    terms.includes("HOOPS") ||
    terms.includes("BBALL") ||
    terms.includes("سلة")
  ) {
    return "/images/academy/backgrounds/sport-cards/basketball-card-reference.webp";
  }
  if (
    terms.includes("GYM") ||
    terms.includes("TUMBLING") ||
    terms.includes("FITNESS") ||
    terms.includes("جمباز")
  ) {
    return "/images/academy/backgrounds/sport-cards/gymnastics-card-reference.webp";
  }
  if (
    terms.includes("FOOT") ||
    terms.includes("SOCC") ||
    terms.includes("FUTSAL") ||
    terms.includes("قدم")
  ) {
    return "/images/academy/backgrounds/sport-cards/football-card-reference.webp";
  }

  return null;
}

function programStatusVariant(
  status: ProgramStatus
): "default" | "secondary" | "outline" {
  switch (status) {
    case "Published":
      return "default";
    case "Draft":
      return "secondary";
    default:
      return "outline";
  }
}

export function AcademyProgramsView() {
  useModuleLocales(() => import("../../../locales"), "academy.programs");
  const { t, language, direction } = useI18n();
  const lang = language === "ar" ? "ar" : "en";
  const router = useRouter();
  const toast = useEnhancedToast();

  const vm = useAcademyProgramsViewModel();
  const {
    state,
    openCreateDialog,
    closeCreateDialog,
    createProgram,
    requestPublishProgram,
    publishConfirmation,
    selectedSportTab,
    setSelectedSportTab,
    statusFilter,
    setStatusFilter,
    reload,
  } = vm;

  const detailSheet = useDetailSheetUrlState({ paramName: "programId" });

  // Form state
  const [sportId, setSportId] = useState("");
  const [code, setCode] = useState("");
  const [nameEn, setNameEn] = useState("");
  const [nameAr, setNameAr] = useState("");
  const [descriptionEn, setDescriptionEn] = useState("");
  const [descriptionAr, setDescriptionAr] = useState("");
  const [minAge, setMinAge] = useState(6);
  const [maxAge, setMaxAge] = useState(16);
  const [level, setLevel] = useState<ProgramLevel>("Beginner");
  const [genderCriteria, setGenderCriteria] = useState<GenderCriteria>("Mixed");

  const isFormValid = Boolean(sportId && code.trim() && nameEn.trim() && nameAr.trim());

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!isFormValid) return;

    const ok = await createProgram({
      sportId,
      code: code.trim(),
      nameEn: nameEn.trim(),
      nameAr: nameAr.trim(),
      descriptionEn: descriptionEn.trim() || null,
      descriptionAr: descriptionAr.trim() || null,
      minAge: Number(minAge),
      maxAge: Number(maxAge),
      level,
      genderCriteria,
    });

    if (ok) {
      setCode("");
      setNameEn("");
      setNameAr("");
      setDescriptionEn("");
      setDescriptionAr("");
    }
  };

  const handleExportCsv = () => {
    downloadSanitizedCsv(
      [
        t("academyPrograms.csv.id"),
        t("academyPrograms.csv.code"),
        t("academyPrograms.csv.nameEn"),
        t("academyPrograms.csv.nameAr"),
        t("academyPrograms.csv.level"),
        t("academyPrograms.csv.minAge"),
        t("academyPrograms.csv.maxAge"),
        t("academyPrograms.csv.status"),
      ],
      vm.items.map((p) => [
        p.id,
        p.code,
        p.nameEn,
        p.nameAr,
        p.level,
        p.minAge,
        p.maxAge,
        p.status,
      ]),
      `academy_programs_${new Date().toISOString().slice(0, 10)}.csv`
    );
    toast.success({ title: t("academyPrograms.exportSuccess") });
  };

  const selectedProgram = useMemo(() => {
    if (!detailSheet.selectedId) return null;
    return state.programs.find((p) => p.id === detailSheet.selectedId) ?? null;
  }, [detailSheet.selectedId, state.programs]);

  const selectedProgramOfferings = useMemo(() => {
    if (!selectedProgram) return [];
    return state.offerings.filter((o) => o.programId === selectedProgram.id);
  }, [selectedProgram, state.offerings]);

  const totalProgramsCount = state.programs.length;
  const publishedCount = useMemo(
    () => state.programs.filter((p) => p.status === "Published").length,
    [state.programs]
  );
  const draftCount = useMemo(
    () => state.programs.filter((p) => p.status === "Draft").length,
    [state.programs]
  );
  const activeSportsCount = useMemo(
    () => state.sports.filter((s) => s.isActive).length,
    [state.sports]
  );
  const totalProgramGroupsCount = useMemo(
    () => state.programs.reduce((acc, p) => acc + (p.groupsCount ?? 0), 0),
    [state.programs]
  );

  const sportTabs = useMemo(
    () => [
      { id: "all", label: t("academyPrograms.allSports") },
      ...state.sports.map((s) => ({
        id: s.id,
        label: preferredName(s.nameEn, s.nameAr, lang),
      })),
    ],
    [lang, state.sports, t]
  );

  const sportOptions: GenericSelectOption[] = useMemo(
    () =>
      state.sports.map((s) => ({
        value: s.id,
        label: preferredName(s.nameEn, s.nameAr, lang),
      })),
    [lang, state.sports]
  );

  const statusFilterOptions: GenericSelectOption[] = useMemo(
    () => [
      { value: "all", label: t("academyPrograms.allStatuses") },
      { value: "Published", label: t("academyPrograms.published") },
      { value: "Draft", label: t("academyPrograms.draft") },
      { value: "Archived", label: t("academyPrograms.archived") },
    ],
    [t]
  );

  const levelOptions: GenericSelectOption[] = useMemo(
    () => [
      { value: "Beginner", label: t("academyPrograms.levelBeginner") },
      { value: "Intermediate", label: t("academyPrograms.levelIntermediate") },
      { value: "Advanced", label: t("academyPrograms.levelAdvanced") },
      { value: "Elite", label: t("academyPrograms.levelElite") },
    ],
    [t]
  );

  const genderOptions: GenericSelectOption[] = useMemo(
    () => [
      { value: "Mixed", label: t("academyPrograms.genderMixed") },
      { value: "BoysOnly", label: t("academyPrograms.genderBoysOnly") },
      { value: "GirlsOnly", label: t("academyPrograms.genderGirlsOnly") },
    ],
    [t]
  );

  const levelLabel = useCallback(
    (value: ProgramLevel) =>
      t(`academyPrograms.level${value}`, { defaultValue: value }),
    [t]
  );

  const genderLabel = useCallback(
    (value: GenderCriteria) =>
      t(`academyPrograms.gender${value}`, { defaultValue: value }),
    [t]
  );

  const statusLabel = useCallback(
    (value: ProgramStatus) => {
      if (value === "Published") return t("academyPrograms.published");
      if (value === "Draft") return t("academyPrograms.draft");
      return t("academyPrograms.archived");
    },
    [t]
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
          const sport = state.sports.find((s) => s.id === program.sportId);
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
        render: (_val, program) => (
          <CellNumeric value={program.groupsCount ?? 0} emphasize />
        ),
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
    [genderLabel, lang, levelLabel, state.sports, statusLabel, t]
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
    renderCardGridItem: (program) => {
      const sport = state.sports.find((s) => s.id === program.sportId);
      const sportName = sport
        ? preferredName(sport.nameEn, sport.nameAr, lang)
        : t("academyPrograms.multiSportFallback");
      const bgImage = getProgramImage(
        sport?.code,
        sport?.nameEn,
        program.nameEn || program.code
      );

      return (
        <div
          key={program.id}
          className="group relative flex min-h-[200px] flex-col overflow-hidden rounded-2xl border border-nx-line bg-nx-surface transition-colors hover:border-primary/40 sm:flex-row"
        >
          <div className="relative h-[160px] w-full shrink-0 overflow-hidden bg-nx-raised sm:h-auto sm:w-[190px]">
            {bgImage ? (
              <Image
                src={bgImage}
                alt={program.nameEn}
                fill
                className="object-cover object-center"
                unoptimized
              />
            ) : (
              <div className="relative flex size-full min-h-[160px] flex-col items-center justify-center overflow-hidden bg-nx-raised p-4">
                <Image
                  src="/images/academy/scripe_neon_watermark.png"
                  alt="SCRIPE"
                  fill
                  className="object-contain p-4 opacity-25"
                  unoptimized
                />
                <div className="relative z-10 flex flex-col items-center space-y-1 text-center">
                  <Activity className="size-7 text-nx-accent" aria-hidden="true" />
                  <span className="text-xs font-medium text-nx-ink">
                    {sportName}
                  </span>
                </div>
              </div>
            )}
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-nx-surface via-transparent to-transparent sm:bg-gradient-to-r" />

            <div className="absolute start-3 top-3 z-10">
              <Badge
                variant="outline"
                className="border-primary/30 bg-nx-surface font-mono text-[10px] font-semibold text-nx-accent"
              >
                {program.code}
              </Badge>
            </div>
          </div>

          <div className="flex min-w-0 flex-1 flex-col justify-between space-y-3 p-4">
            <div>
              <div className="mb-1.5 flex items-center justify-between gap-2">
                <Badge variant="outline" className="text-xs">
                  {sportName}
                </Badge>
                <Badge variant={programStatusVariant(program.status)}>
                  {statusLabel(program.status)}
                </Badge>
              </div>

              <h3 className="truncate text-base font-semibold leading-snug text-nx-ink transition-colors group-hover:text-nx-accent">
                {preferredName(program.nameEn, program.nameAr, lang)}
              </h3>

              <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-nx-ink-2">
                {preferredName(program.descriptionEn, program.descriptionAr, lang) ||
                  t("academyPrograms.defaultTrackDescription")}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 border-t border-nx-line pt-2 text-[11px] text-nx-ink-2">
              <span className="flex items-center gap-1">
                <User className="size-3.5 text-nx-ink-3" aria-hidden="true" />
                <span>
                  {t("academyPrograms.agePrefix")}{" "}
                  <strong className="font-semibold text-nx-ink tabular-nums">
                    {program.minAge}–{program.maxAge}
                  </strong>
                </span>
              </span>
              <span aria-hidden="true">•</span>
              <span className="flex items-center gap-1">
                <Award className="size-3.5 text-nx-ink-3" aria-hidden="true" />
                <span className="font-semibold text-nx-ink">
                  {levelLabel(program.level)}
                </span>
              </span>
              <span aria-hidden="true">•</span>
              <span className="flex items-center gap-1">
                <Users className="size-3.5 text-nx-ink-3" aria-hidden="true" />
                <span className="font-semibold text-nx-ink">
                  {genderLabel(program.genderCriteria)}
                </span>
              </span>
              <span aria-hidden="true">•</span>
              <span className="flex items-center gap-1">
                <Layers className="size-3.5 text-nx-ink-3" aria-hidden="true" />
                <span>
                  {t("academyPrograms.groupsPrefix")}{" "}
                  <strong className="font-semibold text-nx-accent tabular-nums">
                    {program.groupsCount ?? 0}
                  </strong>
                </span>
              </span>
            </div>

            <div className="flex items-center justify-between pt-1">
              <span className="font-mono text-[10px] text-nx-ink-2">
                v{program.version || 1} • {statusLabel(program.status)}
              </span>

              <div className="flex items-center gap-2">
                {program.status === "Draft" && vm.canPublish && (
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => requestPublishProgram(program)}
                    disabled={state.publishingId === program.id}
                    className="h-7 gap-1 px-3 text-[11px]"
                  >
                    <Check className="size-3" aria-hidden="true" />
                    <span>{t("academyPrograms.publish")}</span>
                  </Button>
                )}

                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => detailSheet.open(program.id)}
                  className="h-7 gap-1 px-3 text-xs"
                  aria-label={`${t("academyPrograms.manage")} ${preferredName(
                    program.nameEn,
                    program.nameAr,
                    lang
                  )}`}
                >
                  <span>{t("academyPrograms.manage")}</span>
                  <ArrowRight className="size-3 rtl:rotate-180" aria-hidden="true" />
                </Button>
              </div>
            </div>
          </div>
        </div>
      );
    },
  };

  return (
    <AcademyWorkspaceGate routePattern="/academy/programs">
      {!vm.canView ? (
        <div className="mx-auto max-w-xl p-8" dir={direction}>
          <Alert variant="destructive">
            <ShieldAlert className="size-5" aria-hidden="true" />
            <AlertTitle>{t("academyPrograms.accessRestrictedTitle")}</AlertTitle>
            <AlertDescription className="mt-1 text-xs">
              {t("academyPrograms.accessRestrictedDesc")}
            </AlertDescription>
          </Alert>
        </div>
      ) : (
        <div className="min-h-screen space-y-4 p-5 text-nx-ink sm:p-7" dir={direction}>
          <div className="flex items-center gap-2 text-xs font-medium text-nx-ink-2">
            <Link
              href="/academy"
              className="flex items-center gap-1 transition-colors hover:text-nx-ink"
            >
              <ArrowLeft className="size-3 rtl:rotate-180" aria-hidden="true" />
              <span>{t("academyPrograms.overviewBreadcrumb")}</span>
            </Link>
            <span aria-hidden="true">/</span>
            <span className="font-semibold text-nx-ink">{t("academyPrograms.title")}</span>
          </div>

          <PageHeader
            icon={Layers}
            title={t("academyPrograms.title")}
            description={t("academyPrograms.subtitle")}
            actions={
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleExportCsv}
                  disabled={vm.items.length === 0}
                  className="gap-1.5 text-xs"
                >
                  <Download className="size-3.5" aria-hidden="true" />
                  <span>{t("academyPrograms.exportCsv")}</span>
                </Button>

                {vm.canCreate && (
                  <Button
                    type="button"
                    size="sm"
                    onClick={openCreateDialog}
                    className="gap-1.5 text-xs"
                  >
                    <Plus className="size-3.5" aria-hidden="true" />
                    <span>{t("academyPrograms.createProgram")}</span>
                  </Button>
                )}
              </div>
            }
          />

          {state.sportsError && (
            <Alert variant="default">
              <AlertCircle className="size-4" aria-hidden="true" />
              <AlertDescription className="text-xs">
                {t("academyPrograms.taxonomyUnavailable")}
              </AlertDescription>
            </Alert>
          )}

          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            {sportTabs.map((tab) => {
              const isActive = selectedSportTab === tab.id;
              return (
                <Button
                  key={tab.id}
                  type="button"
                  size="sm"
                  variant={isActive ? "default" : "outline"}
                  onClick={() => setSelectedSportTab(tab.id)}
                  className="shrink-0 text-xs"
                >
                  {tab.label}
                </Button>
              );
            })}
          </div>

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

          <ConfirmationDialog
            open={publishConfirmation.isOpen}
            onOpenChange={(open) => {
              if (!open) publishConfirmation.cancel();
            }}
            onConfirm={() => void publishConfirmation.execute()}
            title={publishConfirmation.options?.title || t("academyPrograms.publishConfirmTitle")}
            description={
              publishConfirmation.options?.description || t("academyPrograms.publishConfirm")
            }
            confirmText={
              publishConfirmation.options?.confirmButtonText || t("academyPrograms.publish")
            }
            cancelText={t("academyPrograms.cancel")}
            variant={publishConfirmation.options?.variant || "default"}
            isLoading={publishConfirmation.isPending}
            preventAutoClose
          />

          <Dialog
            open={state.isCreateOpen}
            onOpenChange={(open) => (open ? openCreateDialog() : closeCreateDialog())}
          >
            <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2">
                  <Plus className="size-5 text-nx-accent" aria-hidden="true" />
                  {t("academyPrograms.createTitle")}
                </DialogTitle>
                <DialogDescription>
                  {t("academyPrograms.createDescription")}
                </DialogDescription>
              </DialogHeader>

              <form onSubmit={handleSubmit} className="space-y-3 text-xs">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label>{t("academyPrograms.sport")}</Label>
                    <GenericSelect
                      searchable
                      options={sportOptions}
                      value={sportId}
                      onValueChange={(val: string | string[]) => setSportId(val as string)}
                      placeholder={t("academyPrograms.selectSport")}
                      loading={state.stage === "loading"}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="prog-code">{t("academyPrograms.code")}</Label>
                    <Input
                      id="prog-code"
                      required
                      value={code}
                      onChange={(e) => setCode(e.target.value.toUpperCase())}
                      placeholder={t("academyPrograms.codePlaceholder")}
                      className="font-mono uppercase"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="prog-name-en">{t("academyPrograms.nameEn")}</Label>
                    <Input
                      id="prog-name-en"
                      required
                      value={nameEn}
                      onChange={(e) => setNameEn(e.target.value)}
                      placeholder={t("academyPrograms.nameEnPlaceholder")}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="prog-name-ar">{t("academyPrograms.nameAr")}</Label>
                    <Input
                      id="prog-name-ar"
                      required
                      dir="rtl"
                      value={nameAr}
                      onChange={(e) => setNameAr(e.target.value)}
                      placeholder={t("academyPrograms.nameArPlaceholder")}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label>{t("academyPrograms.level")}</Label>
                    <GenericSelect
                      options={levelOptions}
                      value={level}
                      onValueChange={(val: string | string[]) =>
                        setLevel(val as ProgramLevel)
                      }
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label>{t("academyPrograms.genderCriteria")}</Label>
                    <GenericSelect
                      options={genderOptions}
                      value={genderCriteria}
                      onValueChange={(val: string | string[]) =>
                        setGenderCriteria(val as GenderCriteria)
                      }
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <Label htmlFor="prog-min-age">{t("academyPrograms.minAge")}</Label>
                    <Input
                      id="prog-min-age"
                      type="number"
                      min={4}
                      max={25}
                      value={minAge}
                      onChange={(e) => setMinAge(Number(e.target.value))}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="prog-max-age">{t("academyPrograms.maxAge")}</Label>
                    <Input
                      id="prog-max-age"
                      type="number"
                      min={4}
                      max={25}
                      value={maxAge}
                      onChange={(e) => setMaxAge(Number(e.target.value))}
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="prog-desc-en">{t("academyPrograms.descriptionEn")}</Label>
                  <Textarea
                    id="prog-desc-en"
                    rows={2}
                    value={descriptionEn}
                    onChange={(e) => setDescriptionEn(e.target.value)}
                    placeholder={t("academyPrograms.descriptionPlaceholder")}
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="prog-desc-ar">{t("academyPrograms.descriptionAr")}</Label>
                  <Textarea
                    id="prog-desc-ar"
                    rows={2}
                    dir="rtl"
                    value={descriptionAr}
                    onChange={(e) => setDescriptionAr(e.target.value)}
                    placeholder={t("academyPrograms.descriptionPlaceholder")}
                  />
                </div>

                {state.errorMessage && (
                  <Alert variant="destructive">
                    <AlertDescription>{state.errorMessage}</AlertDescription>
                  </Alert>
                )}

                <DialogFooter className="pt-3">
                  <Button type="button" variant="outline" onClick={closeCreateDialog}>
                    {t("academyPrograms.cancel")}
                  </Button>
                  <Button type="submit" disabled={!isFormValid || state.submitting}>
                    {state.submitting
                      ? t("academyPrograms.saving")
                      : t("academyPrograms.save")}
                  </Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>

          <DetailSheet
            open={detailSheet.isOpen && Boolean(selectedProgram)}
            onOpenChange={detailSheet.onOpenChange}
            title={
              selectedProgram
                ? preferredName(selectedProgram.nameEn, selectedProgram.nameAr, lang)
                : t("academyPrograms.drawer.subtitle")
            }
            description={t("academyPrograms.drawer.subtitle")}
            width="lg"
          >
            {selectedProgram && (
              <>
                <DetailSheetHeader>
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="outline" className="font-mono text-[11px] text-nx-accent">
                      {selectedProgram.code}
                    </Badge>
                    <Badge
                      variant={programStatusVariant(selectedProgram.status)}
                    >
                      {statusLabel(selectedProgram.status)}
                    </Badge>
                    <span className="font-mono text-[10px] text-nx-ink-2">
                      v{selectedProgram.version || 1}
                    </span>
                  </div>
                  <h2 className="mt-1.5 truncate text-lg font-semibold text-nx-ink">
                    {preferredName(selectedProgram.nameEn, selectedProgram.nameAr, lang)}
                  </h2>
                </DetailSheetHeader>

                <DetailSheetBody className="space-y-5 p-5 text-xs">
                  {(() => {
                    const selSport = state.sports.find(
                      (s) => s.id === selectedProgram.sportId
                    );
                    const drawerImage = getProgramImage(
                      selSport?.code,
                      selSport?.nameEn,
                      selectedProgram.nameEn || selectedProgram.code
                    );
                    return (
                      <div className="flex items-center gap-4 rounded-xl border border-nx-line bg-nx-raised p-4">
                        <div className="relative size-20 shrink-0 overflow-hidden rounded-xl border border-nx-line bg-nx-surface">
                          {drawerImage ? (
                            <Image
                              src={drawerImage}
                              alt={selectedProgram.nameEn}
                              fill
                              className="object-cover"
                              unoptimized
                            />
                          ) : (
                            <div className="relative flex size-full flex-col items-center justify-center bg-nx-surface p-2">
                              <Activity
                                className="size-6 text-nx-accent"
                                aria-hidden="true"
                              />
                            </div>
                          )}
                        </div>
                        <div className="min-w-0 space-y-1">
                          <div className="flex items-center gap-2">
                            <span className="font-semibold text-nx-ink">
                              {selSport
                                ? preferredName(selSport.nameEn, selSport.nameAr, lang)
                                : t("academyPrograms.multiSportFallback")}
                            </span>
                            <span className="text-nx-ink-2" aria-hidden="true">
                              •
                            </span>
                            <span className="font-semibold text-nx-accent">
                              {levelLabel(selectedProgram.level)}
                            </span>
                          </div>
                          <p className="line-clamp-2 text-[11px] leading-relaxed text-nx-ink-2">
                            {preferredName(
                              selectedProgram.descriptionEn,
                              selectedProgram.descriptionAr,
                              lang
                            ) || t("academyPrograms.defaultTrackDescription")}
                          </p>
                        </div>
                      </div>
                    );
                  })()}

                  <div>
                    <h4 className="mb-2.5 text-xs font-semibold text-nx-ink-2">
                      {t("academyPrograms.drawer.parametersTitle")}
                    </h4>
                    <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                      <div className="space-y-1 rounded-xl border border-nx-line bg-nx-surface p-3">
                        <div className="text-[11px] font-medium text-nx-ink-2">
                          {t("academyPrograms.ageRange")}
                        </div>
                        <div className="text-base font-semibold text-nx-ink tabular-nums">
                          {selectedProgram.minAge}–{selectedProgram.maxAge}{" "}
                          <span className="text-[11px] font-normal text-nx-ink-2">
                            {t("academyPrograms.ageUnit")}
                          </span>
                        </div>
                      </div>
                      <div className="space-y-1 rounded-xl border border-nx-line bg-nx-surface p-3">
                        <div className="text-[11px] font-medium text-nx-ink-2">
                          {t("academyPrograms.drawer.skillLevel")}
                        </div>
                        <div className="text-base font-semibold text-nx-ink">
                          {levelLabel(selectedProgram.level)}
                        </div>
                      </div>
                      <div className="space-y-1 rounded-xl border border-nx-line bg-nx-surface p-3">
                        <div className="text-[11px] font-medium text-nx-ink-2">
                          {t("academyPrograms.genderCriteria")}
                        </div>
                        <div className="text-base font-semibold text-nx-ink">
                          {genderLabel(selectedProgram.genderCriteria)}
                        </div>
                      </div>
                      <div className="space-y-1 rounded-xl border border-nx-line bg-nx-surface p-3">
                        <div className="text-[11px] font-medium text-nx-ink-2">
                          {t("academyPrograms.drawer.activeGroups")}
                        </div>
                        <div className="text-base font-semibold text-nx-accent tabular-nums">
                          {selectedProgram.groupsCount ?? 0}
                        </div>
                      </div>
                    </div>
                  </div>

                  <div>
                    <div className="mb-2.5 flex items-center justify-between">
                      <h4 className="text-xs font-semibold text-nx-ink-2">
                        {t("academyPrograms.drawer.offeringsTitle")} (
                        {selectedProgramOfferings.length})
                      </h4>
                      <Link
                        href={`/academy/offerings?programId=${encodeURIComponent(
                          selectedProgram.id
                        )}`}
                        className="flex items-center gap-1 text-[11px] font-semibold text-nx-accent hover:underline"
                      >
                        <span>{t("academyPrograms.drawer.viewAllOfferings")}</span>
                        <ArrowRight className="size-3 rtl:rotate-180" aria-hidden="true" />
                      </Link>
                    </div>

                    {state.loadingOfferings ? (
                      <div className="rounded-xl border border-nx-line bg-nx-raised p-8 text-center">
                        <LoadingSpinner size="sm" />
                        <p className="mt-2 text-xs text-nx-ink-2">
                          {t("academyPrograms.drawer.loadingOfferings")}
                        </p>
                      </div>
                    ) : selectedProgramOfferings.length === 0 ? (
                      <div className="space-y-2 rounded-xl border border-dashed border-nx-line bg-nx-surface p-6 text-center">
                        <CalendarDays
                          className="mx-auto size-8 text-nx-ink-3"
                          aria-hidden="true"
                        />
                        <h5 className="text-xs font-semibold text-nx-ink">
                          {t("academyPrograms.drawer.noOfferingsTitle")}
                        </h5>
                        <p className="mx-auto max-w-sm text-[11px] text-nx-ink-2">
                          {t("academyPrograms.drawer.noOfferingsDesc")}
                        </p>
                        {vm.canCreate && (
                          <div className="pt-2">
                            <Button
                              type="button"
                              size="sm"
                              onClick={() =>
                                router.push(
                                  `/academy/offerings?programId=${encodeURIComponent(
                                    selectedProgram.id
                                  )}&create=true`
                                )
                              }
                              className="h-7 gap-1 px-3 text-[11px]"
                            >
                              <Plus className="size-3" aria-hidden="true" />
                              {t("academyPrograms.drawer.createOfferingForProgram")}
                            </Button>
                          </div>
                        )}
                      </div>
                    ) : (
                      <div className="space-y-2.5">
                        {selectedProgramOfferings.map((offering) => (
                          <div
                            key={offering.id}
                            className="flex items-center justify-between gap-3 rounded-xl border border-nx-line bg-nx-surface p-3.5 transition-colors hover:border-primary/40"
                          >
                            <div className="min-w-0 space-y-0.5">
                              <div className="flex items-center gap-2">
                                <h5 className="truncate text-xs font-bold text-nx-ink">
                                  {preferredName(offering.nameEn, offering.nameAr, lang)}
                                </h5>
                                <Badge variant="outline">
                                  {offering.status}
                                </Badge>
                              </div>
                              <div className="flex flex-wrap items-center gap-3 text-[11px] text-nx-ink-2">
                                {offering.startDate && offering.endDate && (
                                  <>
                                    <span className="font-mono">
                                      {offering.startDate} → {offering.endDate}
                                    </span>
                                    <span aria-hidden="true">•</span>
                                  </>
                                )}
                                <span>
                                  {t("academyPrograms.drawer.enrolledCapacity")}{" "}
                                  <strong className="text-nx-ink">
                                    {offering.enrolledCount} / {offering.maxCapacity}
                                  </strong>
                                </span>
                              </div>
                            </div>
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              onClick={() =>
                                router.push(
                                  `/academy/offerings?programId=${encodeURIComponent(
                                    selectedProgram.id
                                  )}`
                                )
                              }
                              className="h-7 shrink-0 gap-1 px-2.5 text-[10px]"
                            >
                              <ExternalLink className="size-3" aria-hidden="true" />
                              {t("academyPrograms.drawer.openOffering")}
                            </Button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="space-y-2 rounded-xl border border-nx-line bg-nx-raised p-3.5 text-[11px] text-nx-ink-2">
                    <div className="flex items-center justify-between">
                      <span>{t("academyPrograms.drawer.programIdLabel")}</span>
                      <span className="font-mono text-[10px] text-nx-ink">
                        {selectedProgram.id}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span>{t("academyPrograms.drawer.sportIdLabel")}</span>
                      <span className="font-mono text-[10px] text-nx-ink">
                        {selectedProgram.sportId}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span>{t("academyPrograms.drawer.lifecycleStatusLabel")}</span>
                      <span className="font-semibold text-nx-ink">
                        {statusLabel(selectedProgram.status)} (v{selectedProgram.version || 1})
                      </span>
                    </div>
                  </div>
                </DetailSheetBody>

                <DetailSheetFooter>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={detailSheet.close}
                    className="me-auto"
                  >
                    {t("academyPrograms.close")}
                  </Button>

                  {selectedProgram.status === "Draft" && vm.canPublish && (
                    <Button
                      type="button"
                      variant="secondary"
                      onClick={() => requestPublishProgram(selectedProgram)}
                      disabled={state.publishingId === selectedProgram.id}
                      className="gap-1.5"
                    >
                      <Check className="size-3.5" aria-hidden="true" />
                      <span>
                        {state.publishingId === selectedProgram.id
                          ? t("academyPrograms.publishing")
                          : t("academyPrograms.publishProgram")}
                      </span>
                    </Button>
                  )}

                  <Button
                    type="button"
                    onClick={() =>
                      router.push(
                        `/academy/offerings?programId=${encodeURIComponent(
                          selectedProgram.id
                        )}`
                      )
                    }
                    className="gap-1.5"
                  >
                    <Layers className="size-3.5" aria-hidden="true" />
                    <span>{t("academyPrograms.drawer.manageOfferings")}</span>
                  </Button>
                </DetailSheetFooter>
              </>
            )}
          </DetailSheet>
        </div>
      )}
    </AcademyWorkspaceGate>
  );
}
