"use client";

import { useState, useEffect, useMemo, useCallback, type FormEvent } from "react";
import { useRouter, useSearchParams } from "@core/routing/navigation";
import {
  CalendarRange,
  Plus,
  RefreshCw,
  Calendar,
  Layers,
  Users,
  CheckCircle2,
  AlertCircle,
  Archive,
  ArrowRight,
  ArrowLeft,
  Info,
  ShieldAlert,
  ChevronRight,
  Settings as SettingsIcon,
  ExternalLink,
} from "lucide-react";
import { useI18n } from "@core/providers/i18n-provider";
import { useModuleLocales } from "@core/hooks/use-module-locales";
import { CellDate, CellIdentity, CellStatusDot } from "@core/crud/cells";
import {
  GenericCrudView,
  type CrudColumn,
  type CrudConfig,
  type StatGridItem,
} from "@core/crud/components/generic-crud-view";
import { GenericSelect, type GenericSelectOption } from "@core/crud/components/generic-select";
import { PageHeader } from "@core/ui/page-header";
import { Button } from "@core/ui/button";
import { Input } from "@core/ui/input";
import { Label } from "@core/ui/label";
import { Badge } from "@core/ui/badge";
import { Alert, AlertTitle, AlertDescription } from "@core/ui/alert";
import { EmptyState } from "@core/ui/empty-state";
import { LoadingRegion } from "@core/ui/loading-region";
import { Skeleton } from "@core/ui/skeleton";
import { Tabs, TabsList, TabsTrigger } from "@core/ui/tabs";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@core/ui/dialog";
import { AcademyWorkspaceGate, preferredName } from "@modules/academy/shared";
import type { AcademySeason, SeasonStatus } from "../../domain/entities/AcademySeason";
import {
  deriveSeasonCode,
  useAcademySeasonsViewModel,
} from "../viewmodels/useAcademySeasonsViewModel";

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

export interface CreateSeasonValidationInput {
  nameEn: string;
  nameAr: string;
  startDate: string;
  endDate: string;
}

export function validateCreateSeason(
  input: CreateSeasonValidationInput,
  translate: (key: string) => string,
): { nameEn?: string; nameAr?: string; startDate?: string; endDate?: string } {
  const errors = {
    ...(!input.nameEn.trim()
      ? { nameEn: translate("academySeasons.validation.nameEnRequired") }
      : {}),
    ...(!input.nameAr.trim()
      ? { nameAr: translate("academySeasons.validation.nameArRequired") }
      : {}),
    ...(!input.startDate
      ? { startDate: translate("academySeasons.validation.startDateRequired") }
      : {}),
    ...(!input.endDate ? { endDate: translate("academySeasons.validation.endDateRequired") } : {}),
  };
  if (input.startDate && input.endDate && input.endDate <= input.startDate) {
    errors.endDate = translate("academySeasons.validation.endAfterStart");
  }
  return errors;
}

export function AcademySeasonsView() {
  useModuleLocales(() => import("../../../locales"), "academy.seasons");
  const { t, language, direction } = useI18n();
  const lang = language === "ar" ? "ar" : "en";
  const isRtl = direction === "rtl";
  const router = useRouter();
  const searchParams = useSearchParams();

  const urlSeasonId = searchParams?.get("seasonId") ?? null;
  const urlTab = searchParams?.get("tab");

  const vm = useAcademySeasonsViewModel(undefined, urlSeasonId);
  const {
    state,
    selectSeason,
    openCreateDialog,
    closeCreateDialog,
    createSeason,
    updateSeason,
    reloadRelated,
    refreshAll,
  } = {
    ...vm,
    refreshAll: vm.refresh,
  };

  const [activeTab, setActiveTab] = useState<"overview" | "settings">(
    urlTab === "settings" ? "settings" : "overview",
  );

  // Settings inline form states
  const [editNameEn, setEditNameEn] = useState("");
  const [editNameAr, setEditNameAr] = useState("");
  const [editStartDate, setEditStartDate] = useState("");
  const [editEndDate, setEditEndDate] = useState("");
  const [editStatus, setEditStatus] = useState<SeasonStatus>("Draft");

  // Create form states
  const [createNameEn, setCreateNameEn] = useState("");
  const [createNameAr, setCreateNameAr] = useState("");
  const [createStartDate, setCreateStartDate] = useState("");
  const [createEndDate, setCreateEndDate] = useState("");
  const [createErrors, setCreateErrors] = useState<{
    nameEn?: string;
    nameAr?: string;
    startDate?: string;
    endDate?: string;
  }>({});

  useEffect(() => {
    if (!state.isCreateOpen) setCreateErrors({});
  }, [state.isCreateOpen]);

  const selectedSeason = useMemo(() => {
    if (!state.seasons.length) return null;
    if (state.selectedSeasonId) {
      const found = state.seasons.find((s) => s.id === state.selectedSeasonId);
      if (found) return found;
    }
    return state.seasons.find((s) => s.status === "Active") || state.seasons[0];
  }, [state.seasons, state.selectedSeasonId]);

  useEffect(() => {
    if (selectedSeason) {
      setEditNameEn(selectedSeason.nameEn);
      setEditNameAr(selectedSeason.nameAr || "");
      setEditStartDate(selectedSeason.startDate.substring(0, 10));
      setEditEndDate(selectedSeason.endDate.substring(0, 10));
      setEditStatus(selectedSeason.status);
    }
  }, [selectedSeason]);

  const handleSelectSeason = (seasonId: string) => {
    selectSeason(seasonId);
    if (typeof window !== "undefined") {
      const currentUrl = new URL(window.location.href);
      currentUrl.searchParams.set("seasonId", seasonId);
      currentUrl.searchParams.set("tab", activeTab);
      window.history.pushState(null, "", currentUrl.toString());
    }
  };

  const handleTabChange = (
    tab: "overview" | "offerings" | "groups" | "enrollment" | "settings",
  ) => {
    if (!selectedSeason) return;
    const encodedId = encodeURIComponent(selectedSeason.id);

    if (tab === "offerings") {
      router.push(`/academy/offerings?seasonId=${encodedId}`);
      return;
    }
    if (tab === "groups") {
      router.push(`/academy/groups?seasonId=${encodedId}`);
      return;
    }
    if (tab === "enrollment") {
      router.push(`/academy/enrollments?seasonId=${encodedId}`);
      return;
    }

    setActiveTab(tab);
    if (typeof window !== "undefined") {
      const currentUrl = new URL(window.location.href);
      currentUrl.searchParams.set("seasonId", selectedSeason.id);
      currentUrl.searchParams.set("tab", tab);
      window.history.pushState(null, "", currentUrl.toString());
    }
  };

  useEffect(() => {
    const handlePopState = () => {
      const params = new URLSearchParams(window.location.search);
      const sId = params.get("seasonId");
      const tab = params.get("tab");
      if (sId && state.seasons.some((s) => s.id === sId)) {
        selectSeason(sId);
      }
      if (tab === "overview" || tab === "settings") {
        setActiveTab(tab);
      }
    };
    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, [selectSeason, state.seasons]);

  const seasonMetrics = useMemo(() => {
    if (!selectedSeason) {
      return {
        seasonOfferings: [],
        seasonGroups: [],
        seasonActiveEnrollments: [],
        programsRate: 0,
        programsWithSeasonOffering: 0,
        totalPrograms: 0,
        groupsRate: 0,
        groupsWithCoaches: 0,
        totalSeasonGroups: 0,
        sessionsRate: 0,
        sessionsWithLocation: 0,
        totalSeasonSessions: 0,
        capacityRate: 0,
        totalSeasonEnrolled: 0,
        totalSeasonCapacity: 0,
      };
    }

    const seasonOfferings = state.offerings.filter((o) => o.seasonId === selectedSeason.id);
    const seasonOfferingIds = new Set(seasonOfferings.map((o) => o.id));
    const seasonGroups = state.groups.filter((g) => seasonOfferingIds.has(g.offeringId));
    const seasonGroupIds = new Set(seasonGroups.map((g) => g.id));
    const seasonEnrollments = state.enrollments.filter((e) => seasonOfferingIds.has(e.offeringId));
    const seasonActiveEnrollments = seasonEnrollments.filter((e) => e.status === "Active");
    const seasonSessions = state.sessions.filter(
      (s) =>
        (s.offeringId && seasonOfferingIds.has(s.offeringId)) ||
        (s.groupId && seasonGroupIds.has(s.groupId)),
    );

    const programsWithSeasonOffering = new Set(seasonOfferings.map((o) => o.programId)).size;
    const totalPrograms = state.programs.length;
    const programsRate =
      totalPrograms > 0 ? Math.round((programsWithSeasonOffering / totalPrograms) * 100) : 0;

    const groupsWithCoaches = seasonGroups.filter(
      (g) => (g.coaches && g.coaches.length > 0) || g.headCoachId || g.coachId,
    ).length;
    const totalSeasonGroups = seasonGroups.length;
    const groupsRate =
      totalSeasonGroups > 0 ? Math.round((groupsWithCoaches / totalSeasonGroups) * 100) : 0;

    const sessionsWithLocation = seasonSessions.filter(
      (s) => s.locationNameEn || s.locationNameAr || s.externalLocationId || s.venueReservationId,
    ).length;
    const totalSeasonSessions = seasonSessions.length;
    const sessionsRate =
      totalSeasonSessions > 0 ? Math.round((sessionsWithLocation / totalSeasonSessions) * 100) : 0;

    const totalSeasonCapacity = seasonGroups.reduce((acc, g) => acc + (g.maxCapacity || 0), 0);
    const totalSeasonEnrolled = seasonActiveEnrollments.length;
    const capacityRate =
      totalSeasonCapacity > 0
        ? Math.min(100, Math.round((totalSeasonEnrolled / totalSeasonCapacity) * 100))
        : 0;

    return {
      seasonOfferings,
      seasonGroups,
      seasonActiveEnrollments,
      programsRate,
      programsWithSeasonOffering,
      totalPrograms,
      groupsRate,
      groupsWithCoaches,
      totalSeasonGroups,
      sessionsRate,
      sessionsWithLocation,
      totalSeasonSessions,
      capacityRate,
      totalSeasonEnrolled,
      totalSeasonCapacity,
    };
  }, [
    selectedSeason,
    state.enrollments,
    state.groups,
    state.offerings,
    state.programs.length,
    state.sessions,
  ]);

  const activeSeasonCount = useMemo(
    () => state.seasons.filter((s) => s.status === "Active").length,
    [state.seasons],
  );

  const metricDisplay = (value: number) =>
    state.metricsLoading ? "..." : state.metricsLoaded ? value : "—";

  const getCountdownText = (end?: string) => {
    if (!end) return t("academySeasons.countdown.unspecified");
    const diff = new Date(end).getTime() - Date.now();
    const days = Math.ceil(diff / (1000 * 60 * 60 * 24));
    if (days < 0) return t("academySeasons.countdown.ended");
    if (days === 0) return t("academySeasons.countdown.endsToday");
    return `${days} ${t("academySeasons.countdown.daysRemainingSuffix")}`;
  };

  const renderStatusBadge = useCallback(
    (status: SeasonStatus | string) => (
      <Badge variant={seasonStatusVariant(status)}>
        {t(`academySeasons.statuses.${status}`, { defaultValue: String(status) })}
      </Badge>
    ),
    [t],
  );

  const statusOptions: GenericSelectOption[] = useMemo(
    () => [
      { value: "Draft", label: t("academySeasons.statuses.Draft") },
      { value: "Active", label: t("academySeasons.statuses.Active") },
      { value: "Closed", label: t("academySeasons.statuses.Closed") },
    ],
    [t],
  );

  const handleCreateSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const nextErrors = validateCreateSeason(
      {
        nameEn: createNameEn,
        nameAr: createNameAr,
        startDate: createStartDate,
        endDate: createEndDate,
      },
      t,
    );
    if (Object.keys(nextErrors).length > 0) {
      setCreateErrors(nextErrors);
      return;
    }
    setCreateErrors({});

    const ok = await createSeason({
      nameEn: createNameEn.trim(),
      nameAr: createNameAr.trim(),
      startDate: createStartDate,
      endDate: createEndDate,
    });

    if (ok) {
      setCreateNameEn("");
      setCreateNameAr("");
      setCreateStartDate("");
      setCreateEndDate("");
    }
  };

  const handleEditSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (
      !selectedSeason ||
      !editNameEn.trim() ||
      !editNameAr.trim() ||
      !editStartDate ||
      !editEndDate
    )
      return;

    const ok = await updateSeason(selectedSeason.id, {
      nameEn: editNameEn.trim(),
      nameAr: editNameAr.trim(),
      startDate: editStartDate,
      endDate: editEndDate,
      status: editStatus,
    });

    if (ok) {
      await refreshAll();
    }
  };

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
            {renderStatusBadge(season.status)}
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

      const targetCode = deriveSeasonCode(target);
      const metricsRows = [
        {
          label: t("academySeasons.overview.programsPublished"),
          countText: `${seasonMetrics.programsWithSeasonOffering} / ${seasonMetrics.totalPrograms} ${t("academySeasons.overview.programsUnit")}`,
          rate: seasonMetrics.programsRate,
        },
        {
          label: t("academySeasons.overview.groupsWithCoaches"),
          countText: `${seasonMetrics.groupsWithCoaches} / ${seasonMetrics.totalSeasonGroups} ${t("academySeasons.overview.groupsUnit")}`,
          rate: seasonMetrics.groupsRate,
        },
        {
          label: t("academySeasons.overview.sessionsWithLocation"),
          countText: `${seasonMetrics.sessionsWithLocation} / ${seasonMetrics.totalSeasonSessions} ${t("academySeasons.overview.sessionsUnit")}`,
          rate: seasonMetrics.sessionsRate,
        },
        {
          label: t("academySeasons.overview.capacityFilled"),
          countText: `${seasonMetrics.totalSeasonEnrolled} / ${seasonMetrics.totalSeasonCapacity} ${t("academySeasons.overview.seatsUnit")}`,
          rate: seasonMetrics.capacityRate,
        },
      ];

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
            <div>{renderStatusBadge(target.status)}</div>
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

          {activeTab === "overview" && (
            <div className="space-y-5">
              <div className="grid grid-cols-1 gap-3 text-xs sm:grid-cols-2">
                <div className="space-y-1 rounded-xl border border-nx-line bg-nx-raised p-3.5">
                  <div className="text-xs font-medium text-nx-ink-2">
                    {t("academySeasons.overview.seasonStart")}
                  </div>
                  <strong className="block text-sm font-semibold text-nx-ink tabular-nums">
                    {new Date(target.startDate).toLocaleDateString(language, {
                      day: "numeric",
                      month: "long",
                      year: "numeric",
                    })}
                  </strong>
                  <p className="text-[11px] text-nx-ink-2">
                    {t("academySeasons.overview.storedDateNote")}
                  </p>
                </div>

                <div className="space-y-1 rounded-xl border border-nx-line bg-nx-raised p-3.5">
                  <div className="text-xs font-medium text-nx-ink-2">
                    {t("academySeasons.overview.seasonEndCountdown")}
                  </div>
                  <strong className="block text-sm font-semibold text-nx-ink tabular-nums">
                    {new Date(target.endDate).toLocaleDateString(language, {
                      day: "numeric",
                      month: "long",
                      year: "numeric",
                    })}
                  </strong>
                  <p className="text-[10px] font-semibold text-nx-accent">
                    {getCountdownText(target.endDate)}
                  </p>
                </div>
              </div>

              {!state.metricsLoading && !state.metricsLoaded && (
                <Alert variant="default">
                  <AlertCircle className="size-4" aria-hidden="true" />
                  <AlertDescription className="text-xs">
                    {t("academySeasons.metricsWithheld")}
                  </AlertDescription>
                </Alert>
              )}

              {state.metricsLoaded && (
                <div className="space-y-3 pt-1">
                  <div className="flex items-center justify-between">
                    <div className="text-xs font-semibold text-nx-ink">
                      {t("academySeasons.overview.readinessTitle")}
                    </div>
                    {state.metricsLoading && (
                      <LoadingRegion loading={true} className="inline-flex">
                        <Skeleton shape="chip" className="h-4 w-14" />
                      </LoadingRegion>
                    )}
                  </div>
                  {metricsRows.map((row) => (
                    <div key={row.label} className="space-y-1 text-xs">
                      <div className="flex justify-between font-semibold">
                        <span className="text-nx-ink-2">{row.label}</span>
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-[11px] text-nx-ink-2 tabular-nums">
                            {row.countText}
                          </span>
                          <span className="font-mono font-semibold text-nx-accent tabular-nums">
                            {row.rate}%
                          </span>
                        </div>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-nx-raised">
                        <div
                          className="h-full rounded-full bg-nx-accent-fill transition-[width] duration-nx-panel ease-nx-enter"
                          style={{ width: `${row.rate}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <div className="space-y-2.5 pt-2">
                <div className="text-xs font-semibold text-nx-ink">
                  {t("academySeasons.overview.destinationsTitle")}
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() =>
                      router.push(`/academy/offerings?seasonId=${encodeURIComponent(target.id)}`)
                    }
                    className="flex h-auto flex-col items-start justify-between gap-2 p-3 text-start"
                  >
                    <div className="flex w-full items-center justify-between">
                      <Layers className="size-4 text-nx-accent" aria-hidden="true" />
                      <ArrowRight className="size-3.5 text-nx-ink-2" aria-hidden="true" />
                    </div>
                    <div>
                      <span className="block text-xs font-bold text-nx-ink">
                        {t("academySeasons.overview.programOfferings")}
                      </span>
                      <span className="text-[11px] font-semibold text-nx-accent">
                        {state.metricsLoaded ? seasonMetrics.seasonOfferings.length : "—"}{" "}
                        {t("academySeasons.overview.offeringsLinkedSuffix")}
                      </span>
                    </div>
                  </Button>

                  <Button
                    type="button"
                    variant="outline"
                    onClick={() =>
                      router.push(`/academy/groups?seasonId=${encodeURIComponent(target.id)}`)
                    }
                    className="flex h-auto flex-col items-start justify-between gap-2 p-3 text-start"
                  >
                    <div className="flex w-full items-center justify-between">
                      <Users className="size-4 text-nx-warning-strong" aria-hidden="true" />
                      <ArrowRight className="size-3.5 text-nx-ink-2" aria-hidden="true" />
                    </div>
                    <div>
                      <span className="block text-xs font-bold text-nx-ink">
                        {t("academySeasons.overview.trainingGroups")}
                      </span>
                      <span className="text-[11px] font-semibold text-nx-warning-strong">
                        {state.metricsLoaded ? seasonMetrics.seasonGroups.length : "—"}{" "}
                        {t("academySeasons.overview.activeCohortsSuffix")}
                      </span>
                    </div>
                  </Button>

                  <Button
                    type="button"
                    variant="outline"
                    onClick={() =>
                      router.push(`/academy/enrollments?seasonId=${encodeURIComponent(target.id)}`)
                    }
                    className="flex h-auto flex-col items-start justify-between gap-2 p-3 text-start"
                  >
                    <div className="flex w-full items-center justify-between">
                      <CheckCircle2 className="size-4 text-info" aria-hidden="true" />
                      <ArrowRight className="size-3.5 text-nx-ink-2" aria-hidden="true" />
                    </div>
                    <div>
                      <span className="block text-xs font-bold text-nx-ink">
                        {t("academySeasons.overview.seasonEnrollments")}
                      </span>
                      <span className="text-[11px] font-semibold text-info">
                        {state.metricsLoaded ? seasonMetrics.seasonActiveEnrollments.length : "—"}{" "}
                        {t("academySeasons.overview.activeRecordsSuffix")}
                      </span>
                    </div>
                  </Button>
                </div>
              </div>

              <div className="flex items-start gap-2.5 rounded-xl border border-nx-line bg-nx-raised p-3 text-xs text-nx-ink-2">
                <Info className="mt-0.5 size-4 shrink-0 text-nx-accent" aria-hidden="true" />
                <p>{t("academySeasons.overview.immutableNote")}</p>
              </div>
            </div>
          )}

          {activeTab === "settings" && (
            <div className="space-y-4 pt-1">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-nx-line pb-2">
                <div>
                  <h4 className="flex items-center gap-2 text-sm font-bold text-nx-ink">
                    <SettingsIcon className="size-4 text-nx-accent" aria-hidden="true" />
                    <span>{t("academySeasons.settings.title")}</span>
                  </h4>
                  <p className="mt-0.5 text-[11px] text-nx-ink-2">
                    {t("academySeasons.settings.subtitle")}
                  </p>
                </div>

                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => handleTabChange("overview")}
                  className="gap-1 text-xs text-nx-accent"
                >
                  {isRtl ? (
                    <ArrowRight className="size-3" aria-hidden="true" />
                  ) : (
                    <ArrowLeft className="size-3" aria-hidden="true" />
                  )}
                  <span>{t("academySeasons.settings.backToOverview")}</span>
                </Button>
              </div>

              {state.errorMessage && (
                <Alert variant="destructive">
                  <AlertCircle className="size-4" aria-hidden="true" />
                  <AlertDescription className="text-xs">{state.errorMessage}</AlertDescription>
                </Alert>
              )}

              <form onSubmit={handleEditSubmit} className="space-y-3.5 text-xs">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="season-edit-en">
                      {t("academySeasons.settings.nameEnLabel")}
                    </Label>
                    <Input
                      id="season-edit-en"
                      required
                      value={editNameEn}
                      onChange={(e) => setEditNameEn(e.target.value)}
                      disabled={!vm.canUpdate || state.submitting}
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="season-edit-ar">
                      {t("academySeasons.settings.nameArLabel")}
                    </Label>
                    <Input
                      id="season-edit-ar"
                      required
                      dir="rtl"
                      value={editNameAr}
                      onChange={(e) => setEditNameAr(e.target.value)}
                      disabled={!vm.canUpdate || state.submitting}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="season-edit-start">
                      {t("academySeasons.settings.startDateLabel")}
                    </Label>
                    <Input
                      id="season-edit-start"
                      type="date"
                      required
                      value={editStartDate}
                      onChange={(e) => setEditStartDate(e.target.value)}
                      disabled={!vm.canUpdate || state.submitting}
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="season-edit-end">
                      {t("academySeasons.settings.endDateLabel")}
                    </Label>
                    <Input
                      id="season-edit-end"
                      type="date"
                      required
                      value={editEndDate}
                      onChange={(e) => setEditEndDate(e.target.value)}
                      disabled={!vm.canUpdate || state.submitting}
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label>{t("academySeasons.settings.statusLabel")}</Label>
                  <GenericSelect
                    options={statusOptions}
                    value={editStatus}
                    onValueChange={(val: string | string[]) => setEditStatus(val as SeasonStatus)}
                    disabled={!vm.canUpdate || state.submitting}
                  />
                </div>

                <div className="space-y-1 rounded-xl border border-nx-line bg-nx-raised p-3 text-[11px] text-nx-ink-2">
                  <span className="block font-semibold text-nx-ink">
                    {t("academySeasons.settings.scopeSummaryTitle")}
                  </span>
                  <p>
                    {state.metricsLoaded
                      ? `${t("academySeasons.settings.seasonCodeLabel")}: ${targetCode} • ${t("academySeasons.settings.linkedOfferingsLabel")}: ${seasonMetrics.seasonOfferings.length} • ${t("academySeasons.settings.groupsLabel")}: ${seasonMetrics.seasonGroups.length}`
                      : `${t("academySeasons.settings.seasonCodeLabel")}: ${targetCode} • ${t("academySeasons.settings.metricsUnavailableShort")}`}
                  </p>
                </div>

                {vm.canUpdate && (
                  <div className="flex justify-end gap-2.5 border-t border-nx-line pt-3">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => handleTabChange("overview")}
                    >
                      {t("academySeasons.cancel")}
                    </Button>
                    <Button
                      type="submit"
                      disabled={state.submitting || !editNameEn.trim() || !editNameAr.trim()}
                    >
                      {state.submitting
                        ? t("academySeasons.saving")
                        : t("academySeasons.saveChanges")}
                    </Button>
                  </div>
                )}
              </form>
            </div>
          )}
        </div>
      );
    },
  };

  return (
    <AcademyWorkspaceGate routePattern="/academy/seasons">
      {!vm.canView ? (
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
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => void reloadRelated()}
              >
                {t("academySeasons.retry")}
              </Button>
            </Alert>
          )}

          <GenericCrudView<AcademySeason>
            config={crudConfig}
            columns={columns}
            viewModel={vm}
            pagination={vm.pagination}
            emptyState={
              <EmptyState icon={CalendarRange} title={t("academySeasons.emptySeasons")} />
            }
          />

          <Dialog
            open={state.isCreateOpen}
            onOpenChange={(open) => (open ? openCreateDialog() : closeCreateDialog())}
          >
            <DialogContent className="max-w-md">
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2">
                  <CalendarRange className="size-5 text-nx-accent" aria-hidden="true" />
                  {t("academySeasons.dialog.title")}
                </DialogTitle>
                <DialogDescription>{t("academySeasons.dialog.description")}</DialogDescription>
              </DialogHeader>

              <form noValidate onSubmit={handleCreateSubmit} className="space-y-3 text-xs">
                <div className="space-y-1.5">
                  <Label htmlFor="season-create-en">
                    {t("academySeasons.settings.nameEnLabel")}
                  </Label>
                  <Input
                    id="season-create-en"
                    required
                    value={createNameEn}
                    onChange={(e) => {
                      setCreateNameEn(e.target.value);
                      if (createErrors.nameEn) {
                        setCreateErrors((current) => ({ ...current, nameEn: undefined }));
                      }
                    }}
                    placeholder={t("academySeasons.dialog.nameEnPlaceholder")}
                    aria-invalid={Boolean(createErrors.nameEn) || undefined}
                    aria-describedby={createErrors.nameEn ? "season-create-en-error" : undefined}
                  />
                  {createErrors.nameEn && (
                    <p
                      id="season-create-en-error"
                      className="text-xs text-destructive"
                      role="alert"
                    >
                      {createErrors.nameEn}
                    </p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="season-create-ar">
                    {t("academySeasons.settings.nameArLabel")}
                  </Label>
                  <Input
                    id="season-create-ar"
                    required
                    dir="rtl"
                    value={createNameAr}
                    onChange={(e) => {
                      setCreateNameAr(e.target.value);
                      if (createErrors.nameAr) {
                        setCreateErrors((current) => ({ ...current, nameAr: undefined }));
                      }
                    }}
                    placeholder={t("academySeasons.dialog.nameArPlaceholder")}
                    aria-invalid={Boolean(createErrors.nameAr) || undefined}
                    aria-describedby={createErrors.nameAr ? "season-create-ar-error" : undefined}
                  />
                  {createErrors.nameAr && (
                    <p
                      id="season-create-ar-error"
                      className="text-xs text-destructive"
                      role="alert"
                    >
                      {createErrors.nameAr}
                    </p>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <Label htmlFor="season-create-start">
                      {t("academySeasons.settings.startDateLabel")}
                    </Label>
                    <Input
                      id="season-create-start"
                      type="date"
                      required
                      value={createStartDate}
                      onChange={(e) => {
                        setCreateStartDate(e.target.value);
                        if (createErrors.startDate || createErrors.endDate) {
                          setCreateErrors((current) => ({
                            ...current,
                            startDate: undefined,
                            endDate: undefined,
                          }));
                        }
                      }}
                      aria-invalid={Boolean(createErrors.startDate) || undefined}
                      aria-describedby={
                        createErrors.startDate ? "season-create-start-error" : undefined
                      }
                    />
                    {createErrors.startDate && (
                      <p
                        id="season-create-start-error"
                        className="text-xs text-destructive"
                        role="alert"
                      >
                        {createErrors.startDate}
                      </p>
                    )}
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="season-create-end">
                      {t("academySeasons.settings.endDateLabel")}
                    </Label>
                    <Input
                      id="season-create-end"
                      type="date"
                      required
                      value={createEndDate}
                      onChange={(e) => {
                        setCreateEndDate(e.target.value);
                        if (createErrors.endDate) {
                          setCreateErrors((current) => ({ ...current, endDate: undefined }));
                        }
                      }}
                      aria-invalid={Boolean(createErrors.endDate) || undefined}
                      aria-describedby={
                        createErrors.endDate ? "season-create-end-error" : undefined
                      }
                    />
                    {createErrors.endDate && (
                      <p
                        id="season-create-end-error"
                        className="text-xs text-destructive"
                        role="alert"
                      >
                        {createErrors.endDate}
                      </p>
                    )}
                  </div>
                </div>

                {state.errorMessage && (
                  <Alert variant="destructive">
                    <AlertCircle className="size-4" aria-hidden="true" />
                    <AlertDescription>{state.errorMessage}</AlertDescription>
                  </Alert>
                )}

                <DialogFooter className="pt-3">
                  <Button type="button" variant="outline" onClick={closeCreateDialog}>
                    {t("academySeasons.cancel")}
                  </Button>
                  <Button type="submit" disabled={state.submitting}>
                    {state.submitting
                      ? t("academySeasons.creating")
                      : t("academySeasons.createSeason")}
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
