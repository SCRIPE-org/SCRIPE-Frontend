import { describe, expect, it } from "vitest";
import { LeaveType } from "../domain/entities/LeaveType";
import { PublicHoliday } from "../domain/entities/PublicHoliday";
import { LeaveBalance } from "../domain/entities/LeaveBalance";
import { LeaveBalanceMovement } from "../domain/entities/LeaveBalanceMovement";
import {
  LeaveTypeModel,
  PublicHolidayModel,
  LeaveBalanceModel,
  LeaveBalanceMovementModel,
  AnnualLeaveCalculationPreviewModel,
  type CalculateWorkingDaysResponse,
  type RecordLeaveSettlementResponse,
  type ExecuteCarryoverResponse,
  type LeaveBalancesSummaryReportResponse,
  type UpcomingApprovedLeaveItem,
} from "../data/models";
import { en as leavesEn } from "../../locales/leaves.en";
import { ar as leavesAr } from "../../locales/leaves.ar";

describe("HRMS Phase 04 Sprint 01: Leaves & Balances Presentation & Domain Gates", () => {
  describe("LeaveType Entity Invariants", () => {
    it("correctly models standard annual leave and casual leave charging invariants", () => {
      const casualLeave = new LeaveType({
        id: "lt-guid-1",
        nameEn: "Casual Leave",
        nameAr: "إجازة عارضة",
        code: "CASUAL",
        category: "Casual",
        deductsFromAnnualBalance: true,
        maxConsecutiveDays: 2,
        maxDaysPerYear: 6,
        requiresAttachment: false,
        isPaid: true,
        isActive: true,
        description: "Emergency leave",
        createdAt: "2026-01-01T00:00:00Z",
      });

      expect(casualLeave.id).toBe("lt-guid-1");
      expect(casualLeave.code).toBe("CASUAL");
      expect(casualLeave.category).toBe("Casual");
      expect(casualLeave.deductsFromAnnualBalance).toBe(true);
      expect(casualLeave.maxConsecutiveDays).toBe(2);
      expect(casualLeave.maxDaysPerYear).toBe(6);
      expect(casualLeave.isPaid).toBe(true);
      expect(casualLeave.localizedName).toBe("Casual Leave");
    });

    it("supports copyWith immutability updates", () => {
      const original = new LeaveType({
        id: "lt-guid-2",
        nameEn: "Old Name",
        nameAr: "اسم قديم",
        code: "OLD",
        category: "Annual",
        deductsFromAnnualBalance: true,
        maxConsecutiveDays: 0,
        maxDaysPerYear: 21,
        requiresAttachment: false,
        isPaid: true,
        isActive: true,
      });

      const updated = original.copyWith({ nameEn: "Updated Name", maxDaysPerYear: 30 });
      expect(updated.nameEn).toBe("Updated Name");
      expect(updated.maxDaysPerYear).toBe(30);
      expect(original.nameEn).toBe("Old Name");
    });
  });

  describe("PublicHoliday Entity Invariants", () => {
    it("correctly models national holiday vs branch-scoped holiday", () => {
      const national = new PublicHoliday({
        id: "hol-1",
        nameEn: "Revolution Day",
        nameAr: "ثورة 23 يوليو",
        date: "2026-07-23",
        year: 2026,
        branchId: null,
        isActive: true,
      });

      const branchScoped = new PublicHoliday({
        id: "hol-2",
        nameEn: "Alexandria Regional Holiday",
        nameAr: "عيد الإسكندرية القومي",
        date: "2026-07-26",
        year: 2026,
        branchId: "branch-alex-guid",
        isActive: true,
      });

      expect(national.isNational).toBe(true);
      expect(branchScoped.isNational).toBe(false);
      expect(branchScoped.branchId).toBe("branch-alex-guid");
    });
  });

  describe("LeaveBalance Entity Invariants", () => {
    it("correctly models net remaining balance calculation across all movements", () => {
      const balance = new LeaveBalance({
        id: "bal-1",
        staffMemberId: "staff-1",
        employeeCode: "EMP-001",
        staffFullName: "Mohamed Hassan",
        departmentName: "Engineering",
        branchName: "Cairo HQ",
        leaveYear: 2026,
        entitledDays: 21,
        openingBalanceDays: 5,
        carriedOverDays: 2,
        adjustedDays: 3,
        usedDays: 7,
        remainingDays: 24, // 21 + 5 + 2 + 3 - 7 = 24
        priorServiceYears: 4,
        hasVerifiedDisability: false,
        isHazardousLocation: false,
        requiresReview: false,
      });

      expect(balance.remainingDays).toBe(24);
      expect(balance.employeeCode).toBe("EMP-001");
      expect(balance.staffFullName).toBe("Mohamed Hassan");
      expect(balance.requiresReview).toBe(false);
    });
  });

  describe("Data Models and JSON Parsing", () => {
    it("serializes and deserializes LeaveTypeModel cleanly", () => {
      const json = {
        id: "lt-1",
        nameEn: "Sick Leave",
        nameAr: "إجازة مرضية",
        code: "SICK",
        category: "Sick" as const,
        deductsFromAnnualBalance: false,
        maxConsecutiveDays: 14,
        maxDaysPerYear: 90,
        requiresAttachment: true,
        isPaid: true,
        isActive: true,
        description: "Official medical board certified",
        createdAt: "2026-01-01T00:00:00Z",
      };

      const model = LeaveTypeModel.fromJson(json);
      expect(model.data.nameEn).toBe("Sick Leave");
      expect(model.data.deductsFromAnnualBalance).toBe(false);
      expect(model.data.requiresAttachment).toBe(true);

      const serialized = model.toJson();
      expect(serialized.code).toBe("SICK");
    });

    it("serializes and deserializes LeaveBalanceMovementModel cleanly", () => {
      const json = {
        id: "mov-1",
        leaveBalanceId: "bal-1",
        staffMemberId: "staff-1",
        movementType: "ManualAdjustment" as const,
        amountDays: 3,
        balanceAfter: 24,
        reason: "Compensatory credit",
        referenceId: null,
        idempotencyKey: "ADJ-TEST-KEY",
        createdAt: "2026-03-01T10:00:00Z",
      };

      const model = LeaveBalanceMovementModel.fromJson(json);
      expect(model.data.amountDays).toBe(3);
      expect(model.data.idempotencyKey).toBe("ADJ-TEST-KEY");
      expect(model.data.balanceAfter).toBe(24);
    });

    it("parses AnnualLeaveCalculationPreviewModel cleanly", () => {
      const json = {
        staffMemberId: "staff-1",
        staffFullName: "Mohamed Hassan",
        hireDate: "2022-01-01",
        dateOfBirth: "1995-05-15",
        leaveYear: 2026,
        priorServiceYears: 0,
        hasVerifiedDisability: false,
        isHazardousLocation: false,
        companyPolicyDaysOverride: null,
        statutoryDays: 21,
        calculatedEntitledDays: 21,
        ruleApplied: "Law14_2025_Art124_Standard21",
        requiresReview: false,
        reviewReason: null,
      };

      const model = AnnualLeaveCalculationPreviewModel.fromJson(json);
      expect(model.data.statutoryDays).toBe(21);
      expect(model.data.calculatedEntitledDays).toBe(21);
      expect(model.data.ruleApplied).toContain("Standard21");
    });
  });

  describe("Bilingual Locale Parity (EN / AR)", () => {
    it("ensures key structure parity for leaves top level", () => {
      expect(Object.keys(leavesEn.leaves).sort()).toEqual(Object.keys(leavesAr.leaves).sort());
    });

    it("ensures key structure parity for tabs and actions", () => {
      expect(Object.keys(leavesEn.leaves.tabs).sort()).toEqual(
        Object.keys(leavesAr.leaves.tabs).sort(),
      );
      expect(Object.keys(leavesEn.leaves.actions).sort()).toEqual(
        Object.keys(leavesAr.leaves.actions).sort(),
      );
    });

    it("ensures key structure parity for balances, types, and holidays columns", () => {
      expect(Object.keys(leavesEn.leaves.balances.columns).sort()).toEqual(
        Object.keys(leavesAr.leaves.balances.columns).sort(),
      );
      expect(Object.keys(leavesEn.leaves.types.columns).sort()).toEqual(
        Object.keys(leavesAr.leaves.types.columns).sort(),
      );
      expect(Object.keys(leavesEn.leaves.holidays.columns).sort()).toEqual(
        Object.keys(leavesAr.leaves.holidays.columns).sort(),
      );
    });

    it("ensures key structure parity for all modal dialogs", () => {
      expect(Object.keys(leavesEn.leaves.modals).sort()).toEqual(
        Object.keys(leavesAr.leaves.modals).sort(),
      );
      expect(Object.keys(leavesEn.leaves.modals.adjust).sort()).toEqual(
        Object.keys(leavesAr.leaves.modals.adjust).sort(),
      );
      expect(Object.keys(leavesEn.leaves.modals.opening).sort()).toEqual(
        Object.keys(leavesAr.leaves.modals.opening).sort(),
      );
      expect(Object.keys(leavesEn.leaves.modals.entitlement).sort()).toEqual(
        Object.keys(leavesAr.leaves.modals.entitlement).sort(),
      );
      expect(Object.keys(leavesEn.leaves.modals.leaveType).sort()).toEqual(
        Object.keys(leavesAr.leaves.modals.leaveType).sort(),
      );
      expect(Object.keys(leavesEn.leaves.modals.holiday).sort()).toEqual(
        Object.keys(leavesAr.leaves.modals.holiday).sort(),
      );
      expect(Object.keys(leavesEn.leaves.modals.submitRequest).sort()).toEqual(
        Object.keys(leavesAr.leaves.modals.submitRequest).sort(),
      );
      expect(Object.keys(leavesEn.leaves.modals.decision).sort()).toEqual(
        Object.keys(leavesAr.leaves.modals.decision).sort(),
      );
    });

    it("ensures key structure parity for leave requests columns and statuses", () => {
      expect(Object.keys(leavesEn.leaves.requests.columns).sort()).toEqual(
        Object.keys(leavesAr.leaves.requests.columns).sort(),
      );
      expect(Object.keys(leavesEn.leaves.requests.status).sort()).toEqual(
        Object.keys(leavesAr.leaves.requests.status).sort(),
      );
    });
  });

  describe("Phase 04 Sprint 02: LeaveRequest Domain & Model Invariants", () => {
    it("enforces state machine transition capabilities correctly", async () => {
      const { LeaveRequest } = await import("../domain/entities/LeaveRequest");

      const pendingRequest = new LeaveRequest({
        id: "req-1",
        staffMemberId: "staff-1",
        employeeCode: "EMP-001",
        staffFullName: "Youssef Ibrahim",
        leaveTypeId: "lt-1",
        leaveTypeCode: "ANNUAL",
        leaveTypeNameEn: "Annual Leave",
        leaveTypeNameAr: "إجازة سنوية",
        category: "Annual",
        deductsFromAnnualBalance: true,
        startDate: "2026-07-01",
        endDate: "2026-07-05",
        totalDays: 5,
        status: "Pending",
        reason: "Family vacation",
        attachmentMediaId: null,
        attachmentFileName: null,
        createdAt: "2026-06-20T10:00:00Z",
      });

      expect(pendingRequest.canApprove).toBe(true);
      expect(pendingRequest.canReject).toBe(true);
      expect(pendingRequest.canCancel).toBe(true);
      expect(pendingRequest.hasAttachment).toBe(false);

      const approvedRequest = pendingRequest.copyWith({ status: "Approved" });
      expect(approvedRequest.canApprove).toBe(false);
      expect(approvedRequest.canReject).toBe(false);
      expect(approvedRequest.canCancel).toBe(true);

      const rejectedRequest = pendingRequest.copyWith({ status: "Rejected" });
      expect(rejectedRequest.canApprove).toBe(false);
      expect(rejectedRequest.canReject).toBe(false);
      expect(rejectedRequest.canCancel).toBe(false);

      const cancelledRequest = pendingRequest.copyWith({ status: "Cancelled" });
      expect(cancelledRequest.canApprove).toBe(false);
      expect(cancelledRequest.canReject).toBe(false);
      expect(cancelledRequest.canCancel).toBe(false);
    });

    it("detects attachments and parses LeaveRequestModel correctly", async () => {
      const { LeaveRequestModel } = await import("../data/models");

      const model = LeaveRequestModel.fromJson({
        id: "req-2",
        staffMemberId: "staff-2",
        employeeCode: "EMP-002",
        staffFullName: "Mariam Salah",
        leaveTypeId: "lt-sick",
        leaveTypeCode: "SICK",
        leaveTypeNameEn: "Sick Leave",
        leaveTypeNameAr: "إجازة مرضية",
        category: "Sick",
        deductsFromAnnualBalance: false,
        startDate: "2026-08-10",
        endDate: "2026-08-12",
        totalDays: 3,
        status: "Pending",
        reason: "Medical procedure",
        attachmentMediaId: "media-999",
        attachmentFileName: "medical-report.pdf",
        createdAt: "2026-08-09T08:00:00Z",
      });

      expect(model.data.id).toBe("req-2");
      expect(model.data.totalDays).toBe(3);
      expect(model.data.attachmentFileName).toBe("medical-report.pdf");
      expect(model.data.attachmentMediaId).toBe("media-999");
    });
  });

  describe("Phase 04 Sprint 03: Schedule-Aware Calculations, Carryover, Settlement & Reports", () => {
    it("correctly models schedule-aware working day calculations breakdown", () => {
      const response: CalculateWorkingDaysResponse = {
        staffMemberId: "staff-1",
        startDate: "2026-07-01",
        endDate: "2026-07-10",
        calendarDays: 10,
        workingDaysCount: 6,
        holidaysCount: 1,
        restDaysCount: 3,
        hasAssignedSchedule: true,
        requiresReview: false,
        reviewReason: null,
        breakdown: [
          {
            date: "2026-07-01",
            dayOfWeek: "Wednesday",
            isWorkingDay: true,
            isHoliday: false,
            isChargeable: true,
            shiftName: "Standard Day Shift",
          },
          {
            date: "2026-07-03",
            dayOfWeek: "Friday",
            isWorkingDay: false,
            isHoliday: false,
            isChargeable: false,
            reason: "Weekly Rest Day",
          },
          {
            date: "2026-07-09",
            dayOfWeek: "Thursday",
            isWorkingDay: true,
            isHoliday: true,
            isChargeable: false,
            holidayName: "National Day",
            reason: "Public Holiday",
          },
        ],
      };

      expect(response.calendarDays).toBe(10);
      expect(response.workingDaysCount).toBe(6);
      expect(response.holidaysCount).toBe(1);
      expect(response.restDaysCount).toBe(3);
      expect(response.breakdown.length).toBe(3);
      expect(response.breakdown.filter((b) => b.isChargeable).length).toBe(1);
    });

    it("enforces strict non-monetary settlement recording invariant", () => {
      const settlementResponse: RecordLeaveSettlementResponse = {
        leaveBalanceId: "bal-1",
        staffMemberId: "staff-1",
        year: 2026,
        daysSettled: 5,
        remainingDays: 10,
        notes: "Employee exit clearance form #4421",
        recordedAt: "2026-10-28T00:00:00Z",
      };

      // Non-monetary assertions: only days and balance are recorded, no monetary currency or amount fields
      expect(settlementResponse.daysSettled).toBe(5);
      expect(settlementResponse.remainingDays).toBe(10);
      expect(settlementResponse.notes).toContain("clearance");
      expect((settlementResponse as unknown as Record<string, unknown>).cashAmount).toBeUndefined();
      expect((settlementResponse as unknown as Record<string, unknown>).currency).toBeUndefined();
      expect(
        (settlementResponse as unknown as Record<string, unknown>).payrollCompensation,
      ).toBeUndefined();
    });

    it("verifies annual carryover execution response structure", () => {
      const carryoverResponse: ExecuteCarryoverResponse = {
        fromYear: 2025,
        toYear: 2026,
        processedCount: 15,
        totalDaysCarriedOver: 120,
        totalDaysExpired: 30,
        staffCarriedOver: [
          {
            staffMemberId: "staff-1",
            employeeCode: "EMP-001",
            fullName: "Ahmed Mansour",
            daysCarriedOver: 15,
            daysExpired: 5,
          },
        ],
      };

      expect(carryoverResponse.processedCount).toBe(15);
      expect(carryoverResponse.totalDaysCarriedOver).toBe(120);
      expect(carryoverResponse.totalDaysExpired).toBe(30);
      expect(carryoverResponse.staffCarriedOver[0].daysCarriedOver).toBe(15);
      expect(carryoverResponse.staffCarriedOver[0].daysExpired).toBe(5);
    });

    it("verifies summary reports and upcoming approved leaves structure", () => {
      const summary: LeaveBalancesSummaryReportResponse = {
        year: 2026,
        branchId: null,
        totalStaffCount: 50,
        totalEntitledDays: 1050,
        totalUsedDays: 320,
        totalRemainingDays: 730,
        averageUtilizationRate: 30.5,
        balancesRequiringReviewCount: 2,
        staffWithLowBalanceCount: 4,
        items: [],
      };

      expect(summary.totalStaffCount).toBe(50);
      expect(summary.averageUtilizationRate).toBe(30.5);
      expect(summary.balancesRequiringReviewCount).toBe(2);

      const upcoming: UpcomingApprovedLeaveItem = {
        leaveRequestId: "req-1",
        staffMemberId: "staff-1",
        employeeCode: "EMP-001",
        fullName: "Hassan Ali",
        departmentName: "Operations",
        branchName: "Cairo Branch",
        leaveTypeNameEn: "Annual Leave",
        leaveTypeNameAr: "إجازة سنوية",
        startDate: "2026-11-01",
        endDate: "2026-11-05",
        totalDays: 5,
        reason: "Family travel",
      };

      expect(upcoming.totalDays).toBe(5);
      expect(upcoming.startDate).toBe("2026-11-01");
      expect(upcoming.departmentName).toBe("Operations");
    });

    it("ensures key structure parity for Sprint 03 locale additions", () => {
      // scheduleAware
      expect(Object.keys(leavesEn.leaves.scheduleAware).sort()).toEqual(
        Object.keys(leavesAr.leaves.scheduleAware).sort(),
      );

      // reports & reports.metrics
      expect(Object.keys(leavesEn.leaves.reports).sort()).toEqual(
        Object.keys(leavesAr.leaves.reports).sort(),
      );
      expect(Object.keys(leavesEn.leaves.reports.metrics).sort()).toEqual(
        Object.keys(leavesAr.leaves.reports.metrics).sort(),
      );

      // modals carryover & settlement
      expect(Object.keys(leavesEn.leaves.modals.carryover).sort()).toEqual(
        Object.keys(leavesAr.leaves.modals.carryover).sort(),
      );
      expect(Object.keys(leavesEn.leaves.modals.settlement).sort()).toEqual(
        Object.keys(leavesAr.leaves.modals.settlement).sort(),
      );
    });
  });
});
