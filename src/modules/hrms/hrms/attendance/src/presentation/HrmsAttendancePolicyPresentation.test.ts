import { describe, expect, it } from "vitest";
import { AttendanceRecord } from "../domain/entities/AttendanceRecord";
import { AttendanceMapper } from "../data/mappers/AttendanceMapper";
import { en as attendanceEn } from "../../locales/attendance.en";
import { ar as attendanceAr } from "../../locales/attendance.ar";
import type {
  AttendanceRecordDto,
  PeriodAttendanceReportDto,
} from "../data/models/attendance.models";

describe("HRMS Phase 03 Sprint 03: Attendance Policies, Corrections & Reporting", () => {
  describe("Sprint 3 Policy Deviations & Invariants", () => {
    it("correctly models late arrival within grace vs exceeding grace", () => {
      const withinGrace = new AttendanceRecord({
        id: "att-late-1",
        staffMemberId: "staff-1",
        staffMemberName: "Ahmed Hassan",
        employeeCode: "EMP-000001",
        date: "2026-06-01",
        lateMinutes: 10,
        isLateWithinGrace: true,
        isLateExceedingGrace: false,
        totalWorkedHours: 8,
        source: "Manual",
        status: "Present",
        timezone: "UTC",
        isManuallyCorrected: false,
      });

      expect(withinGrace.lateMinutes).toBe(10);
      expect(withinGrace.isLateWithinGrace).toBe(true);
      expect(withinGrace.isLateExceedingGrace).toBe(false);

      const exceedingGrace = withinGrace.copyWith({
        lateMinutes: 45,
        isLateWithinGrace: false,
        isLateExceedingGrace: true,
      });

      expect(exceedingGrace.lateMinutes).toBe(45);
      expect(exceedingGrace.isLateWithinGrace).toBe(false);
      expect(exceedingGrace.isLateExceedingGrace).toBe(true);
    });

    it("correctly models early departure within grace vs exceeding grace", () => {
      const earlyExceeding = new AttendanceRecord({
        id: "att-early-1",
        staffMemberId: "staff-2",
        staffMemberName: "Sara Ali",
        employeeCode: "EMP-000002",
        date: "2026-06-02",
        earlyDepartureMinutes: 60,
        isEarlyDepartureWithinGrace: false,
        isEarlyDepartureExceedingGrace: true,
        totalWorkedHours: 7,
        source: "Manual",
        status: "Present",
        timezone: "UTC",
        isManuallyCorrected: false,
      });

      expect(earlyExceeding.earlyDepartureMinutes).toBe(60);
      expect(earlyExceeding.isEarlyDepartureWithinGrace).toBe(false);
      expect(earlyExceeding.isEarlyDepartureExceedingGrace).toBe(true);
    });

    it("enforces strict separation between recorded overtime and authorized/approved overtime", () => {
      const pendingApproval = new AttendanceRecord({
        id: "att-ot-1",
        staffMemberId: "staff-3",
        staffMemberName: "Mohamed Noor",
        employeeCode: "EMP-000003",
        date: "2026-06-03",
        totalWorkedHours: 10.5,
        recordedOvertimeMinutes: 150,
        approvedOvertimeMinutes: 0,
        isOvertimeApproved: false,
        source: "Manual",
        status: "Present",
        timezone: "UTC",
        isManuallyCorrected: false,
      });

      expect(pendingApproval.recordedOvertimeMinutes).toBe(150);
      expect(pendingApproval.approvedOvertimeMinutes).toBe(0);
      expect(pendingApproval.isOvertimeApproved).toBe(false);

      const approved = pendingApproval.copyWith({
        approvedOvertimeMinutes: 120, // Authorized up to 120 of 150 minutes
        isOvertimeApproved: true,
        overtimeApprovedByUserId: "supervisor-1",
        overtimeApprovedAt: "2026-06-04T10:00:00Z",
        overtimeApprovalNotes: "Approved for critical release support",
      });

      expect(approved.recordedOvertimeMinutes).toBe(150);
      expect(approved.approvedOvertimeMinutes).toBe(120);
      expect(approved.isOvertimeApproved).toBe(true);
      expect(approved.overtimeApprovedByUserId).toBe("supervisor-1");
      expect(approved.overtimeApprovalNotes).toBe("Approved for critical release support");
    });

    it("correctly models authorized confirmed absence and its status label", () => {
      const confirmedAbsence = new AttendanceRecord({
        id: "att-abs-1",
        staffMemberId: "staff-4",
        staffMemberName: "Laila Omar",
        employeeCode: "EMP-000004",
        date: "2026-06-04",
        totalWorkedHours: 0,
        source: "System",
        status: "Absent",
        timezone: "UTC",
        isManuallyCorrected: false,
        isConfirmedAbsence: true,
        confirmedAbsenceReason: "Doctor certified emergency medical absence",
        confirmedAbsenceByUserId: "hr-manager-1",
        confirmedAbsenceAt: "2026-06-04T12:00:00Z",
      });

      expect(confirmedAbsence.isConfirmedAbsence).toBe(true);
      expect(confirmedAbsence.confirmedAbsenceReason).toBe(
        "Doctor certified emergency medical absence",
      );
      expect(confirmedAbsence.statusLabel).toBe("Confirmed Absence");
    });

    it("preserves audited correction history entries", () => {
      const recordWithHistory = new AttendanceRecord({
        id: "att-corr-1",
        staffMemberId: "staff-5",
        staffMemberName: "Khaled Zaki",
        employeeCode: "EMP-000005",
        date: "2026-06-05",
        totalWorkedHours: 8,
        source: "Manual",
        status: "Present",
        timezone: "UTC",
        isManuallyCorrected: true,
        corrections: [
          {
            id: "corr-1",
            attendanceRecordId: "att-corr-1",
            previousCheckInTime: "2026-06-05T09:30:00Z",
            previousCheckOutTime: "2026-06-05T17:00:00Z",
            previousWorkedHours: 7.5,
            newCheckInTime: "2026-06-05T09:00:00Z",
            newCheckOutTime: "2026-06-05T17:00:00Z",
            newWorkedHours: 8,
            reason: "Card reader missed swipe at security gate",
            correctedByUserId: "supervisor-1",
            correctedByUserName: "Manager Ali",
            createdAt: "2026-06-05T18:00:00Z",
          },
        ],
      });

      expect(recordWithHistory.corrections.length).toBe(1);
      expect(recordWithHistory.corrections[0].reason).toBe(
        "Card reader missed swipe at security gate",
      );
      expect(recordWithHistory.corrections[0].previousWorkedHours).toBe(7.5);
      expect(recordWithHistory.corrections[0].newWorkedHours).toBe(8);
      expect(recordWithHistory.corrections[0].correctedByUserName).toBe("Manager Ali");
    });
  });

  describe("Sprint 3 Data Mapper Contracts", () => {
    it("maps enriched AttendanceRecordDto including all policy and audit fields", () => {
      const dto: AttendanceRecordDto = {
        id: "att-dto-3",
        staffMemberId: "staff-1",
        staffMemberName: "Ahmed Hassan",
        employeeCode: "EMP-000001",
        date: "2026-06-01",
        totalWorkedHours: 9,
        source: "Manual",
        status: "Present",
        timezone: "UTC",
        isManuallyCorrected: true,
        lateMinutes: 15,
        earlyDepartureMinutes: 0,
        isLateWithinGrace: true,
        isLateExceedingGrace: false,
        isEarlyDepartureWithinGrace: false,
        isEarlyDepartureExceedingGrace: false,
        recordedOvertimeMinutes: 60,
        approvedOvertimeMinutes: 60,
        isOvertimeApproved: true,
        overtimeApprovedByUserId: "sup-1",
        overtimeApprovedAt: "2026-06-01T20:00:00Z",
        overtimeApprovalNotes: "All good",
        isConfirmedAbsence: false,
        createdAt: "2026-06-01T18:00:00Z",
      };

      const entity = AttendanceMapper.toRecordEntity(dto);

      expect(entity.id).toBe("att-dto-3");
      expect(entity.lateMinutes).toBe(15);
      expect(entity.isLateWithinGrace).toBe(true);
      expect(entity.recordedOvertimeMinutes).toBe(60);
      expect(entity.approvedOvertimeMinutes).toBe(60);
      expect(entity.isOvertimeApproved).toBe(true);
    });

    it("maps PeriodAttendanceReportDto to entity structure with staff breakdowns", () => {
      const reportDto: PeriodAttendanceReportDto = {
        startDate: "2026-06-01",
        endDate: "2026-06-30",
        totalStaffCount: 15,
        totalHoursWorked: 2400,
        totalHoursExpected: 2400,
        totalHoursVariance: 0,
        totalOvertimeMinutesRecorded: 600,
        totalOvertimeMinutesApproved: 480,
        summaries: [
          {
            staffMemberId: "staff-1",
            staffMemberName: "Ahmed Hassan",
            employeeCode: "EMP-000001",
            homeBranchId: "branch-1",
            homeBranchName: "Main Branch",
            scheduledDaysCount: 22,
            presentDaysCount: 22,
            lateDaysCount: 1,
            earlyDepartureDaysCount: 0,
            incompleteDaysCount: 0,
            confirmedAbsenceDaysCount: 0,
            totalWorkedHours: 176,
            expectedWorkHours: 176,
            hoursVariance: 0,
            recordedOvertimeMinutes: 120,
            approvedOvertimeMinutes: 120,
            reviewRequiredCount: 0,
          },
        ],
      };

      const report = AttendanceMapper.toPeriodReport(reportDto);

      expect(report.totalStaffCount).toBe(15);
      expect(report.totalHoursWorked).toBe(2400);
      expect(report.totalOvertimeMinutesRecorded).toBe(600);
      expect(report.totalOvertimeMinutesApproved).toBe(480);
      expect(report.summaries.length).toBe(1);
      expect(report.summaries[0].staffMemberName).toBe("Ahmed Hassan");
      expect(report.summaries[0].scheduledDaysCount).toBe(22);
    });
  });

  describe("Sprint 3 Locale Parity Verification (EN vs AR)", () => {
    it("maintains strict 100% key parity between English and Arabic attendance locales", () => {
      const enKeys = Object.keys(attendanceEn.attendance).sort();
      const arKeys = Object.keys(attendanceAr.attendance).sort();

      expect(enKeys).toEqual(arKeys);

      // Verify specific Sprint 3 keys exist in both
      expect(enKeys).toContain("dailyLogs");
      expect(enKeys).toContain("periodReports");
      expect(enKeys).toContain("auditCorrection");
      expect(enKeys).toContain("authorizeOvertime");
      expect(enKeys).toContain("confirmAbsence");
      expect(enKeys).toContain("overtimeRecorded");
      expect(enKeys).toContain("overtimeApproved");
      expect(enKeys).toContain("hoursVariance");
      expect(enKeys).toContain("expectedHours");
      expect(enKeys).toContain("reasonMandatory");
    });
  });
});
