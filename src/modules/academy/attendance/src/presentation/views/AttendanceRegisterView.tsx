"use client";

import Link from "@core/routing/link";
import {
  ArrowLeft,
  CheckCheck,
  ClipboardCheck,
  LockKeyhole,
  CheckCircle2,
  Users,
  Save,
} from "lucide-react";
import { Alert, AlertDescription } from "@core/ui/alert";
import { Badge } from "@core/ui/badge";
import { Button } from "@core/ui/button";
import { LoadingRegion } from "@core/ui/loading-region";
import { TableSkeleton } from "@core/ui/skeleton-composites";
import { AcademyWorkspaceGate, useAcademyScope } from "@modules/academy/shared";
import { canMarkAttendance } from "../../domain/attendance-draft";
import {
  ATTENDANCE_BULK_LIMIT,
  ATTENDANCE_STATUSES,
  type AttendanceRegister,
  type AttendanceRow,
} from "../../domain/entities/Attendance";
import {
  AttendanceCorrectionDialog,
  AttendanceHistoryDialog,
} from "../components/AttendanceDialogs";
import {
  AttendanceBadge,
  AttendanceFailure,
  attendanceName,
  AttendanceReasonField,
  AttendanceSessionContext,
} from "../components/AttendancePrimitives";
import { useAttendanceCopy, type AttendanceCopy } from "../viewmodels/useAttendanceCopy";
import { attendanceFailure, useAttendanceRegister } from "../viewmodels/useAttendanceViewModel";

type RegisterViewModel = ReturnType<typeof useAttendanceRegister>;

export function AttendanceRegisterView({ sessionId }: { sessionId: string }) {
  const scope = useAcademyScope();
  return (
    <RegisterBody key={JSON.stringify([sessionId, ...scope])} sessionId={sessionId} scope={scope} />
  );
}

function RegisterBody({
  sessionId,
  scope,
}: {
  sessionId: string;
  scope: ReturnType<typeof useAcademyScope>;
}) {
  const { copy, direction, language } = useAttendanceCopy();
  const vm = useAttendanceRegister(sessionId, scope);
  const register = vm.query.data;
  const readError = vm.query.isError ? attendanceFailure(vm.query.error) : null;
  const accessError = readError === "forbidden" || readError === "notFound";
  const reload = () => void vm.refresh();

  return (
    <AcademyWorkspaceGate>
      <div
        dir={direction}
        className="relative min-h-[calc(100vh-3.5rem)] w-full bg-nx-surface text-nx-ink p-4 md:p-6 space-y-6"
      >
        <div className="flex items-center justify-between">
          <Link
            href="/academy/attendance"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-nx-line bg-nx-raised text-xs text-nx-ink-2 hover:text-nx-ink hover:border-nx-line-hi transition-colors"
          >
            <ArrowLeft className="h-4 w-4 rtl:rotate-180" />
            <span>{copy("backToQueue")}</span>
          </Link>
        </div>

        <div className="rounded-2xl border border-nx-line bg-nx-raised p-5">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-nx-accent bg-nx-accent-wash text-nx-accent">
                <ClipboardCheck className="h-6 w-6" />
              </div>
              <div>
                <h1 className="text-xl font-semibold tracking-tight text-nx-ink">
                  {copy("registerTitle")}
                </h1>
                <p className="text-xs md:text-sm text-nx-ink-2 mt-0.5">{copy("eyebrow")}</p>
              </div>
            </div>
          </div>
        </div>

        {!vm.canView ? (
          <AttendanceFailure message="forbidden" copy={copy} />
        ) : (
          <>
            {vm.query.isPending && (
              <LoadingRegion loading={true} label={copy("loadingRoster")}>
                <div className="space-y-3">
                  <TableSkeleton rows={6} columns={4} />
                  <p className="text-center text-xs text-nx-ink-2">{copy("loadingRoster")}</p>
                </div>
              </LoadingRegion>
            )}

            {readError && (!register || accessError || !vm.failure) && (
              <AttendanceFailure
                message={readError}
                copy={copy}
                retry={{ action: reload }}
                disabled={vm.query.isFetching}
              />
            )}

            {register && !accessError && (
              <div className="space-y-5">
                <div className="rounded-2xl border border-nx-line bg-nx-raised p-5">
                  <AttendanceSessionContext session={register.session} copy={copy} />
                </div>

                {!vm.canRecord && (
                  <Alert>
                    <LockKeyhole className="h-4 w-4" aria-hidden="true" />
                    <AlertDescription>
                      {copy(
                        register.session.status === "Cancelled"
                          ? "cancelled"
                          : vm.canCorrect
                            ? "correctionsOnly"
                            : "readOnly",
                      )}
                    </AlertDescription>
                  </Alert>
                )}

                {vm.notice && (
                  <Alert>
                    <CheckCircle2 className="h-4 w-4 text-nx-accent" aria-hidden="true" />
                    <AlertDescription>{copy(vm.notice)}</AlertDescription>
                  </Alert>
                )}

                {vm.failure && (
                  <AttendanceFailure
                    message={vm.failure}
                    copy={copy}
                    disabled={vm.busy || vm.query.isFetching}
                    retry={vm.canRetry ? { action: vm.retry, label: "retrySave" } : undefined}
                    reload={vm.needsReload ? reload : undefined}
                  />
                )}

                <Roster register={register} vm={vm} copy={copy} language={language} />
              </div>
            )}
          </>
        )}
      </div>
    </AcademyWorkspaceGate>
  );
}

function Roster({
  register,
  vm,
  copy,
  language,
}: {
  register: AttendanceRegister;
  vm: RegisterViewModel;
  copy: AttendanceCopy;
  language: "en" | "ar";
}) {
  const savedCount = register.rows.filter((row) => row.attendance).length;
  const multipleBatches = vm.draftCount > ATTENDANCE_BULK_LIMIT;

  return (
    <section
      aria-labelledby="attendance-roster-title"
      aria-busy={vm.busy || vm.query.isFetching}
      className="space-y-4"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-2xl border border-nx-line bg-nx-raised">
        <div>
          <h2
            id="attendance-roster-title"
            className="text-sm font-bold text-nx-ink flex items-center gap-2"
          >
            <Users className="h-4 w-4 text-nx-accent" aria-hidden="true" />
            <span>{copy("roster")}</span>
          </h2>
          <div className="flex flex-wrap items-center gap-2 mt-1.5 text-xs">
            <Badge variant="outline">{copy("rosterCount", { count: register.rows.length })}</Badge>
            <Badge variant="success">{copy("savedCount", { count: savedCount })}</Badge>
            {vm.canRecord && vm.draftCount > 0 && (
              <Badge variant="info">{copy("markedCount", { count: vm.draftCount })}</Badge>
            )}
          </div>
        </div>

        {vm.canRecord && vm.markableCount > 0 && (
          <Button
            type="button"
            variant="outline"
            disabled={vm.locked || vm.draftCount === vm.markableCount}
            onClick={vm.fillPresent}
            className="gap-1.5"
          >
            <CheckCheck className="h-4 w-4" aria-hidden="true" />
            <span>{copy("markAll")}</span>
          </Button>
        )}
      </div>

      {register.rows.length ? (
        <ul className="space-y-2.5">
          {register.rows.map((row) => (
            <RosterRow
              key={row.athleteId}
              row={row}
              register={register}
              vm={vm}
              copy={copy}
              language={language}
            />
          ))}
        </ul>
      ) : (
        <div className="p-8 rounded-2xl border border-nx-line bg-nx-raised text-center text-xs text-nx-ink-2">
          {copy("rosterEmpty")}
        </div>
      )}

      {vm.canRecord && vm.markableCount > 0 && (
        <div className="p-4 rounded-2xl border border-nx-accent bg-nx-accent-wash flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-0.5">
            <span className="block text-xs font-semibold text-nx-ink">
              {copy("saveSummary", {
                marked: vm.draftCount,
                unmarked: vm.markableCount - vm.draftCount,
              })}
            </span>
            {multipleBatches && (
              <p className="text-xs text-nx-ink-2">
                {copy("batchHint", { max: ATTENDANCE_BULK_LIMIT })}
              </p>
            )}
          </div>

          <Button
            type="button"
            disabled={vm.locked || !vm.draftCount}
            onClick={vm.save}
            loading={vm.busy}
            className="gap-2"
          >
            {!vm.busy && <Save className="h-4 w-4" aria-hidden="true" />}
            <span>
              {copy(
                vm.busy
                  ? "saving"
                  : vm.query.isFetching
                    ? "refreshing"
                    : multipleBatches
                      ? "saveBatch"
                      : "saveAttendance",
                { count: ATTENDANCE_BULK_LIMIT },
              )}
            </span>
          </Button>
        </div>
      )}
    </section>
  );
}

function RosterRow({
  row,
  register,
  vm,
  copy,
  language,
}: {
  row: AttendanceRow;
  register: AttendanceRegister;
  vm: RegisterViewModel;
  copy: AttendanceCopy;
  language: "en" | "ar";
}) {
  const { athleteId, attendance } = row;
  const name = attendanceName(row, language, copy);
  const mark = vm.draft[athleteId];

  return (
    <li className="p-4 rounded-xl border border-nx-line bg-nx-raised space-y-3">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="h-9 w-9 rounded-full border border-nx-accent bg-nx-accent-wash text-nx-accent flex items-center justify-center font-bold text-xs shrink-0">
            {name.slice(0, 2).toUpperCase()}
          </div>
          <div>
            <h3 className="text-xs font-bold text-nx-ink">
              <bdi>{name}</bdi>
            </h3>
            <div className="flex items-center gap-2 mt-0.5">
              {(!vm.canRecord || !canMarkAttendance(row)) && (
                <AttendanceBadge status={attendance?.status ?? "Unmarked"} copy={copy} />
              )}
              {!row.isEligible && <Badge variant="destructive">{copy("notEligible")}</Badge>}
            </div>
            {attendance?.reason && (
              <p className="text-xs text-nx-ink-2 mt-0.5" dir="auto">
                {attendance.reason}
              </p>
            )}
          </div>
        </div>

        {attendance && (
          <div className="flex items-center gap-2">
            {vm.canCorrect && (
              <AttendanceCorrectionDialog
                name={name}
                record={attendance}
                sessionVersion={register.session.version}
                copy={copy}
                disabled={vm.locked}
                onSave={(correction) => vm.correct(athleteId, correction)}
                onReload={() => void vm.refresh()}
              />
            )}
            <AttendanceHistoryDialog
              name={name}
              sessionId={register.session.id}
              record={attendance}
              timeZone={register.session.data.timeZoneId}
              copy={copy}
            />
          </div>
        )}
      </div>

      {vm.canRecord && canMarkAttendance(row) && (
        <div className="pt-2 border-t border-nx-line flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
          <div
            className="flex flex-wrap items-center gap-1.5"
            role="group"
            aria-label={copy("athleteStatus", { name })}
          >
            {ATTENDANCE_STATUSES.map((status) => {
              const isMarked = (mark?.status || attendance?.status) === status;
              return (
                <Button
                  key={status}
                  type="button"
                  size="sm"
                  variant={isMarked ? "default" : "outline"}
                  aria-pressed={isMarked}
                  disabled={vm.locked}
                  onClick={() => vm.mark(athleteId, status)}
                >
                  {copy(status)}
                </Button>
              );
            })}
          </div>

          {mark && mark.status !== "Present" && (
            <div className="sm:max-w-xs w-full">
              <AttendanceReasonField
                mark={mark}
                copy={copy}
                disabled={vm.locked}
                invalid={vm.invalidAthletes.includes(athleteId)}
                onChange={(reason) => vm.changeReason(athleteId, reason)}
              />
            </div>
          )}
        </div>
      )}
    </li>
  );
}
