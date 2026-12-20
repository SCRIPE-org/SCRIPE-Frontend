"use client";

import { useCallback, useMemo, useState } from "react";
import Link from "@core/routing/link";
import {
  Activity,
  Calendar,
  CalendarDays,
  CheckCircle2,
  CheckSquare,
  ExternalLink,
  Layers,
  MapPin,
  Users,
  X,
} from "lucide-react";
import { STORAGE_KEYS } from "@core/config/storage-keys";
import { isValidTimeZoneId } from "@core/utils/timezone";
import { resolveIntlLocale } from "@core/common/utils";
import {
  CellIdentity,
  CellNumeric,
  GenericCrudView,
  type CrudColumn,
  type CrudConfig,
  type CrudStatusTabItem,
  type StatGridItem,
} from "@core/crud";
import { useDetailSheetUrlState } from "@core/hooks/use-detail-sheet-url-state";
import { Badge } from "@core/ui/badge";
import { Button } from "@core/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@core/ui/select";
import {
  AcademyWorkspaceGate,
  preferredName as sharedPreferredName,
  type SessionStatus,
  type TrainingSession,
} from "@modules/academy/shared";
import { SessionFormDialog } from "../components/SessionFormDialog";
import { SessionTransitionDialog } from "../components/SessionTransitionDialog";
import { SessionFailure, SessionStatusBadge } from "../components/SessionPrimitives";
import { useSessionsCopy } from "../viewmodels/useSessionsCopy";
import { sessionErrorKey, useSessionsViewModel } from "../viewmodels/useSessionsViewModel";

const ALL_STATUS = "all";
const ALL_GROUPS = "all";

interface SessionCrudRow {
  id: string;
  status: SessionStatus;
  startUtc: string;
  endUtc: string;
  timeZoneId: string;
  groupName: string;
  offeringName: string;
  locationName: string;
  session: TrainingSession;
}

export function SessionsListView({ initialGroupId }: { initialGroupId?: string }) {
  const { copy, language, direction } = useSessionsCopy();
  const vm = useSessionsViewModel(initialGroupId);
  const {
    query: sessionQuery,
    groups: sessionGroups,
    page: vmPage,
    pageSize: vmPageSize,
    sortBy: vmSortBy,
    sortDirection: vmSortDirection,
    handleSortChange: vmHandleSortChange,
    setPage,
    setPageSize,
    canView,
    canCreate,
    canUpdate,
    canCancel,
    filters: vmFilters,
    input: vmInput,
    setFilter,
    applyFilters,
    sessionCreated,
    clearFilters,
  } = vm;
  const result = sessionQuery.data;
  const rawItems = result?.items;
  const resultPage = result?.page;
  const resultPageSize = result?.pageSize;
  const resultTotalCount = result?.totalCount;

  const { selectedId: selectedSessionId, setSelectedId: setSelectedSessionId } =
    useDetailSheetUrlState({
      paramName: "sessionId",
    });
  const [calendarMonth, setCalendarMonth] = useState<Date>(() => new Date());
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedItems, setSelectedItems] = useState<string[]>([]);

  const items = useMemo(() => rawItems ?? [], [rawItems]);
  const totalSessionsCount = resultTotalCount ?? items.length;

  const scheduledCount = items.filter((s) => s.status === "Scheduled").length;
  const completedCount = items.filter((s) => s.status === "Completed").length;
  const inProgressCount = items.filter((s) => s.status === "InProgress").length;
  const cancelledCount = items.filter((s) => s.status === "Cancelled").length;

  const formatSessionTimeRange = useCallback(
    (startUtc: string, endUtc: string, timeZoneId: string) => {
      try {
        const s = new Date(startUtc);
        const e = new Date(endUtc);
        if (!Number.isFinite(s.valueOf()) || !Number.isFinite(e.valueOf()))
          return copy("invalidTime");
        const formatter = new Intl.DateTimeFormat(language, {
          timeZone: timeZoneId,
          hour: "2-digit",
          minute: "2-digit",
          hour12: false,
        });
        return `${formatter.format(s)} – ${formatter.format(e)}`;
      } catch {
        return copy("invalidTime");
      }
    },
    [copy, language],
  );

  const tableRows: SessionCrudRow[] = useMemo(() => {
    const mapped = items.map((s) => ({
      id: s.id,
      status: s.status,
      startUtc: s.data.startUtc,
      endUtc: s.data.endUtc,
      timeZoneId: s.data.timeZoneId,
      groupName: s.groupName(language) || copy("noValue"),
      offeringName: s.offeringName(language) || copy("noValue"),
      locationName:
        s.locationName(language) || s.data.partnerReservationReference || copy(s.data.locationMode),
      session: s,
    }));

    if (!searchTerm.trim()) return mapped;
    const q = searchTerm.toLowerCase();
    return mapped.filter(
      (row) =>
        row.groupName.toLowerCase().includes(q) ||
        row.offeringName.toLowerCase().includes(q) ||
        row.locationName.toLowerCase().includes(q),
    );
  }, [copy, items, language, searchTerm]);

  const refetchSessions = sessionQuery.refetch;
  const refetchGroups = sessionGroups.refetch;

  const handleRefresh = useCallback(async () => {
    await Promise.all([refetchSessions(), refetchGroups()]);
  }, [refetchGroups, refetchSessions]);

  const kpiCards: StatGridItem[] = useMemo(
    () => [
      { label: copy("kpiTotal"), value: totalSessionsCount, icon: CalendarDays, featured: true },
      { label: copy("kpiScheduled"), value: scheduledCount, icon: Calendar },
      { label: copy("kpiInProgress"), value: inProgressCount, icon: Activity },
      { label: copy("kpiCompleted"), value: completedCount, icon: CheckCircle2 },
    ],
    [completedCount, copy, inProgressCount, scheduledCount, totalSessionsCount],
  );

  const statusTabs: CrudStatusTabItem[] = useMemo(
    () => [
      { key: ALL_STATUS, label: copy("statusAll"), count: items.length },
      { key: "Scheduled", label: copy("Scheduled"), count: scheduledCount, tone: "info" },
      { key: "InProgress", label: copy("InProgress"), count: inProgressCount, tone: "warning" },
      { key: "Completed", label: copy("Completed"), count: completedCount, tone: "success" },
      { key: "Cancelled", label: copy("Cancelled"), count: cancelledCount, tone: "danger" },
    ],
    [cancelledCount, completedCount, copy, inProgressCount, items.length, scheduledCount],
  );

  const columns: CrudColumn<SessionCrudRow>[] = useMemo(
    () => [
      {
        key: "groupName",
        label: copy("colGroup"),
        sortable: true,
        locked: true,
        priority: "core",
        render: (_, row) => (
          <CellIdentity
            primary={<bdi>{row.groupName}</bdi>}
            secondary={<bdi>{row.offeringName}</bdi>}
          />
        ),
      },
      {
        key: "startUtc",
        label: copy("colSchedule"),
        sortable: true,
        priority: "core",
        render: (_, row) => {
          const dateLabel = new Date(row.startUtc).toLocaleDateString(resolveIntlLocale(language), {
            month: "short",
            day: "numeric",
          });
          return (
            <div className="text-xs">
              <p className="font-medium text-nx-ink">{dateLabel}</p>
              <p dir="ltr" className="font-mono tabular-nums whitespace-nowrap text-nx-ink-2">
                {formatSessionTimeRange(row.startUtc, row.endUtc, row.timeZoneId)}
              </p>
            </div>
          );
        },
      },
      {
        key: "locationName",
        label: copy("colLocation"),
        sortable: true,
        priority: "secondary",
        hideWhenSplit: true,
        render: (_, row) => (
          <span className="inline-flex items-center gap-1.5 text-xs text-nx-ink-2 truncate max-w-[180px]">
            <MapPin className="h-3.5 w-3.5 shrink-0 text-nx-ink-3" aria-hidden="true" />
            <bdi className="truncate">{row.locationName}</bdi>
          </span>
        ),
      },
      {
        key: "coaches",
        label: copy("colCoaches"),
        priority: "detail",
        numeric: true,
        align: "end",
        hideOnMobile: true,
        hideWhenSplit: true,
        render: (_, row) => (
          <CellNumeric
            value={row.session.data.coaches.length}
            prefix={<Users className="h-3.5 w-3.5 text-nx-ink-3" aria-hidden="true" />}
          />
        ),
      },
      {
        key: "status",
        label: copy("colStatus"),
        sortable: true,
        priority: "core",
        render: (_, row) => <SessionStatusBadge status={row.status} copy={copy} />,
      },
    ],
    [copy, formatSessionTimeRange, language],
  );

  const isSessionQueryPending = sessionQuery.isPending;
  const isSessionQueryError = sessionQuery.isError;
  const sessionQueryError = sessionQuery.error;
  const sessionGroupsList = sessionGroups.data;

  const crudViewModel = useMemo(
    () => ({
      items: tableRows,
      loading: isSessionQueryPending,
      error: isSessionQueryError ? copy(sessionErrorKey(sessionQueryError, "read")) : null,
      selectedItems,
      setSelectedItems,
      sortBy: vmSortBy,
      sortDirection: vmSortDirection,
      handleSortChange: vmHandleSortChange,
      refreshItems: handleRefresh,
      isCreateModalOpen: false,
      setIsCreateModalOpen: () => undefined,
      isEditModalOpen: false,
      closeEditModal: () => undefined,
      pagination: {
        page: resultPage ?? vmPage,
        pageSize: resultPageSize ?? vmPageSize,
        totalCount: totalSessionsCount,
        pagesCount: Math.max(1, Math.ceil(totalSessionsCount / (resultPageSize ?? vmPageSize))),
      },
      changePage: (nextPage: number) => setPage(nextPage),
      changePageSize: (nextSize: number) => setPageSize(nextSize),
    }),
    [
      copy,
      handleRefresh,
      isSessionQueryError,
      isSessionQueryPending,
      resultPage,
      resultPageSize,
      selectedItems,
      sessionQueryError,
      setPage,
      setPageSize,
      tableRows,
      totalSessionsCount,
      vmHandleSortChange,
      vmPage,
      vmPageSize,
      vmSortBy,
      vmSortDirection,
    ],
  );

  const resolvedCalendarTimeZone = useMemo(() => {
    const firstZone = items[0]?.data.timeZoneId;
    const uniqueZones = new Set(items.map((s) => s.data.timeZoneId).filter(Boolean));
    if (firstZone && uniqueZones.size === 1 && isValidTimeZoneId(firstZone)) {
      return firstZone;
    }
    try {
      const prefZone =
        typeof window !== "undefined"
          ? window.localStorage.getItem(STORAGE_KEYS.PREF_TIMEZONE)
          : null;
      if (prefZone && isValidTimeZoneId(prefZone)) return prefZone;
      const browserZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
      if (browserZone && isValidTimeZoneId(browserZone)) return browserZone;
    } catch {
      // Fall back to UTC below
    }
    return "UTC";
  }, [items]);

  const handleCalendarMonthChange = useCallback(
    (nextMonth: Date) => {
      setCalendarMonth(nextMonth);
      const year = nextMonth.getFullYear();
      const month = nextMonth.getMonth();
      const lastDay = new Date(year, month + 1, 0).getDate();
      const mm = String(month + 1).padStart(2, "0");
      applyFilters({
        ...vmInput,
        from: `${year}-${mm}-01`,
        through: `${year}-${mm}-${String(lastDay).padStart(2, "0")}`,
      });
    },
    [applyFilters, vmInput],
  );

  const crudConfig: CrudConfig<SessionCrudRow> = useMemo(
    () => ({
      tableId: "academy.sessions",
      defaultSummaryCollapsed: true,
      titleKey: "academy.sessionsUi.title",
      subtitleKey: "academy.sessionsUi.subtitle",
      resource: "academy.sessions",
      layoutPreset: "operational-split",
      viewModes: ["Table", "Calendar"],
      defaultView: "Table",
      integratedToolbar: true,
      kpiStyle: "compact",
      kpiCollapsible: true,
      enableDensityToggle: true,
      statusTabsVariant: "underline",
      calendarLayout: "month-grid",
      calendarDateField: "startUtc",
      calendarMonth,
      onCalendarMonthChange: handleCalendarMonthChange,
      calendarTimeZone: resolvedCalendarTimeZone,
      kpiCards,
      statusTabs,
      activeStatusTab: vmFilters.status || ALL_STATUS,
      onStatusTabChange: (key) => {
        const nextStatus = key === ALL_STATUS ? "" : (key as SessionStatus);
        setFilter("status", nextStatus, true);
      },
      selectedRowId: selectedSessionId,
      getRowHref: (row) => `/academy/sessions/${encodeURIComponent(row.id)}`,
      onRowSelect: (row) => setSelectedSessionId(row?.id ?? null),
      hideAddButton: true,
      columns,
      permissions: {
        canView,
        canCreate,
        canUpdate,
        canDelete: false,
      },
      searchConfig: { enabled: true },
      toolbarContent: (
        <div className="flex flex-wrap items-center gap-2">
          <Select
            value={vmInput.group || ALL_GROUPS}
            onValueChange={(value) => {
              const nextGroup = value === ALL_GROUPS ? "" : value;
              setFilter("group", nextGroup, true);
            }}
          >
            <SelectTrigger className="w-48" aria-label={copy("group")}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL_GROUPS}>{copy("groupsAll")}</SelectItem>
              {(sessionGroupsList ?? []).map((grp) => (
                <SelectItem key={grp.id} value={grp.id}>
                  {sharedPreferredName(grp.nameEn, grp.nameAr, language) || grp.id}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          {canCreate && (
            <SessionFormDialog
              onSaved={(saved) => {
                sessionCreated(saved);
                setSelectedSessionId(saved.id);
                void handleRefresh();
              }}
            />
          )}
        </div>
      ),
      renderCalendarItem: (row) => (
        <Button
          type="button"
          variant="outline"
          onClick={() => setSelectedSessionId(row.id)}
          className="w-full h-auto flex-col items-stretch text-start p-2 rounded-lg border-nx-line bg-nx-surface hover:border-nx-line-hi text-xs space-y-1 transition-colors"
        >
          <div className="flex items-center justify-between gap-1">
            <span
              dir="ltr"
              className="font-mono tabular-nums whitespace-nowrap text-nx-accent truncate"
            >
              {formatSessionTimeRange(row.startUtc, row.endUtc, row.timeZoneId)}
            </span>
            <SessionStatusBadge status={row.status} copy={copy} />
          </div>
          <p className="font-semibold text-nx-ink truncate">
            <bdi>{row.groupName}</bdi>
          </p>
        </Button>
      ),
      renderSplitDetail: (row) => {
        const s = row.session;
        return (
          <div className="space-y-4">
            <div className="space-y-1.5 border-b border-nx-line pb-3">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-base font-bold text-nx-ink truncate">
                  <bdi>{row.groupName}</bdi>
                </h3>
                <SessionStatusBadge status={row.status} copy={copy} />
              </div>
              <p className="text-xs text-nx-ink-2">
                <bdi>{row.offeringName}</bdi>
              </p>
              <p className="text-xs font-mono text-nx-ink-2">
                {formatSessionTimeRange(row.startUtc, row.endUtc, row.timeZoneId)} ·{" "}
                {row.timeZoneId}
              </p>
            </div>

            <div className="space-y-2 text-xs">
              <div className="flex items-center gap-2 text-nx-ink-2">
                <MapPin className="h-3.5 w-3.5 shrink-0 text-nx-ink-3" aria-hidden="true" />
                <span>
                  <bdi>{row.locationName}</bdi>
                </span>
              </div>
              <div className="flex items-start gap-2 text-nx-ink-2">
                <Users className="h-3.5 w-3.5 shrink-0 text-nx-ink-3 mt-0.5" aria-hidden="true" />
                <div>
                  {s.data.coaches.length ? (
                    s.data.coaches.map((c) => (
                      <div key={c.staffMemberId}>
                        <bdi>{c.fullName || copy("noCoachName")}</bdi>
                        {c.isSubstitute && (
                          <Badge variant="outline" className="ms-1.5">
                            {copy("substituteTag")}
                          </Badge>
                        )}
                      </div>
                    ))
                  ) : (
                    <span>{copy("coachEmpty")}</span>
                  )}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-nx-line">
              <Button asChild size="sm" variant={canUpdate && s.canStart ? "secondary" : "default"}>
                <Link href={`/academy/attendance/${encodeURIComponent(s.id)}`} className="gap-1.5">
                  <CheckSquare className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{copy("markAttendance")}</span>
                </Link>
              </Button>

              {canUpdate && s.canReschedule && s.data.locationMode !== "InternalVenue" && (
                <SessionFormDialog
                  session={s}
                  onSaved={() => {
                    void handleRefresh();
                  }}
                  onReload={() => void handleRefresh()}
                />
              )}

              {canUpdate && s.canStart && (
                <SessionTransitionDialog
                  session={s}
                  action="start"
                  onSaved={() => void handleRefresh()}
                  onReload={() => void handleRefresh()}
                />
              )}

              {canUpdate && s.canComplete && (
                <SessionTransitionDialog
                  session={s}
                  action="complete"
                  onSaved={() => void handleRefresh()}
                  onReload={() => void handleRefresh()}
                />
              )}

              {canCancel && s.canCancel && (
                <SessionTransitionDialog
                  session={s}
                  action="cancel"
                  onSaved={() => void handleRefresh()}
                  onReload={() => void handleRefresh()}
                />
              )}

              <Button asChild size="sm" variant="outline">
                <Link href={`/academy/sessions/${encodeURIComponent(s.id)}`} className="gap-1.5">
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{copy("viewDetails")}</span>
                </Link>
              </Button>
            </div>
          </div>
        );
      },
    }),
    [
      calendarMonth,
      canCancel,
      canCreate,
      canUpdate,
      canView,
      columns,
      copy,
      formatSessionTimeRange,
      handleCalendarMonthChange,
      handleRefresh,
      kpiCards,
      language,
      resolvedCalendarTimeZone,
      selectedSessionId,
      sessionCreated,
      sessionGroupsList,
      setFilter,
      setSelectedSessionId,
      statusTabs,
      vmFilters.status,
      vmInput.group,
    ],
  );

  if (!canView) {
    return (
      <AcademyWorkspaceGate>
        <div dir={direction} className="p-4 md:p-6">
          <SessionFailure error="forbidden" copy={copy} />
        </div>
      </AcademyWorkspaceGate>
    );
  }

  return (
    <AcademyWorkspaceGate>
      <div dir={direction} className="space-y-4 p-4 md:p-6">
        {vmInput.group && (
          <div className="flex items-center justify-between p-3 rounded-xl border border-nx-accent bg-nx-accent-wash text-xs">
            <div className="flex items-center gap-2">
              <Layers className="h-4 w-4 text-nx-accent" aria-hidden="true" />
              <span className="font-semibold text-nx-ink">
                {copy("filteringGroup")}:{" "}
                <strong className="text-nx-accent font-bold">
                  {(() => {
                    const grp = (sessionGroupsList ?? []).find((g) => g.id === vmInput.group);
                    return grp
                      ? sharedPreferredName(grp.nameEn, grp.nameAr, language)
                      : vmInput.group;
                  })()}
                </strong>
              </span>
            </div>
            <Button
              type="button"
              size="sm"
              variant="ghost"
              onClick={() => clearFilters()}
              className="gap-1"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{copy("clearGroupFilter")}</span>
            </Button>
          </div>
        )}

        <GenericCrudView<SessionCrudRow>
          config={crudConfig}
          viewModel={crudViewModel}
          search={{
            value: searchTerm,
            onChange: setSearchTerm,
            placeholder: copy("filterTitle"),
          }}
        />
      </div>
    </AcademyWorkspaceGate>
  );
}
