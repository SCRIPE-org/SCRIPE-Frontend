import { Badge } from "@core/ui/badge";
import { Button } from "@core/ui/button";
import { Input } from "@core/ui/input";
import { Label } from "@core/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@core/ui/select";
import {
  ATTENDANCE_STATUSES,
  type AttendanceRow,
  type AttendanceStatus,
} from "../../domain/entities/Attendance";
import { useAttendanceCopy } from "../viewmodels/useAttendanceCopy";
import type { useAttendanceCorrection } from "../viewmodels/useAttendanceCorrection";
export function CorrectionActions({
  selectedRow,
  selectedAthleteDisplay,
  canCorrect,
  draft,
}: {
  selectedRow?: AttendanceRow;
  selectedAthleteDisplay: string;
  canCorrect: boolean;
  draft: ReturnType<typeof useAttendanceCorrection>;
}) {
  const { copy } = useAttendanceCopy();
  const {
    canSave,
    needsReason,
    correctionStatus,
    setCorrectionStatus,
    medicalReason,
    setMedicalReason,
    auditReason,
    setAuditReason,
    saving,
    handleDiscard,
    handleSaveCorrection,
  } = draft;
  return (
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
          {!canCorrect && <Badge variant="warning">{copy("readOnlyBadge")}</Badge>}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center gap-1.5">
            <Label htmlFor="correction-status-select" className="text-xs text-nx-ink-2 font-medium">
              {copy("newStatusLabel")}
            </Label>
            <Select
              value={correctionStatus}
              onValueChange={(value) => setCorrectionStatus(value as AttendanceStatus)}
              disabled={!canCorrect || saving || !selectedRow}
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

          {needsReason && (
            <div className="flex-1 sm:w-56 min-w-[180px]">
              <Input
                type="text"
                value={medicalReason}
                onChange={(e) => setMedicalReason(e.target.value)}
                placeholder={copy("medicalNotePlaceholder")}
                disabled={!canCorrect || saving || !selectedRow}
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
              disabled={!canCorrect || saving || !selectedRow}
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
              disabled={!canSave}
              data-testid="save-correction-button"
            >
              {saving ? copy("saving") : copy("saveAuditedCorrection")}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
