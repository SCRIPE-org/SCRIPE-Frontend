import { useState } from "react";
import { ArrowLeft, ClipboardCheck } from "lucide-react";
import { Badge } from "@core/ui/badge";
import { Button } from "@core/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@core/ui/dialog";
import { Label } from "@core/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@core/ui/select";
import { preferredName, useAcademyScope, type TrainingSession } from "@modules/academy/shared";
import { AttendanceFailure } from "../components/AttendancePrimitives";
import { useAttendanceCopy } from "../viewmodels/useAttendanceCopy";
import { attendanceFailure, useAttendanceRegister } from "../viewmodels/useAttendanceViewModel";
import { CorrectionStats } from "./CorrectionStats";
import { CorrectionActions } from "./CorrectionActions";
import { CorrectionHistory } from "./CorrectionHistory";
import { CorrectionRoster } from "./CorrectionRoster";
import { useAttendanceCorrection } from "../viewmodels/useAttendanceCorrection";
export function AttendanceCorrectionWorkspaceModal({
  sessions,
  initialSessionId,
  onClose,
}: {
  sessions: TrainingSession[];
  initialSessionId?: string;
  onClose: () => void;
}) {
  const [choice, setSelectedSessionId] = useState("");
  const selectedSessionId =
    choice ||
    initialSessionId ||
    sessions.find((s) => s.status === "Completed")?.id ||
    sessions[0]?.id ||
    "";
  return (
    <SessionCorrection
      key={selectedSessionId}
      {...{ sessions, selectedSessionId, setSelectedSessionId, onClose }}
    />
  );
}
function SessionCorrection({
  sessions,
  selectedSessionId,
  setSelectedSessionId,
  onClose,
}: {
  sessions: TrainingSession[];
  selectedSessionId: string;
  setSelectedSessionId: (id: string) => void;
  onClose: () => void;
}) {
  const { copy, language, direction } = useAttendanceCopy();
  const scope = useAcademyScope();
  const registerVm = useAttendanceRegister(selectedSessionId, scope);
  const register = registerVm.query.data;

  const rows = register?.rows ?? [];
  const [choice, setSelectedAthleteId] = useState("");
  const selectedRow =
    rows.find((row) => row.athleteId === choice) ?? rows.find((row) => row.attendance) ?? rows[0];
  const selectedAthleteId = selectedRow?.athleteId ?? "";
  const draft = useAttendanceCorrection(
    {
      canCorrect: registerVm.canCorrect,
      locked: registerVm.locked,
      correct: registerVm.correct,
      sessionVersion: register?.session.version,
    },
    selectedRow,
  );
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
          <CorrectionStats rows={rows} />
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {registerVm.query.isError || registerVm.needsReload ? (
              <div className="lg:col-span-8">
                <AttendanceFailure
                  message={registerVm.failure ?? attendanceFailure(registerVm.query.error)}
                  copy={copy}
                  retry={{ action: () => void registerVm.refresh() }}
                />
              </div>
            ) : (
              <CorrectionRoster
                rows={rows}
                version={register?.session.version}
                loading={!!selectedSessionId && registerVm.query.isPending}
                selectedAthleteId={selectedAthleteId}
                setSelectedAthleteId={setSelectedAthleteId}
                handleDiscard={draft.handleDiscard}
                saveSuccess={draft.saveSuccess}
                saveError={draft.saveError}
              />
            )}
            <CorrectionHistory
              auditReason={draft.auditReason}
              register={register}
              selectedRow={selectedRow}
              selectedAthleteDisplay={selectedAthleteDisplay}
              sessionId={selectedSessionId}
            />
          </div>
        </div>

        <CorrectionActions
          selectedRow={selectedRow}
          selectedAthleteDisplay={selectedAthleteDisplay}
          canCorrect={registerVm.canCorrect}
          draft={draft}
        />
      </DialogContent>
    </Dialog>
  );
}
