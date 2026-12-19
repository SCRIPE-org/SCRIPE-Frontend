"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "@core/routing/link";
import {
  AlertCircle,
  ArrowLeft,
  ArrowUpRight,
  Calendar,
  CheckCircle2,
  CheckSquare,
  ClipboardCheck,
  Clock,
  MapPin,
  RefreshCw,
  ShieldAlert,
  Users,
  X,
} from "lucide-react";
import { CellIdentity, TanStackCrudTable, type CrudColumn } from "@core/crud";
import { DataExchangeToolbarActions } from "@core/data-exchange";
import { Alert, AlertDescription } from "@core/ui/alert";
import { Badge } from "@core/ui/badge";
import { Button } from "@core/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@core/ui/dialog";
import { Input } from "@core/ui/input";
import { Label } from "@core/ui/label";
import { LoadingRegion } from "@core/ui/loading-region";
import { CardGridSkeleton, TableSkeleton } from "@core/ui/skeleton-composites";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@core/ui/select";
import { StatGrid, type StatGridItem } from "@core/ui/stat-card";
import {
  AcademyWorkspaceGate,
  SESSION_STATUSES,
  formatSessionTime,
  preferredName,
  useAcademyScope,
  type SessionStatus,
  type TrainingSession,
} from "@modules/academy/shared";
import {
  ATTENDANCE_STATUSES,
  type AttendanceRow,
  type AttendanceStatus,
} from "../../domain/entities/Attendance";
import { AttendanceBadge, AttendanceFailure } from "../components/AttendancePrimitives";
import { useAttendanceCopy } from "../viewmodels/useAttendanceCopy";
import {
  attendanceFailure,
  useAttendanceHistory,
  useAttendanceQueue,
  useAttendanceRegister,
} from "../viewmodels/useAttendanceViewModel";

const ALL = "all";

interface AttendanceTableRow extends AttendanceRow {
  id: string;
}

const sessionStatusVariants: Record<SessionStatus, "info" | "warning" | "success" | "destructive"> =
  {
    Scheduled: "info",
    InProgress: "warning",
    Completed: "success",
    Cancelled: "destructive",
  };

export function AttendanceQueueView() {
  const { copy, language, direction } = useAttendanceCopy();
  const vm = useAttendanceQueue();
  const result = vm.query.data;
  const pages = result ? Math.max(1, Math.ceil(result.totalCount / result.pageSize)) : 1;

  const [showCorrectionWorkspace, setShowCorrectionWorkspace] = useState(false);
  const [initialCorrectionSessionId, setInitialCorrectionSessionId] = useState<string | undefined>(
    undefined,
  );

  useEffect(() => {
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      if (params.get("view") === "corrections" || params.get("corrections") === "true") {
        setShowCorrectionWorkspace(true);
        const sid = params.get("sessionId");
        if (sid) setInitialCorrectionSessionId(sid);
      }
    }
  }, []);

  const items = useMemo(() => result?.items ?? [], [result?.items]);
  const totalSessionsCount = result?.totalCount ?? items.length;

  const completedCount = useMemo(
    () => items.filter((s) => s.status === "Completed").length,
    [items],
  );
  const inProgressCount = useMemo(
    () => items.filter((s) => s.status === "InProgress").length,
    [items],
  );
  const scheduledCount = useMemo(
    () => items.filter((s) => s.status === "Scheduled").length,
    [items],
  );

  const kpiItems: StatGridItem[] = useMemo(() => {
    const pct =
      totalSessionsCount > 0 ? Math.round((completedCount / totalSessionsCount) * 100) : 100;
    return [
      {
        label: copy("kpiTodaySessions"),
        value: totalSessionsCount,
        icon: Calendar,
        delta: copy("kpiTodaySessionsHint"),
        featured: true,
      },
      {
        label: copy("kpiCompletedSheets"),
        value: `${completedCount} / ${totalSessionsCount}`,
        icon: CheckCircle2,
        delta: totalSessionsCount > 0 ? copy("kpiCompletedPct", { pct }) : copy("kpiAllComplete"),
      },
      {
        label: copy("kpiPending"),
        value: scheduledCount + inProgressCount,
        icon: Clock,
        delta: copy("kpiPendingHint"),
      },
      {
        label: copy("kpiCohortReadiness"),
        value: items.length,
        icon: Users,
        delta: copy("kpiCohortHint"),
      },
    ];
  }, [completedCount, copy, inProgressCount, items.length, scheduledCount, totalSessionsCount]);

  return (
    <AcademyWorkspaceGate>
      <div
        dir={direction}
        className="relative min-h-[calc(100vh-3.5rem)] w-full bg-nx-surface text-nx-ink p-4 md:p-6 space-y-6"
      >
        <div className="rounded-2xl border border-nx-line bg-nx-raised p-5">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-nx-accent bg-nx-accent-wash text-nx-accent">
                <ClipboardCheck className="h-6 w-6" aria-hidden="true" />
              </div>
              <div>
                <h1 className="text-xl font-semibold tracking-tight text-nx-ink">
                  {copy("queuePageTitle")}
                </h1>
                <p className="text-xs md:text-sm text-nx-ink-2 mt-0.5 max-w-2xl">
                  {copy("queuePageSubtitle")}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <DataExchangeToolbarActions
                entityKey="academy.session-attendance"
                activeFilters={vm.status ? { status: vm.status } : undefined}
                onImportComplete={() => void vm.query.refetch()}
              />
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  const firstCompleted = items.find((s) => s.status === "Completed")?.id;
                  setInitialCorrectionSessionId(firstCompleted || items[0]?.id);
                  setShowCorrectionWorkspace(true);
                }}
                className="gap-1.5"
              >
                <CheckSquare className="h-4 w-4" aria-hidden="true" />
                <span>{copy("correctionsWorkspaceBtn")}</span>
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => void vm.query.refetch()}
                className="gap-1.5"
              >
                <RefreshCw
                  className={`h-4 w-4 ${vm.query.isFetching ? "animate-spin" : ""}`}
                  aria-hidden="true"
                />
                <span>{copy("refresh")}</span>
              </Button>
            </div>
          </div>
        </div>

        {!vm.canView ? (
          <AttendanceFailure message="forbidden" copy={copy} />
        ) : (
          <>
            <StatGrid items={kpiItems} columns={4} />

            <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-2xl border border-nx-line bg-nx-raised text-xs">
              <div className="flex items-center gap-2">
                <Label htmlFor="attendance-session-filter" className="text-nx-ink-2 font-semibold">
                  {copy("sessionFilter")}
                </Label>
                <Select
                  value={vm.status || ALL}
                  onValueChange={(value) =>
                    vm.filterStatus(value === ALL ? "" : (value as SessionStatus))
                  }
                >
                  <SelectTrigger id="attendance-session-filter" className="w-48">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value={ALL}>{copy("allStatuses")}</SelectItem>
                    {SESSION_STATUSES.map((status) => (
                      <SelectItem key={status} value={status}>
                        {copy(status)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {result && !vm.query.isError && (
                <span className="text-nx-ink-2 font-mono">
                  {copy("sessionCount", { count: result.totalCount })}
                </span>
              )}
            </div>

            {vm.query.isPending && (
              <LoadingRegion loading={true} label={copy("loadingQueue")}>
                <div className="space-y-3">
                  <CardGridSkeleton
                    count={4}
                    className="sm:grid-cols-2 md:grid-cols-2 xl:grid-cols-2"
                  />
                  <p className="text-center text-xs text-nx-ink-2">{copy("loadingQueue")}</p>
                </div>
              </LoadingRegion>
            )}

            {vm.query.isError && (
              <AttendanceFailure
                message={attendanceFailure(vm.query.error)}
                copy={copy}
                retry={{ action: () => void vm.query.refetch() }}
              />
            )}

            {result && !vm.query.isError && (
              <>
                {result.items.length ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {result.items.map((session) => {
                      const locName =
                        session.locationName(language) ||
                        session.data.partnerReservationReference ||
                        copy(session.data.locationMode) ||
                        copy("locationFallback");
                      const grpName = session.groupName(language) || copy("trainingCohortFallback");
                      const offName =
                        session.offeringName(language) || copy("academyProgramFallback");
                      const startFmt = formatSessionTime(
                        session.data.startUtc,
                        session.data.timeZoneId,
                        language,
                      );
                      const endFmt = formatSessionTime(
                        session.data.endUtc,
                        session.data.timeZoneId,
                        language,
                      );

                      return (
                        <div
                          key={session.id}
                          className="p-5 rounded-2xl border border-nx-line bg-nx-raised hover:border-nx-line-hi transition-colors space-y-3.5 flex flex-col justify-between"
                        >
                          <div className="space-y-2.5">
                            <div className="flex items-start justify-between gap-2">
                              <div className="flex items-center gap-2.5 min-w-0">
                                <div className="h-10 w-10 rounded-xl border border-nx-accent bg-nx-accent-wash text-nx-accent flex items-center justify-center shrink-0">
                                  <Users className="h-5 w-5" aria-hidden="true" />
                                </div>
                                <div className="min-w-0">
                                  <h3 className="text-sm font-bold text-nx-ink truncate">
                                    <bdi>{grpName}</bdi>
                                  </h3>
                                  <p className="text-xs text-nx-ink-2 truncate">
                                    <bdi>{offName}</bdi>
                                  </p>
                                </div>
                              </div>

                              <Badge variant={sessionStatusVariants[session.status]}>
                                {copy(session.status)}
                              </Badge>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs pt-2 border-t border-nx-line">
                              <div className="flex items-center gap-1.5 text-nx-ink-2 min-w-0">
                                <Clock
                                  className="h-3.5 w-3.5 shrink-0 text-nx-accent"
                                  aria-hidden="true"
                                />
                                <span className="font-mono text-nx-ink truncate">
                                  {startFmt} – {endFmt}
                                </span>
                              </div>
                              <div className="flex items-center gap-1.5 text-nx-ink-2 min-w-0">
                                <MapPin
                                  className="h-3.5 w-3.5 shrink-0 text-nx-ink-3"
                                  aria-hidden="true"
                                />
                                <span className="truncate">
                                  <bdi>{locName}</bdi>
                                </span>
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center justify-between pt-2 border-t border-nx-line">
                            <span className="text-xs text-nx-ink-3">{session.data.timeZoneId}</span>

                            <div className="flex items-center gap-2">
                              <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                onClick={() => {
                                  setInitialCorrectionSessionId(session.id);
                                  setShowCorrectionWorkspace(true);
                                }}
                                className="gap-1"
                              >
                                <CheckSquare className="h-3.5 w-3.5" aria-hidden="true" />
                                <span>{copy("auditBtn")}</span>
                              </Button>
                              <Button asChild size="sm">
                                <Link
                                  href={"/academy/attendance/" + encodeURIComponent(session.id)}
                                  className="gap-1.5"
                                >
                                  <CheckSquare className="h-3.5 w-3.5" aria-hidden="true" />
                                  <span>{copy("openRegister")}</span>
                                  <ArrowUpRight
                                    className="h-3.5 w-3.5 rtl:-scale-x-100"
                                    aria-hidden="true"
                                  />
                                </Link>
                              </Button>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="p-12 rounded-2xl border border-nx-line bg-nx-raised text-center space-y-2">
                    <ClipboardCheck className="mx-auto h-8 w-8 text-nx-ink-3" aria-hidden="true" />
                    <h3 className="font-bold text-nx-ink text-sm">{copy("queueEmpty")}</h3>
                    <p className="text-xs text-nx-ink-2">{copy("queueEmptyHint")}</p>
                  </div>
                )}

                {(pages > 1 || vm.page > 1) && (
                  <div className="flex items-center justify-between pt-2 text-xs">
                    <span className="text-nx-ink-2">
                      {copy("page", { page: result.page, pages })}
                    </span>
                    <div className="flex gap-2">
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        disabled={vm.page <= 1}
                        onClick={() => vm.setPage(vm.page - 1)}
                      >
                        {copy("previous")}
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        disabled={vm.page >= pages}
                        onClick={() => vm.setPage(vm.page + 1)}
                      >
                        {copy("next")}
                      </Button>
                    </div>
                  </div>
                )}
              </>
            )}
          </>
        )}

        {showCorrectionWorkspace && (
          <AttendanceCorrectionWorkspaceModal
            sessions={items}
            initialSessionId={initialCorrectionSessionId}
            onClose={() => setShowCorrectionWorkspace(false)}
          />
        )}
      </div>
    </AcademyWorkspaceGate>
  );
}

function AttendanceCorrectionWorkspaceModal({
  sessions,
  initialSessionId,
  onClose,
}: {
  sessions: TrainingSession[];
  initialSessionId?: string;
  onClose: () => void;
}) {
  const { copy, language, direction } = useAttendanceCopy();
  const scope = useAcademyScope();

  const defaultSessionId =
    initialSessionId || sessions.find((s) => s.status === "Completed")?.id || sessions[0]?.id || "";
  const [selectedSessionId, setSelectedSessionId] = useState<string>(defaultSessionId);

  useEffect(() => {
    if (!selectedSessionId && sessions.length > 0) {
      const target =
        initialSessionId || sessions.find((s) => s.status === "Completed")?.id || sessions[0]?.id;
      if (target) setSelectedSessionId(target);
    }
  }, [sessions, initialSessionId, selectedSessionId]);

  const registerVm = useAttendanceRegister(selectedSessionId, scope);
  const register = registerVm.query.data;
  const rows = useMemo(() => register?.rows ?? [], [register?.rows]);
  const tableRows: AttendanceTableRow[] = useMemo(
    () => rows.map((row) => ({ ...row, id: row.athleteId })),
    [rows],
  );

  const [selectedAthleteId, setSelectedAthleteId] = useState<string>("");

  useEffect(() => {
    if (rows.length > 0) {
      if (!selectedAthleteId || !rows.some((r) => r.athleteId === selectedAthleteId)) {
        const firstWithRecord = rows.find((r) => r.attendance);
        setSelectedAthleteId(firstWithRecord ? firstWithRecord.athleteId : rows[0].athleteId);
      }
    }
  }, [rows, selectedAthleteId]);

  const selectedRow = useMemo(
    () => rows.find((r) => r.athleteId === selectedAthleteId),
    [rows, selectedAthleteId],
  );
  const selectedRowAthleteId = selectedRow?.athleteId ?? null;
  const selectedRowAttendanceStatus = selectedRow?.attendance?.status ?? "Present";
  const selectedRowAttendanceReason = selectedRow?.attendance?.reason ?? "";
  const selectedRowVersion = selectedRow?.attendance?.version ?? null;

  const [correctionStatus, setCorrectionStatus] = useState<AttendanceStatus>("Present");
  const [medicalReason, setMedicalReason] = useState<string>("");
  const [auditReason, setAuditReason] = useState<string>("");
  const [saving, setSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);

  useEffect(() => {
    if (selectedRowAthleteId) {
      setCorrectionStatus(selectedRowAttendanceStatus);
      setMedicalReason(selectedRowAttendanceReason);
      setAuditReason("");
      setSaveSuccess(null);
      setSaveError(null);
    }
  }, [
    selectedRowAthleteId,
    selectedRowVersion,
    selectedRowAttendanceStatus,
    selectedRowAttendanceReason,
  ]);

  const presentCount = useMemo(
    () => rows.filter((r) => r.attendance?.status === "Present").length,
    [rows],
  );
  const lateCount = useMemo(
    () => rows.filter((r) => r.attendance?.status === "Late").length,
    [rows],
  );
  const absentCount = useMemo(
    () =>
      rows.filter(
        (r) =>
          r.attendance?.status === "AbsentExcused" || r.attendance?.status === "AbsentUnexcused",
      ).length,
    [rows],
  );
  const expectedCount = rows.length;
  const presentPercent = expectedCount > 0 ? Math.round((presentCount / expectedCount) * 100) : 0;

  const kpiStats: StatGridItem[] = useMemo(
    () => [
      {
        label: copy("kpiPresent"),
        value: presentCount,
        icon: CheckCircle2,
        delta: `${presentPercent}%`,
        featured: true,
      },
      { label: copy("kpiLate"), value: lateCount, icon: Clock },
      { label: copy("kpiAbsent"), value: absentCount, icon: X },
      { label: copy("kpiExpected"), value: expectedCount, icon: Users },
    ],
    [absentCount, copy, expectedCount, lateCount, presentCount, presentPercent],
  );

  const historyQuery = useAttendanceHistory(selectedSessionId, selectedAthleteId);
  const historyEntries = historyQuery.data ?? [];

  const rosterColumns: CrudColumn<AttendanceTableRow>[] = useMemo(
    () => [
      {
        key: "athlete",
        label: copy("athleteCol"),
        priority: "core",
        render: (_value, row) => {
          const athleteName =
            preferredName(row.displayNameEn, row.displayNameAr, language) ||
            copy("nameUnavailable");
          const isSelected = row.athleteId === selectedAthleteId;
          return (
            <CellIdentity
              primary={<bdi>{athleteName}</bdi>}
              trailing={
                isSelected ? <Badge variant="default">{copy("selectedBadge")}</Badge> : undefined
              }
            />
          );
        },
      },
      {
        key: "status",
        label: copy("currentStatusCol"),
        priority: "core",
        render: (_value, row) => (
          <AttendanceBadge status={row.attendance?.status ?? "Unmarked"} copy={copy} />
        ),
      },
      {
        key: "auditMark",
        label: copy("auditMarkCol"),
        priority: "secondary",
        render: (_value, row) => (
          <span className="text-nx-ink-2 text-xs truncate max-w-[200px] block">
            {row.attendance?.reason ||
              (row.attendance?.version ? `v${row.attendance.version.slice(0, 6)}` : "—")}
          </span>
        ),
      },
    ],
    [copy, language, selectedAthleteId],
  );

  const handleSaveCorrection = async () => {
    if (!selectedRow) return;
    if (!selectedRow.attendance) {
      setSaveError(copy("errNoPriorRecord"));
      return;
    }
    if (!auditReason.trim()) {
      setSaveError(copy("errAuditReasonRequired"));
      return;
    }
    if (
      (correctionStatus === "Medical" || correctionStatus === "AbsentExcused") &&
      !medicalReason.trim()
    ) {
      setSaveError(copy("errMedicalNoteRequired"));
      return;
    }
    if (!registerVm.canCorrect) {
      setSaveError(copy("errOverridePermission"));
      return;
    }

    setSaving(true);
    setSaveError(null);
    setSaveSuccess(null);

    try {
      const failure = await registerVm.correct(selectedAthleteId, {
        expectedVersion: selectedRow.attendance.version,
        expectedSessionVersion: register?.session.version ?? "",
        status: correctionStatus,
        reason: medicalReason.trim() || undefined,
        correctionReason: auditReason.trim(),
      });

      if (failure) {
        setSaveError(copy(failure));
      } else {
        setSaveSuccess(copy("correctionSavedToast"));
        setAuditReason("");
        void historyQuery.refetch();
        void registerVm.refresh(true);
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : copy("correctionFailedGeneric");
      setSaveError(msg);
    } finally {
      setSaving(false);
    }
  };

  const handleDiscard = () => {
    if (selectedRow) {
      setCorrectionStatus(selectedRow.attendance?.status ?? "Present");
      setMedicalReason(selectedRow.attendance?.reason ?? "");
      setAuditReason("");
      setSaveError(null);
      setSaveSuccess(null);
    }
  };

  const selectedAthleteDisplay = selectedRow
    ? preferredName(selectedRow.displayNameEn, selectedRow.displayNameAr, language) ||
      copy("nameUnavailable")
    : "";

  return (
    <Dialog
      open={true}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent
        dir={direction}
        className="w-[calc(100vw-1.5rem)] sm:w-[calc(100vw-3rem)] max-w-7xl h-[92vh] max-h-[96vh] p-0 overflow-hidden flex flex-col border border-nx-line bg-nx-surface text-nx-ink rounded-2xl"
      >
        <div className="shrink-0 flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-5 sm:px-6 py-3.5 border-b border-nx-line bg-nx-raised">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-nx-accent bg-nx-accent-wash text-nx-accent">
              <ClipboardCheck className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <DialogTitle className="text-base sm:text-lg font-semibold tracking-tight text-nx-ink">
                  {copy("correctionsWorkspaceBtn")}
                </DialogTitle>
                <Badge variant="outline" className="hidden sm:inline-flex font-mono">
                  {copy("governedBadge")}
                </Badge>
              </div>
              <DialogDescription className="text-xs text-nx-ink-2 truncate max-w-xl">
                {copy("correctionsSubtitle")}
              </DialogDescription>
            </div>
          </div>

          <div className="flex items-center gap-2.5 flex-wrap sm:flex-nowrap">
            {sessions.length > 0 && (
              <div className="flex items-center gap-1.5">
                <Label
                  htmlFor="correction-session-select"
                  className="text-xs text-nx-ink-2 shrink-0"
                >
                  {copy("sessionLabel")}
                </Label>
                <Select value={selectedSessionId} onValueChange={setSelectedSessionId}>
                  <SelectTrigger
                    id="correction-session-select"
                    className="w-56"
                    aria-label={copy("selectSessionLabel")}
                  >
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {sessions.map((s) => (
                      <SelectItem key={s.id} value={s.id}>
                        {s.groupName(language) || copy("trainingCohortFallback")} ({copy(s.status)})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}

            <Button type="button" size="sm" variant="outline" onClick={onClose} className="gap-1.5">
              <ArrowLeft className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
              <span>{copy("backToSessionAttendance")}</span>
            </Button>
          </div>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-6 space-y-6">
          <StatGrid items={kpiStats} columns={4} />

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-8 rounded-2xl border border-nx-line bg-nx-raised p-5 space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-nx-line">
                <div className="flex items-center gap-2">
                  <strong className="text-sm md:text-base font-bold text-nx-ink">
                    {copy("registerCorrectionMode")}
                  </strong>
                  {register?.session?.version && (
                    <Badge variant="outline" className="font-mono">
                      v{register.session.version.slice(0, 8)}
                    </Badge>
                  )}
                </div>
                <Button type="button" size="sm" variant="ghost" onClick={handleDiscard}>
                  {copy("restoreRecord")}
                </Button>
              </div>

              <Alert>
                <ShieldAlert className="h-4 w-4 text-nx-accent" aria-hidden="true" />
                <AlertDescription>{copy("correctionNotice")}</AlertDescription>
              </Alert>

              {saveSuccess && (
                <Alert>
                  <CheckCircle2 className="h-4 w-4 text-nx-accent" aria-hidden="true" />
                  <AlertDescription>{saveSuccess}</AlertDescription>
                </Alert>
              )}
              {saveError && (
                <Alert variant="destructive">
                  <AlertCircle className="h-4 w-4" aria-hidden="true" />
                  <AlertDescription>{saveError}</AlertDescription>
                </Alert>
              )}

              <TanStackCrudTable<AttendanceTableRow>
                tableId="academy.attendance-roster"
                data={tableRows}
                columns={rosterColumns}
                loading={registerVm.query.isPending}
                emptyLabel={copy("noRosterRecords")}
                selectedRowId={selectedAthleteId}
                onRowClick={(row) => setSelectedAthleteId(row.athleteId)}
                enableResponsiveColumns
                enableDensityToggle
                hidePagination
                renderRowActionButtons={(row) => {
                  const isSelected = row.athleteId === selectedAthleteId;
                  return (
                    <Button
                      type="button"
                      size="sm"
                      variant={isSelected ? "default" : "outline"}
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedAthleteId(row.athleteId);
                      }}
                    >
                      {isSelected ? copy("editingBtn") : copy("editBtn")}
                    </Button>
                  );
                }}
                renderMobileCard={(row) => {
                  const isSelected = row.athleteId === selectedAthleteId;
                  const athleteName =
                    preferredName(row.displayNameEn, row.displayNameAr, language) ||
                    copy("nameUnavailable");
                  return (
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setSelectedAthleteId(row.athleteId)}
                      className={`w-full h-auto flex-col items-stretch text-start p-3 rounded-xl border transition-colors ${
                        isSelected
                          ? "border-nx-accent bg-nx-accent-wash"
                          : "border-nx-line bg-nx-surface"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-xs text-nx-ink">
                          <bdi>{athleteName}</bdi>
                        </span>
                        <AttendanceBadge
                          status={row.attendance?.status ?? "Unmarked"}
                          copy={copy}
                        />
                      </div>
                      {row.attendance?.reason && (
                        <p className="text-xs text-nx-ink-2 mt-1 truncate" dir="auto">
                          {row.attendance.reason}
                        </p>
                      )}
                    </Button>
                  );
                }}
              />
            </div>

            <div className="lg:col-span-4 rounded-2xl border border-nx-line bg-nx-raised p-5 space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-nx-line">
                <strong className="text-sm md:text-base font-bold text-nx-ink">
                  {copy("auditTrailTitle")}
                </strong>
                <Badge variant="outline">{copy("readOnlyLogBadge")}</Badge>
              </div>

              <div className="space-y-3">
                <div className="text-xs text-nx-ink-2 font-semibold">
                  {copy("sessionAthleteInfo")}
                </div>
                <div className="h-px bg-nx-line" />

                <div className="space-y-2 text-xs">
                  <div className="flex justify-between items-center py-1 border-b border-nx-line">
                    <span className="text-nx-ink-2">{copy("sessionLabel")}</span>
                    <b className="text-nx-ink truncate max-w-[180px]">
                      {register?.session
                        ? register.session.groupName(language) || copy("trainingCohortFallback")
                        : "—"}
                    </b>
                  </div>
                  <div className="flex justify-between items-center py-1 border-b border-nx-line">
                    <span className="text-nx-ink-2">{copy("sessionStatusLabel")}</span>
                    <Badge
                      variant={sessionStatusVariants[register?.session?.status ?? "Completed"]}
                    >
                      {copy(register?.session?.status ?? "Completed")}
                    </Badge>
                  </div>
                  <div className="flex justify-between items-center py-1 border-b border-nx-line">
                    <span className="text-nx-ink-2">{copy("recordVersionLabel")}</span>
                    <b className="text-nx-ink font-mono">
                      {selectedRow?.attendance?.version
                        ? `v${selectedRow.attendance.version.slice(0, 8)}`
                        : "v1"}
                    </b>
                  </div>
                  <div className="flex justify-between items-center py-1 border-b border-nx-line">
                    <span className="text-nx-ink-2">{copy("athleteCol")}</span>
                    <b className="text-nx-ink truncate max-w-[180px]">
                      {selectedAthleteDisplay || "—"}
                    </b>
                  </div>
                  <div className="flex justify-between items-center py-1 border-b border-nx-line">
                    <span className="text-nx-ink-2">{copy("reasonRequiredLabel")}</span>
                    <Badge variant={auditReason.trim() ? "success" : "warning"}>
                      {auditReason.trim() ? copy("providedBadge") : copy("requiredBadge")}
                    </Badge>
                  </div>
                </div>

                <div className="h-px bg-nx-line" />
                <div className="text-xs text-nx-ink-2 font-semibold">
                  {copy("immutableAuditHistory")}
                </div>

                <div className="space-y-2 mt-2 max-h-56 overflow-y-auto">
                  {historyQuery.isPending ? (
                    <LoadingRegion loading={true} label={copy("loadingHistory")}>
                      <div className="space-y-2 py-2">
                        <TableSkeleton rows={3} columns={2} />
                        <span className="block text-center text-xs text-nx-ink-2">
                          {copy("loadingHistory")}
                        </span>
                      </div>
                    </LoadingRegion>
                  ) : historyEntries.length > 0 ? (
                    historyEntries.map((entry) => (
                      <div
                        key={entry.after.version}
                        className="p-3 rounded-xl bg-nx-surface border border-nx-line space-y-1.5"
                      >
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-bold text-nx-accent">
                            {copy(entry.before?.status ?? "Unmarked")} →{" "}
                            {copy(entry.after?.status ?? "Unmarked")}
                          </span>
                          <span className="text-nx-ink-2">
                            {formatSessionTime(
                              entry.changedAtUtc,
                              register?.session.data.timeZoneId ?? "UTC",
                              language,
                            )}
                          </span>
                        </div>
                        <div
                          className="text-xs text-nx-ink [overflow-wrap:anywhere] font-medium"
                          dir="auto"
                        >
                          {entry.correctionReason || copy("adminCorrectionFallback")}
                        </div>
                        <div className="text-xs text-nx-ink-3 font-mono truncate">
                          {copy("actorShort", { actor: copy("actorUnavailable") })}
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="p-3 rounded-xl bg-nx-surface border border-nx-line text-center text-xs text-nx-ink-2">
                      {copy("noAuditRecords")}
                    </div>
                  )}
                </div>

                <Alert>
                  <AlertDescription className="text-xs">{copy("auditPolicyNote")}</AlertDescription>
                </Alert>
              </div>
            </div>
          </div>
        </div>

        <div className="shrink-0 border-t border-nx-line bg-nx-raised p-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-2">
              <span className="font-semibold text-nx-ink">
                {selectedRow ? (
                  <>
                    {copy("selectedAthleteLabel")}{" "}
                    <strong className="text-nx-accent font-bold">
                      <bdi>{selectedAthleteDisplay}</bdi>
                    </strong>{" "}
                    <span className="text-nx-ink-2">
                      ({copy(selectedRow.attendance?.status ?? "Unmarked")})
                    </span>
                  </>
                ) : (
                  <span className="text-nx-ink-2">{copy("selectAthleteHint")}</span>
                )}
              </span>
              {!registerVm.canCorrect && <Badge variant="warning">{copy("readOnlyBadge")}</Badge>}
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <div className="flex items-center gap-1.5">
                <Label
                  htmlFor="correction-status-select"
                  className="text-xs text-nx-ink-2 font-medium"
                >
                  {copy("newStatusLabel")}
                </Label>
                <Select
                  value={correctionStatus}
                  onValueChange={(value) => setCorrectionStatus(value as AttendanceStatus)}
                  disabled={!registerVm.canCorrect || !selectedRow}
                >
                  <SelectTrigger
                    id="correction-status-select"
                    aria-label={copy("newStatusAria")}
                    data-testid="correction-status-select"
                    className="w-40"
                  >
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {ATTENDANCE_STATUSES.map((st) => (
                      <SelectItem key={st} value={st}>
                        {copy(st)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {(correctionStatus === "Medical" || correctionStatus === "AbsentExcused") && (
                <div className="flex-1 sm:w-56 min-w-[180px]">
                  <Input
                    type="text"
                    value={medicalReason}
                    onChange={(e) => setMedicalReason(e.target.value)}
                    placeholder={copy("medicalNotePlaceholder")}
                    disabled={!registerVm.canCorrect || !selectedRow}
                    aria-label={copy("medicalNoteAria")}
                    data-testid="medical-reason-input"
                  />
                </div>
              )}

              <div className="flex-1 sm:w-64 min-w-[200px]">
                <Input
                  type="text"
                  value={auditReason}
                  onChange={(e) => setAuditReason(e.target.value)}
                  placeholder={copy("auditReasonPlaceholder")}
                  disabled={!registerVm.canCorrect || !selectedRow}
                  aria-label={copy("auditReasonAria")}
                  data-testid="correction-reason-input"
                />
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={handleDiscard}
                  disabled={saving || !selectedRow}
                >
                  {copy("discardBtn")}
                </Button>
                <Button
                  type="button"
                  size="sm"
                  onClick={handleSaveCorrection}
                  loading={saving}
                  disabled={
                    saving ||
                    !auditReason.trim() ||
                    ((correctionStatus === "Medical" || correctionStatus === "AbsentExcused") &&
                      !medicalReason.trim()) ||
                    !registerVm.canCorrect ||
                    !selectedRow?.attendance
                  }
                  data-testid="save-correction-button"
                >
                  {saving ? copy("saving") : copy("saveAuditedCorrection")}
                </Button>
              </div>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
