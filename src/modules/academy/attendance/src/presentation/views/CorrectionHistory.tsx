import { Alert, AlertDescription } from "@core/ui/alert";
import { Badge } from "@core/ui/badge";
import { LoadingRegion } from "@core/ui/loading-region";
import { TableSkeleton } from "@core/ui/skeleton-composites";
import { formatSessionTime } from "@modules/academy/shared";
import { type AttendanceRow } from "../../domain/entities/Attendance";
import { AttendanceFailure } from "../components/AttendancePrimitives";
import { useAttendanceCopy } from "../viewmodels/useAttendanceCopy";
import {
  attendanceFailure,
  useAttendanceHistory,
  useAttendanceRegister,
} from "../viewmodels/useAttendanceViewModel";
import { sessionStatusVariants } from "./sessionStatusVariants";
type Register = ReturnType<typeof useAttendanceRegister>;
export function CorrectionHistory({
  register,
  selectedRow,
  auditReason,
  selectedAthleteDisplay,
  sessionId,
}: {
  register: Register["query"]["data"];
  selectedRow?: AttendanceRow;
  auditReason: string;
  selectedAthleteDisplay: string;
  sessionId: string;
}) {
  const { copy, language } = useAttendanceCopy();
  const historyQuery = useAttendanceHistory(sessionId, selectedRow?.athleteId ?? "");
  const historyEntries = historyQuery.data ?? [];
  return (
    <div className="lg:col-span-4 rounded-2xl border border-nx-line bg-nx-raised p-5 space-y-4">
      <div className="flex items-center justify-between pb-3 border-b border-nx-line">
        <strong className="text-sm md:text-base font-bold text-nx-ink">
          {copy("auditTrailTitle")}
        </strong>
        <Badge variant="outline">{copy("readOnlyLogBadge")}</Badge>
      </div>

      <div className="space-y-3">
        <div className="text-xs text-nx-ink-2 font-semibold">{copy("sessionAthleteInfo")}</div>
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
            <Badge variant={sessionStatusVariants[register?.session?.status ?? "Completed"]}>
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
            <b className="text-nx-ink truncate max-w-[180px]">{selectedAthleteDisplay || "—"}</b>
          </div>
          <div className="flex justify-between items-center py-1 border-b border-nx-line">
            <span className="text-nx-ink-2">{copy("reasonRequiredLabel")}</span>
            <Badge variant={auditReason.trim() ? "success" : "warning"}>
              {auditReason.trim() ? copy("providedBadge") : copy("requiredBadge")}
            </Badge>
          </div>
        </div>

        <div className="h-px bg-nx-line" />
        <div className="text-xs text-nx-ink-2 font-semibold">{copy("immutableAuditHistory")}</div>

        <div className="space-y-2 mt-2 max-h-56 overflow-y-auto">
          {historyQuery.isError ? (
            <AttendanceFailure
              message={attendanceFailure(historyQuery.error)}
              copy={copy}
              retry={{ action: () => void historyQuery.refetch() }}
            />
          ) : selectedRow && historyQuery.isPending ? (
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
  );
}
