"use client";

import { useState, useEffect, useMemo, useCallback, type FormEvent } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  CalendarDays,
  Plus,
  RefreshCw,
  ShieldAlert,
  ArrowLeft,
  Users,
  MapPin,
  Eye,
  AlertCircle,
} from "lucide-react";
import { useI18n } from "@core/providers/i18n-provider";
import { useModuleLocales } from "@core/hooks/use-module-locales";
import { useDetailSheetUrlState } from "@core/hooks/use-detail-sheet-url-state";
import { CellDate, CellIdentity, CellNumeric, CellStatusDot } from "@core/crud/cells";
import {
  GenericCrudView,
  type CrudAction,
  type CrudColumn,
  type CrudConfig,
  type StatGridItem,
} from "@core/crud/components/generic-crud-view";
import { GenericSelect, type GenericSelectOption } from "@core/crud/components/generic-select";
import { PageHeader } from "@core/ui/page-header";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@core/ui/card";
import { Button } from "@core/ui/button";
import { Input } from "@core/ui/input";
import { Label } from "@core/ui/label";
import { Badge } from "@core/ui/badge";
import { Alert, AlertTitle, AlertDescription } from "@core/ui/alert";
import { EmptyState } from "@core/ui/empty-state";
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
import { AcademyWorkspaceGate, preferredName } from "@modules/academy/shared";
import type { OfferingStatus, ProgramOffering } from "../../domain/entities/ProgramOffering";
import { useProgramOfferingsViewModel } from "../viewmodels/useProgramOfferingsViewModel";

function offeringStatusVariant(
  status: OfferingStatus
): "default" | "secondary" | "destructive" | "outline" {
  switch (status) {
    case "OpenForEnrollment":
    case "InProgress":
      return "default";
    case "Cancelled":
      return "destructive";
    case "Completed":
      return "secondary";
    default:
      return "outline";
  }
}

export function ProgramOfferingsView() {
  useModuleLocales(() => import("../../../locales"), "academy.offerings");
  const { t, language, direction } = useI18n();
  const lang = language === "ar" ? "ar" : "en";
  const router = useRouter();
  const searchParams = useSearchParams();
  const seasonFilter = searchParams?.get("seasonId") ?? null;
  const programFilter = searchParams?.get("programId") ?? null;
  const createParam = searchParams?.get("create");

  const vm = useProgramOfferingsViewModel(
    undefined,
    undefined,
    seasonFilter,
    programFilter
  );
  const { state, openCreateDialog, closeCreateDialog, createOffering, reload } = vm;
  const detailSheet = useDetailSheetUrlState({ paramName: "offeringId" });

  // Form State
  const [programId, setProgramId] = useState("");
  const [branchId, setBranchId] = useState("");
  const [seasonId, setSeasonId] = useState("");
  const [externalLocationId, setExternalLocationId] = useState("");
  const [nameEn, setNameEn] = useState("");
  const [nameAr, setNameAr] = useState("");
  const [startDate, setStartDate] = useState("2026-09-01");
  const [endDate, setEndDate] = useState("2026-12-15");
  const [maxCapacity, setMaxCapacity] = useState(25);
  const [minCapacity, setMinCapacity] = useState(5);

  const effectiveProgramId = programId || programFilter || "";
  const effectiveSeasonId = seasonId || seasonFilter || "";
  const effectiveBranchId = branchId || state.branches[0]?.id || "";

  useEffect(() => {
    if (createParam === "true" && vm.canCreate) {
      openCreateDialog();
    }
  }, [createParam, openCreateDialog, vm.canCreate]);

  const programOptions: GenericSelectOption[] = useMemo(
    () =>
      state.programs.map((program) => ({
        value: program.id,
        label: `${preferredName(program.nameEn, program.nameAr, lang)} (${program.code})`,
      })),
    [lang, state.programs]
  );

  const seasonOptions: GenericSelectOption[] = useMemo(
    () =>
      state.seasons.map((season) => {
        const code =
          season.code ||
          season.termCode ||
          (season.startDate ? `ACAD-${new Date(season.startDate).getUTCFullYear()}` : "");
        const name = preferredName(season.nameEn, season.nameAr, lang);
        return {
          value: season.id,
          label: code ? `${name} (${code})` : name,
        };
      }),
    [lang, state.seasons]
  );

  const branchOptions: GenericSelectOption[] = useMemo(
    () =>
      state.branches.map((branch) => ({
        value: branch.id,
        label: preferredName(branch.nameEn, branch.nameAr, lang),
      })),
    [lang, state.branches]
  );

  const locationOptions: GenericSelectOption[] = useMemo(
    () => [
      { value: "", label: t("academyOfferings.dialog.locationNone") },
      ...state.locations.map((loc) => ({
        value: loc.id,
        label: loc.city
          ? `${preferredName(loc.nameEn, loc.nameAr, lang)} - ${loc.city}`
          : preferredName(loc.nameEn, loc.nameAr, lang),
      })),
    ],
    [lang, state.locations, t]
  );

  const resolveBranchLabel = useCallback(
    (targetBranchId: string) =>
      branchOptions.find((branch) => branch.value === targetBranchId)?.label ||
      t("academyOfferings.branchFallbackPrefix"),
    [branchOptions, t]
  );

  const kpiCards: StatGridItem[] = useMemo(() => {
    const list = vm.items;
    const openCount = list.filter((item) => item.status === "OpenForEnrollment").length;
    const inProgressCount = list.filter((item) => item.status === "InProgress").length;
    const totalEnrolled = list.reduce((sum, item) => sum + item.enrolledCount, 0);
    return [
      {
        label: t("academyOfferings.kpiTotal"),
        value: list.length,
        featured: true,
      },
      {
        label: t("academyOfferings.kpiOpen"),
        value: openCount,
      },
      {
        label: t("academyOfferings.kpiInProgress"),
        value: inProgressCount,
      },
      {
        label: t("academyOfferings.kpiEnrolled"),
        value: totalEnrolled,
      },
    ];
  }, [t, vm.items]);

  const columns: CrudColumn<ProgramOffering>[] = useMemo(
    () => [
      {
        key: "nameEn",
        label: t("academyOfferings.columns.name"),
        sortable: true,
        locked: true,
        priority: "core",
        render: (_value, offering) => (
          <CellIdentity
            primary={preferredName(offering.nameEn, offering.nameAr, lang)}
            secondary={programOptions.find((p) => p.value === offering.programId)?.label || "—"}
          />
        ),
      },
      {
        key: "branchId",
        label: t("academyOfferings.columns.branch"),
        sortable: true,
        priority: "secondary",
        render: (_value, offering) => (
          <span className="inline-flex items-center gap-1.5 text-xs text-nx-ink-2">
            <MapPin className="size-3.5 shrink-0" aria-hidden="true" />
            {resolveBranchLabel(offering.branchId)}
          </span>
        ),
      },
      {
        key: "startDate",
        label: t("academyOfferings.columns.dates"),
        sortable: true,
        priority: "secondary",
        render: (_value, offering) => (
          <span className="inline-flex items-center gap-1 text-xs text-nx-ink-2 tabular-nums">
            <CellDate value={offering.startDate} format="short" />
            <span>→</span>
            <CellDate value={offering.endDate} format="short" />
          </span>
        ),
      },
      {
        key: "enrolledCount",
        label: t("academyOfferings.columns.capacity"),
        sortable: true,
        priority: "core",
        numeric: true,
        align: "end",
        render: (_value, offering) => (
          <CellNumeric
            value={offering.enrolledCount}
            suffix={` / ${offering.maxCapacity}`}
            emphasize
          />
        ),
      },
      {
        key: "status",
        label: t("academyOfferings.columns.status"),
        sortable: true,
        priority: "core",
        render: (_value, offering) => {
          const variant = offeringStatusVariant(offering.status);
          const tone =
            variant === "default"
              ? "success"
              : variant === "secondary"
                ? "info"
                : "neutral";
          return (
            <CellStatusDot
              label={t(`academyOfferings.statuses.${offering.status}`, {
                defaultValue: offering.status,
              })}
              tone={tone}
            />
          );
        },
      },
    ],
    [lang, programOptions, resolveBranchLabel, t]
  );

  const selectedOffering = useMemo(
    () => state.offerings.find((item) => item.id === detailSheet.selectedId) ?? null,
    [detailSheet.selectedId, state.offerings]
  );

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (
      !effectiveProgramId ||
      !effectiveBranchId ||
      !effectiveSeasonId ||
      !nameEn.trim() ||
      !nameAr.trim()
    )
      return;

    const ok = await createOffering({
      programId: effectiveProgramId,
      branchId: effectiveBranchId,
      seasonId: effectiveSeasonId,
      externalLocationId: externalLocationId || null,
      nameEn: nameEn.trim(),
      nameAr: nameAr.trim(),
      startDate,
      endDate,
      maxCapacity: Number(maxCapacity),
      minCapacity: Number(minCapacity),
    });

    if (ok) {
      setNameEn("");
      setNameAr("");
    }
  };

  const crudConfig: CrudConfig<ProgramOffering> = {
    tableId: "academy.offerings",
    defaultSummaryCollapsed: true,
    titleKey: "academyOfferings.title",
    subtitleKey: "academyOfferings.subtitle",
    resource: "academy.offerings",
    hidePageHeader: true,
    hideAddButton: true,
    hideActionButtons: true,
    stickyActions: true,
    viewModes: ["Table", "CardGrid"],
    defaultView: "Table",
    viewSwitchPosition: "toolbar",
    integratedToolbar: true,
    kpiStyle: "compact",
    kpiCollapsible: true,
    enableDensityToggle: true,
    kpiCards,
    searchConfig: {
      enabled: true,
      placeholder: t("academyOfferings.searchPlaceholder"),
    },
    permissions: {
      canView: vm.canView,
      canCreate: vm.canCreate,
      canUpdate: false,
      canDelete: false,
    },
    columns,
    getItemDisplayName: (offering) => preferredName(offering.nameEn, offering.nameAr, lang),
    getActions: (): CrudAction<ProgramOffering>[] => [
      {
        label: t("academyOfferings.viewDetails"),
        icon: <Eye className="size-3.5" aria-hidden="true" />,
        onClick: (offering) => detailSheet.open(offering.id),
      },
    ],
    customTableProps: {
      selectedRowId: detailSheet.selectedId ?? undefined,
      onRowClick: (offering: ProgramOffering) => detailSheet.open(offering.id),
      searchValue: vm.searchValue,
      onSearch: vm.handleSearchChange,
      searchPlaceholder: t("academyOfferings.searchPlaceholder"),
    },
    renderCardGridItem: (offering, actions) => (
      <Card
        key={offering.id}
        className="border border-nx-line bg-nx-surface transition-colors hover:border-primary/40"
      >
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between gap-2">
            <Badge variant={offeringStatusVariant(offering.status)}>
              {t(`academyOfferings.statuses.${offering.status}`, {
                defaultValue: offering.status,
              })}
            </Badge>
            <span className="font-mono text-[11px] text-nx-ink-3">
              {offering.startDate} → {offering.endDate}
            </span>
          </div>
          <CardTitle className="mt-2 text-base font-bold text-nx-ink">
            {preferredName(offering.nameEn, offering.nameAr, lang)}
          </CardTitle>
          <CardDescription className="flex items-center gap-1.5 text-xs text-nx-ink-2">
            <MapPin className="size-3 shrink-0" aria-hidden="true" />
            {resolveBranchLabel(offering.branchId)}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3 pt-0">
          <div className="flex items-center justify-between rounded border border-nx-line bg-nx-raised p-2.5 text-xs">
            <div className="flex items-center gap-1.5 text-nx-ink-2">
              <Users className="size-3.5" aria-hidden="true" />
              <span>{t("academyOfferings.enrolledCapacityLabel")}</span>
            </div>
            <span className="font-semibold text-nx-ink">
              {offering.enrolledCount} / {offering.maxCapacity}
            </span>
          </div>
          {actions}
        </CardContent>
      </Card>
    ),
  };

  const emptyTitle = programFilter
    ? t("academyOfferings.emptyProgramTitle")
    : seasonFilter
      ? t("academyOfferings.emptySeasonTitle")
      : t("academyOfferings.emptyTitle");

  const emptyDescription = programFilter
    ? t("academyOfferings.emptyProgramDesc")
    : seasonFilter
      ? t("academyOfferings.emptySeasonDesc")
      : t("academyOfferings.emptyDesc");

  const emptyStateNode = (
    <EmptyState
      icon={CalendarDays}
      title={emptyTitle}
      description={emptyDescription}
      action={
        vm.canCreate ? (
          <Button
            type="button"
            size="sm"
            onClick={openCreateDialog}
            disabled={state.branches.length === 0}
            className="gap-2 text-xs"
          >
            <Plus className="size-3.5" aria-hidden="true" />
            {t("academyOfferings.addFirstOffering")}
          </Button>
        ) : undefined
      }
    />
  );

  return (
    <AcademyWorkspaceGate routePattern="/academy/offerings">
      {!vm.canView ? (
        <div className="mx-auto my-12 max-w-xl p-6" dir={direction}>
          <Alert variant="destructive">
            <ShieldAlert className="size-4" aria-hidden="true" />
            <AlertTitle className="font-semibold text-nx-ink">
              {t("academyOfferings.accessRestrictedTitle")}
            </AlertTitle>
            <AlertDescription className="mt-2 text-xs text-nx-ink-2">
              {t("academyOfferings.accessRestrictedDesc")}
            </AlertDescription>
          </Alert>
        </div>
      ) : (
        <div className="mx-auto max-w-[1440px] space-y-6 p-4 sm:p-6" dir={direction}>
          <PageHeader
            icon={CalendarDays}
            title={t("academyOfferings.title")}
            description={t("academyOfferings.subtitle")}
            actions={
              <div className="flex flex-wrap items-center gap-2">
                <Button asChild variant="outline" size="sm" className="gap-1.5 text-xs">
                  <Link href="/academy">
                    <ArrowLeft className="size-3.5" aria-hidden="true" />
                    {t("academyOfferings.operationsHub")}
                  </Link>
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => void reload()}
                  disabled={state.stage === "loading"}
                  className="gap-1.5 text-xs"
                >
                  <RefreshCw
                    className={`size-3.5 ${state.stage === "loading" ? "animate-spin" : ""}`}
                    aria-hidden="true"
                  />
                  {t("academyOfferings.refresh")}
                </Button>
                {vm.canCreate && (
                  <Button
                    type="button"
                    size="sm"
                    onClick={openCreateDialog}
                    className="gap-1.5 text-xs"
                  >
                    <Plus className="size-3.5" aria-hidden="true" />
                    {t("academyOfferings.createOffering")}
                  </Button>
                )}
              </div>
            }
          />

          {seasonFilter && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-primary/20 bg-nx-accent-wash p-3 text-xs">
              <div className="flex items-center gap-2 text-nx-ink">
                <span className="font-semibold text-nx-accent">
                  {t("academyOfferings.filteredBySeason")}
                </span>
                <span className="font-mono text-nx-ink-2">
                  {seasonOptions.find((s) => s.value === seasonFilter)?.label || seasonFilter}
                </span>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  router.push(
                    programFilter
                      ? `/academy/offerings?programId=${encodeURIComponent(programFilter)}`
                      : "/academy/offerings"
                  );
                }}
                className="h-7 text-[11px]"
              >
                {t("academyOfferings.clearFilter")}
              </Button>
            </div>
          )}

          {programFilter && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-primary/20 bg-nx-accent-wash p-3 text-xs">
              <div className="flex items-center gap-2 text-nx-ink">
                <span className="font-semibold text-nx-accent">
                  {t("academyOfferings.filteredByProgram")}
                </span>
                <span className="font-mono text-nx-ink-2">
                  {programOptions.find((p) => p.value === programFilter)?.label || programFilter}
                </span>
                <span className="text-nx-ink-2">
                  ({vm.items.length} {t("academyOfferings.offeringsCountSuffix")})
                </span>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  router.push(
                    seasonFilter
                      ? `/academy/offerings?seasonId=${encodeURIComponent(seasonFilter)}`
                      : "/academy/offerings"
                  );
                }}
                className="h-7 text-[11px]"
              >
                {t("academyOfferings.clearFilter")}
              </Button>
            </div>
          )}

          {state.stage === "error" && state.errorMessage && (
            <Alert variant="destructive" className="flex items-center justify-between gap-3">
              <div className="flex items-start gap-2">
                <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                <div>
                  <AlertTitle>{t("academyOfferings.errorTitle")}</AlertTitle>
                  <AlertDescription>{state.errorMessage}</AlertDescription>
                </div>
              </div>
              <Button type="button" variant="outline" size="sm" onClick={() => void reload()}>
                {t("academyOfferings.retry")}
              </Button>
            </Alert>
          )}

          <GenericCrudView<ProgramOffering>
            config={crudConfig}
            columns={columns}
            viewModel={vm}
            pagination={vm.pagination}
            emptyState={emptyStateNode}
          />

          <DetailSheet
            open={detailSheet.isOpen && Boolean(selectedOffering)}
            onOpenChange={detailSheet.onOpenChange}
            title={
              selectedOffering
                ? preferredName(selectedOffering.nameEn, selectedOffering.nameAr, lang)
                : t("academyOfferings.detail.subtitle")
            }
            description={t("academyOfferings.detail.subtitle")}
            width="md"
          >
            {selectedOffering && (
              <>
                <DetailSheetHeader>
                  <div className="flex items-center justify-between gap-2">
                    <Badge
                      variant={offeringStatusVariant(selectedOffering.status)}
                    >
                      {t(`academyOfferings.statuses.${selectedOffering.status}`, {
                        defaultValue: selectedOffering.status,
                      })}
                    </Badge>
                    <span className="font-mono text-xs text-nx-ink-2">
                      {selectedOffering.startDate} → {selectedOffering.endDate}
                    </span>
                  </div>
                  <h2 className="mt-2 text-lg font-bold text-nx-ink">
                    {preferredName(selectedOffering.nameEn, selectedOffering.nameAr, lang)}
                  </h2>
                  <p className="mt-0.5 text-xs text-nx-ink-2">
                    {t("academyOfferings.detail.subtitle")}
                  </p>
                </DetailSheetHeader>
                <DetailSheetBody className="space-y-4 p-6">
                  <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <dt className="text-xs text-nx-ink-2">
                        {t("academyOfferings.detail.program")}
                      </dt>
                      <dd className="mt-1 text-sm font-medium text-nx-ink">
                        {programOptions.find((p) => p.value === selectedOffering.programId)
                          ?.label || selectedOffering.programId}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs text-nx-ink-2">
                        {t("academyOfferings.detail.season")}
                      </dt>
                      <dd className="mt-1 text-sm font-medium text-nx-ink">
                        {seasonOptions.find((s) => s.value === selectedOffering.seasonId)
                          ?.label || selectedOffering.seasonId}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs text-nx-ink-2">
                        {t("academyOfferings.detail.branch")}
                      </dt>
                      <dd className="mt-1 text-sm font-medium text-nx-ink">
                        {resolveBranchLabel(selectedOffering.branchId)}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs text-nx-ink-2">
                        {t("academyOfferings.detail.location")}
                      </dt>
                      <dd className="mt-1 text-sm font-medium text-nx-ink">
                        {selectedOffering.externalLocationId
                          ? locationOptions.find(
                              (loc) => loc.value === selectedOffering.externalLocationId
                            )?.label || selectedOffering.externalLocationId
                          : t("academyOfferings.dialog.locationNone")}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs text-nx-ink-2">
                        {t("academyOfferings.detail.termWindow")}
                      </dt>
                      <dd className="mt-1 font-mono text-xs font-medium text-nx-ink">
                        {selectedOffering.startDate} → {selectedOffering.endDate}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs text-nx-ink-2">
                        {t("academyOfferings.detail.capacity")}
                      </dt>
                      <dd className="mt-1 text-sm font-medium text-nx-ink">
                        {selectedOffering.enrolledCount} / {selectedOffering.maxCapacity} (
                        {t("academyOfferings.detail.minLabel")}: {selectedOffering.minCapacity},{" "}
                        {t("academyOfferings.detail.maxLabel")}: {selectedOffering.maxCapacity})
                      </dd>
                    </div>
                  </dl>
                </DetailSheetBody>
                <DetailSheetFooter>
                  <Button type="button" variant="outline" onClick={detailSheet.close}>
                    {t("academyOfferings.close")}
                  </Button>
                </DetailSheetFooter>
              </>
            )}
          </DetailSheet>

          <Dialog
            open={state.isCreateOpen}
            onOpenChange={(open) => (open ? openCreateDialog() : closeCreateDialog())}
          >
            <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>{t("academyOfferings.dialog.title")}</DialogTitle>
                <DialogDescription>{t("academyOfferings.dialog.description")}</DialogDescription>
              </DialogHeader>

              {state.branchesError && (
                <Alert variant="destructive">
                  <AlertCircle className="size-4" aria-hidden="true" />
                  <AlertDescription className="text-xs">
                    {state.branchesError}
                  </AlertDescription>
                </Alert>
              )}

              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label>{t("academyOfferings.dialog.programLabel")}</Label>
                    <GenericSelect
                      searchable
                      options={programOptions}
                      value={effectiveProgramId}
                      onValueChange={(val: string | string[]) => setProgramId(val as string)}
                      placeholder={t("academyOfferings.dialog.programPlaceholder")}
                      loading={state.loadingSelectors}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label>{t("academyOfferings.dialog.seasonLabel")}</Label>
                    <GenericSelect
                      searchable
                      options={seasonOptions}
                      value={effectiveSeasonId}
                      onValueChange={(val: string | string[]) => setSeasonId(val as string)}
                      placeholder={t("academyOfferings.dialog.seasonPlaceholder")}
                      loading={state.loadingSelectors}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label>{t("academyOfferings.dialog.branchLabel")}</Label>
                    <GenericSelect
                      searchable
                      options={branchOptions}
                      value={effectiveBranchId}
                      onValueChange={(val: string | string[]) => setBranchId(val as string)}
                      placeholder={t("academyOfferings.dialog.branchPlaceholder")}
                      loading={state.loadingSelectors}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label>{t("academyOfferings.dialog.locationLabel")}</Label>
                    <GenericSelect
                      searchable
                      options={locationOptions}
                      value={externalLocationId}
                      onValueChange={(val: string | string[]) =>
                        setExternalLocationId(val as string)
                      }
                      placeholder={t("academyOfferings.dialog.locationPlaceholder")}
                      loading={state.loadingSelectors}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="offering-name-en">
                      {t("academyOfferings.dialog.nameEnLabel")}
                    </Label>
                    <Input
                      id="offering-name-en"
                      required
                      placeholder={t("academyOfferings.dialog.nameEnPlaceholder")}
                      value={nameEn}
                      onChange={(e) => setNameEn(e.target.value)}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="offering-name-ar">
                      {t("academyOfferings.dialog.nameArLabel")}
                    </Label>
                    <Input
                      id="offering-name-ar"
                      required
                      dir="rtl"
                      placeholder={t("academyOfferings.dialog.nameArPlaceholder")}
                      value={nameAr}
                      onChange={(e) => setNameAr(e.target.value)}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="offering-start-date">
                      {t("academyOfferings.dialog.startDateLabel")}
                    </Label>
                    <Input
                      id="offering-start-date"
                      required
                      type="date"
                      value={startDate}
                      onChange={(e) => setStartDate(e.target.value)}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="offering-end-date">
                      {t("academyOfferings.dialog.endDateLabel")}
                    </Label>
                    <Input
                      id="offering-end-date"
                      required
                      type="date"
                      value={endDate}
                      onChange={(e) => setEndDate(e.target.value)}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="offering-min-cap">
                      {t("academyOfferings.dialog.minCapacityLabel")}
                    </Label>
                    <Input
                      id="offering-min-cap"
                      required
                      type="number"
                      min={1}
                      value={minCapacity}
                      onChange={(e) => setMinCapacity(Number(e.target.value))}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="offering-max-cap">
                      {t("academyOfferings.dialog.maxCapacityLabel")}
                    </Label>
                    <Input
                      id="offering-max-cap"
                      required
                      type="number"
                      min={1}
                      value={maxCapacity}
                      onChange={(e) => setMaxCapacity(Number(e.target.value))}
                    />
                  </div>
                </div>

                {state.errorMessage && (
                  <Alert variant="destructive">
                    <AlertDescription className="text-xs">{state.errorMessage}</AlertDescription>
                  </Alert>
                )}

                <DialogFooter>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={closeCreateDialog}
                    disabled={state.submitting}
                  >
                    {t("academyOfferings.cancel")}
                  </Button>
                  <Button
                    type="submit"
                    size="sm"
                    disabled={state.submitting || state.branches.length === 0}
                  >
                    {state.submitting
                      ? t("academyOfferings.saving")
                      : t("academyOfferings.saveOffering")}
                  </Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>
        </div>
      )}
    </AcademyWorkspaceGate>
  );
}
