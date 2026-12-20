import { renderHook, act } from "@testing-library/react";
import { it, vi, expect } from "vitest";
import { useAttendanceCorrection } from "./useAttendanceCorrection";
import type { AttendanceRow } from "../../domain/entities/Attendance";
vi.mock("./useAttendanceCopy", () => ({
  useAttendanceCopy: () => ({ copy: (key: string) => key }),
}));
function row(athleteId: string, version = "v1"): AttendanceRow {
  return {
    athleteId,
    displayNameEn: "Name",
    displayNameAr: "",
    isEligible: true,
    attendance: {
      athleteId,
      version,
      status: "Medical",
      reason: "sensitive",
      recordedBy: "coach",
      recordedAtUtc: "2026-01-01T00:00:00Z",
    },
  };
}
function setup(correct = vi.fn(async (): Promise<null> => null)) {
  const vm = { correct, sessionVersion: "s1", canCorrect: true, locked: false };
  const hook = renderHook((record: AttendanceRow) => useAttendanceCorrection(vm, record), {
    initialProps: row("a"),
  });
  return { ...hook, correct, vm };
}
it("sends both versions and omits a hidden medical note after switching to present", async () => {
  const { result, correct } = setup();
  act(() => {
    result.current.setCorrectionStatus("Present");
    result.current.setAuditReason("  reviewed  ");
  });
  await act(() => result.current.handleSaveCorrection());
  expect(correct).toHaveBeenCalledWith("a", {
    status: "Present",
    expectedVersion: "v1",
    expectedSessionVersion: "s1",
    reason: undefined,
    correctionReason: "reviewed",
  });
  expect(result.current.saveSuccess).toBe("correctionSavedToast");
});
it("discards late feedback even after returning to the same athlete", async () => {
  let finish!: (v: null) => void;
  const { result, rerender } = setup(
    vi.fn(
      () =>
        new Promise<null>((resolve) => {
          finish = resolve;
        }),
    ),
  );
  act(() => result.current.setAuditReason("first"));
  let pending!: Promise<void>;
  act(() => {
    pending = result.current.handleSaveCorrection();
  });
  rerender(row("b"));
  expect(result.current.auditReason).toBe("");
  rerender(row("a"));
  act(() => result.current.setAuditReason("second"));
  await act(async () => {
    finish(null);
    await pending;
  });
  expect(result.current.auditReason).toBe("second");
  expect(result.current.saveSuccess).toBeNull();
});
it("requires an audit reason, prior mark, valid versions and override access", async () => {
  const { result, correct, rerender, vm } = setup();
  expect(result.current.canSave).toBe(false);
  act(() => result.current.setAuditReason("change"));
  rerender(row("a", "v2"));
  expect(result.current.auditReason).toBe("");
  act(() => result.current.setAuditReason("change"));
  vm.locked = true;
  rerender(row("a", "v2"));
  expect(result.current.canSave).toBe(false);
  vm.locked = false;
  vm.sessionVersion = "";
  rerender(row("a", "v2"));
  expect(result.current.canSave).toBe(false);
  vm.sessionVersion = "s1";
  vm.canCorrect = false;
  rerender(row("a", "v2"));
  expect(result.current.auditReason).toBe("");
  act(() => result.current.setAuditReason("change"));
  await act(() => result.current.handleSaveCorrection());
  vm.canCorrect = true;
  rerender({ ...row("a"), attendance: null });
  expect(result.current.canSave).toBe(false);
  expect(correct).not.toHaveBeenCalled();
});
it("rejects empty medical notes and overlong audit reasons, then restores prior state", async () => {
  const { result, correct } = setup();
  act(() => {
    result.current.setMedicalReason(" ");
    result.current.setAuditReason("change");
  });
  expect(result.current.canSave).toBe(false);
  act(() => {
    result.current.setMedicalReason("note");
    result.current.setAuditReason("x".repeat(501));
  });
  await act(() => result.current.handleSaveCorrection());
  expect(result.current.saveError).toBe("reasonTooLong");
  expect(correct).not.toHaveBeenCalled();
  act(() => result.current.handleDiscard());
  expect(result.current.medicalReason).toBe("sensitive");
  expect(result.current.auditReason).toBe("");
});
