import { useRef, useLayoutEffect, useState } from "react";
import { type AttendanceRow, type AttendanceStatus } from "../../domain/entities/Attendance";
import { useAttendanceCopy } from "./useAttendanceCopy";
import type { useAttendanceRegister } from "./useAttendanceViewModel";

import { attendanceReasonRequired } from "../../domain/attendance-draft";
import { ATTENDANCE_REASON_LIMIT } from "../../domain/entities/Attendance";
type Register = Pick<
  ReturnType<typeof useAttendanceRegister>,
  "canCorrect" | "locked" | "correct"
> & { sessionVersion?: string };
export function useAttendanceCorrection(registerVm: Register, selectedRow?: AttendanceRow) {
  const { copy } = useAttendanceCopy();
  const sessionVersion = registerVm.sessionVersion;

  const canCorrect = registerVm.canCorrect;
  const selectedRowAthleteId = selectedRow?.athleteId ?? null;
  const selectedRowAttendanceStatus = selectedRow?.attendance?.status ?? "Present";
  const selectedRowAttendanceReason = selectedRow?.attendance?.reason ?? "";
  const selectedRowVersion = selectedRow?.attendance?.version ?? null;

  const key = JSON.stringify([
    selectedRowAthleteId,
    selectedRowVersion,
    selectedRowAttendanceStatus,
    selectedRowAttendanceReason,
    canCorrect,
  ]);
  function initial() {
    return {
      key,
      instance: Symbol(),
      correctionStatus: selectedRowAttendanceStatus,
      medicalReason: selectedRowAttendanceReason,
      auditReason: "",
      saving: false,
      saveSuccess: null as string | null,
      saveError: null as string | null,
    };
  }
  const [draft, setDraft] = useState(initial);
  if (draft.key !== key) setDraft(initial());
  const current = useRef<typeof draft | null>(null);
  useLayoutEffect(() => {
    current.current = draft;
    return () => {
      current.current = null;
    };
  }, [draft]);
  const { correctionStatus, medicalReason, auditReason, saving, saveSuccess, saveError } = draft;
  function update(changes: Partial<typeof draft>) {
    setDraft((prev) => (prev.instance === draft.instance ? { ...prev, ...changes } : prev));
  }
  const needsReason = attendanceReasonRequired(correctionStatus);
  const reason =
    needsReason || correctionStatus === selectedRowAttendanceStatus ? medicalReason.trim() : "";
  const canSave =
    canCorrect &&
    !registerVm.locked &&
    !saving &&
    !!selectedRowVersion &&
    !!sessionVersion &&
    !!auditReason.trim() &&
    (!needsReason || !!reason);
  async function handleSaveCorrection() {
    if (
      current.current !== draft ||
      !canSave ||
      !selectedRowVersion ||
      !sessionVersion ||
      !selectedRowAthleteId
    )
      return;

    if (
      reason.length > ATTENDANCE_REASON_LIMIT ||
      auditReason.trim().length > ATTENDANCE_REASON_LIMIT
    ) {
      update({ saveError: copy("reasonTooLong", { max: ATTENDANCE_REASON_LIMIT }) });
      return;
    }
    update({ saving: true, saveSuccess: null, saveError: null });
    try {
      const failure = await registerVm.correct(selectedRowAthleteId, {
        expectedVersion: selectedRowVersion,
        expectedSessionVersion: sessionVersion,
        status: correctionStatus,
        reason: reason || undefined,
        correctionReason: auditReason.trim(),
      });

      if (failure) update({ saving: false, saveError: copy(failure) });
      else update({ saving: false, saveSuccess: copy("correctionSavedToast"), auditReason: "" });
    } catch {
      update({ saving: false, saveError: copy("correctionFailedGeneric") });
    }
  }
  const handleDiscard = () => {
    if (!saving) setDraft(initial());
  };
  const setCorrectionStatus = (value: AttendanceStatus) => update({ correctionStatus: value });
  const setMedicalReason = (value: string) => update({ medicalReason: value });
  const setAuditReason = (value: string) => update({ auditReason: value });
  return {
    canSave,
    needsReason,
    correctionStatus,
    setCorrectionStatus,
    medicalReason,
    setMedicalReason,
    auditReason,
    setAuditReason,
    saving,
    saveError,
    saveSuccess,
    handleDiscard,
    handleSaveCorrection,
  };
}
