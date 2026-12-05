import { describe, expect, it } from "vitest";
import { AttendanceRecord } from "../domain/entities/AttendanceRecord";
import { StaffScheduleAssignment } from "../domain/entities/StaffScheduleAssignment";
import { StaffShiftAssignment } from "../domain/entities/StaffShiftAssignment";
import { AttendanceMapper } from "../data/mappers/AttendanceMapper";
import { en as attendanceEn } from "../../locales/attendance.en";
import { ar as attendanceAr } from "../../locales/attendance.ar";

describe("HRMS Phase 03 Sprint 02: Attendance & Assignments Presentation & Domain Gates", () => {
  describe("AttendanceRecord Entity Invariants", () => {
    it("correctly models complete attendance record and computed labels", () => {
      const record = new AttendanceRecord({
        id: "att-guid-1",
        staffMemberId: "staff-1",
        staffMemberName: "Ahmed Hassan",
        employeeCode: "EMP-000001",
        homeBranchId: "branch-1",
        homeBranchName: "Cairo HQ",
        date: "2026-06-01",
        checkInTime: "2026-06-01T08:30:00Z",
        checkOutTime: "2026-06-01T17:00:00Z",
        totalWorkedHours: 8.5,
        source: "Manual",
        status: "Present",
        workScheduleName: "Standard Office",
        timezone: "Africa/Cairo",
        isManuallyCorrected: true,
      });

      expect(record.id).toBe("att-guid-1");
      expect(record.staffMemberName).toBe("Ahmed Hassan");
      expect(record.employeeCode).toBe("EMP-000001");
      expect(record.totalWorkedHours).toBe(8.5);
      expect(record.statusLabel).toBe("Present");
      expect(record.sourceLabel).toBe("Manual");
      expect(record.isManuallyCorrected).toBe(true);
      expect(record.shiftOrScheduleName).toBe("Standard Office");
    });

    it("correctly flags incomplete punch when check-out is missing", () => {
      const record = new AttendanceRecord({
        id: "att-guid-2",
        staffMemberId: "staff-2",
        staffMemberName: "Sara Ali",
        employeeCode: "EMP-000002",
        date: "2026-06-02",
        checkInTime: "2026-06-02T09:00:00Z",
        checkOutTime: null,
        totalWorkedHours: 0,
        source: "Import",
        status: 1, // Incomplete numeric
        timezone: "UTC",
        isManuallyCorrected: false,
      });

      expect(record.statusLabel).toBe("Incomplete");
      expect(record.sourceLabel).toBe("CSV Import");
      expect(record.totalWorkedHours).toBe(0);
      expect(record.checkOutTime).toBeNull();
    });

    it("supports copyWith immutability updates", () => {
      const original = new AttendanceRecord({
        id: "att-guid-3",
        staffMemberId: "staff-3",
        staffMemberName: "Mohamed Noor",
        employeeCode: "EMP-000003",
        date: "2026-06-03",
        totalWorkedHours: 0,
        source: "System",
        status: "Incomplete",
        timezone: "UTC",
        isManuallyCorrected: false,
      });

      const updated = original.copyWith({
        checkInTime: "2026-06-03T09:00:00Z",
        checkOutTime: "2026-06-03T18:00:00Z",
        totalWorkedHours: 9,
        status: "Present",
        isManuallyCorrected: true,
      });

      expect(original.status).toBe("Incomplete");
      expect(original.totalWorkedHours).toBe(0);
      expect(updated.status).toBe("Present");
      expect(updated.totalWorkedHours).toBe(9);
      expect(updated.isManuallyCorrected).toBe(true);
    });
  });

  describe("StaffScheduleAssignment Entity Invariants", () => {
    it("models schedule assignment with primary flag and dates", () => {
      const assignment = new StaffScheduleAssignment({
        id: "sa-guid-1",
        staffMemberId: "staff-1",
        staffMemberName: "Ahmed Hassan",
        employeeCode: "EMP-000001",
        workScheduleId: "sch-1",
        workScheduleName: "Standard Office",
        workScheduleCode: "SCH-STD",
        weeklyHours: 40,
        effectiveStartDate: "2026-01-01",
        effectiveEndDate: null,
        isPrimary: true,
        isActive: true,
      });

      expect(assignment.isPrimary).toBe(true);
      expect(assignment.isActive).toBe(true);
      expect(assignment.weeklyHours).toBe(40);
      expect(assignment.effectiveEndDate).toBeNull();
    });
  });

  describe("StaffShiftAssignment Entity Invariants", () => {
    it("models dated shift assignment with overnight support", () => {
      const shift = new StaffShiftAssignment({
        id: "shift-guid-1",
        staffMemberId: "staff-1",
        staffMemberName: "Ahmed Hassan",
        employeeCode: "EMP-000001",
        shiftTemplateId: "sh-1",
        shiftTemplateName: "Night Shift",
        shiftTemplateCode: "SH-NIGHT",
        date: "2026-06-10",
        customStartTime: "22:00",
        customEndTime: "06:00",
        isOvernight: true,
        durationHours: 8,
      });

      expect(shift.isOvernight).toBe(true);
      expect(shift.durationHours).toBe(8);
      expect(shift.customStartTime).toBe("22:00");
      expect(shift.customEndTime).toBe("06:00");
    });
  });

  describe("AttendanceMapper Contract Verification", () => {
    it("correctly maps AttendanceRecordDto to AttendanceRecord entity", () => {
      const entity = AttendanceMapper.toRecordEntity({
        id: "att-dto-1",
        staffMemberId: "staff-1",
        staffMemberName: "Ahmed Hassan",
        employeeCode: "EMP-000001",
        date: "2026-06-01",
        totalWorkedHours: 8,
        source: "Manual",
        status: "Present",
        timezone: "UTC",
        isManuallyCorrected: true,
        createdAt: "2026-06-01T18:00:00Z",
      });

      expect(entity).toBeInstanceOf(AttendanceRecord);
      expect(entity.id).toBe("att-dto-1");
      expect(entity.statusLabel).toBe("Present");
      expect(entity.sourceLabel).toBe("Manual");
    });
  });

  describe("Locale Parity Verification (EN vs AR)", () => {
    it("enforces key parity between English and Arabic attendance locales", () => {
      const enKeys = Object.keys(attendanceEn.attendance).sort();
      const arKeys = Object.keys(attendanceAr.attendance).sort();

      expect(enKeys).toEqual(arKeys);
      expect(enKeys.length).toBeGreaterThan(5);
    });
  });
});
