import { useState } from "react";
import {
  Calendar,
  CheckCircle2,
  CheckSquare,
  ClipboardCheck,
  Clock,
  RefreshCw,
  Users,
} from "lucide-react";
import { DataExchangeToolbarActions } from "@core/data-exchange";
import { Button } from "@core/ui/button";
import { Label } from "@core/ui/label";
import { LoadingRegion } from "@core/ui/loading-region";
import { CardGridSkeleton } from "@core/ui/skeleton-composites";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@core/ui/select";
import { StatGrid, type StatGridItem } from "@core/ui/stat-card";
import {
  AcademyWorkspaceGate,
  SESSION_STATUSES,
  useAcademyScope,
  type SessionStatus,
} from "@modules/academy/shared";
import { AttendanceFailure } from "../components/AttendancePrimitives";
import { useAttendanceCopy } from "../viewmodels/useAttendanceCopy";
import { attendanceFailure, useAttendanceQueue } from "../viewmodels/useAttendanceViewModel";
import { AttendanceSessionCard } from "./AttendanceSessionCard";
import { AttendanceCorrectionWorkspaceModal } from "./AttendanceCorrectionWorkspaceModal";
const ALL = "all";
export function AttendanceQueueView() {
  const { copy, direction } = useAttendanceCopy();
  const scope = useAcademyScope();
  const vm = useAttendanceQueue();
  const result = vm.query.data;
  const pages = result ? Math.max(1, Math.ceil(result.totalCount / result.pageSize)) : 1;

  const [correction, setCorrection] = useState<{ sessionId?: string } | null>(() => {
    if (typeof window === "undefined") return null;
    const params = new URLSearchParams(window.location.search);
    return params.get("view") === "corrections" || params.get("corrections") === "true"
      ? { sessionId: params.get("sessionId") || undefined }
      : null;
  });
  const items = result?.items ?? [];
  const totalSessionsCount = result?.totalCount ?? items.length;
  const completedCount = items.filter((s) => s.status === "Completed").length;
  const scheduledCount = items.filter(
    (s) => s.status === "Scheduled" || s.status === "InProgress",
  ).length;
  const kpiItems: StatGridItem[] = [
    {
      label: copy("kpiTodaySessions"),
      value: totalSessionsCount,
      icon: Calendar,
      featured: true,
    },
    {
      label: copy("kpiCompletedSheets"),
      value: `${completedCount} / ${totalSessionsCount}`,
      icon: CheckCircle2,
    },
    {
      label: copy("kpiPending"),
      value: scheduledCount,
      icon: Clock,
    },
    {
      label: copy("kpiCohortReadiness"),
      value: items.length,
      icon: Users,
    },
  ];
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
                disabled={!vm.canView}
                onClick={() => {
                  const firstCompleted = items.find((s) => s.status === "Completed")?.id;
                  setCorrection({ sessionId: firstCompleted || items[0]?.id });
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
                    {result.items.map((session) => (
                      <AttendanceSessionCard
                        key={session.id}
                        session={session}
                        onAudit={() => {
                          setCorrection({ sessionId: session.id });
                        }}
                      />
                    ))}{" "}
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

        {vm.canView && correction && (
          <AttendanceCorrectionWorkspaceModal
            key={JSON.stringify(scope)}
            sessions={items}
            initialSessionId={correction.sessionId}
            onClose={() => setCorrection(null)}
          />
        )}
      </div>
    </AcademyWorkspaceGate>
  );
}
