import { describe, expect, it } from "vitest";
import {
  PayrollPeriod,
  PayrollRun,
  PayrollEmployeeSummary,
  PayrollEmployeeDetail,
  PayrollLineItem,
} from "../domain/entities/PayrollEntities";
import { PayrollMapper } from "../data/mappers/PayrollMapper";
import { payrollEn } from "../../locales/payroll.en";
import { payrollAr } from "../../locales/payroll.ar";
import { HRMS_PERMISSIONS } from "@/modules/hrms/hrms/permission-constants";

describe("HRMS Phase 06 Sprint 01: Payroll Foundation & Gross Earnings Presentation Tests", () => {
  describe("PayrollPeriod Domain Entity", () => {
    it("correctly models open payroll period and date range display", () => {
      const period = new PayrollPeriod({
        id: "p-guid-1",
        periodName: "October 2026",
        startDate: "2026-10-01",
        endDate: "2026-10-31",
        status: "Open",
        notes: "Monthly regular run",
      });

      expect(period.id).toBe("p-guid-1");
      expect(period.periodName).toBe("October 2026");
      expect(period.isOpen).toBe(true);
      expect(period.dateRangeDisplay).toBe("2026-10-01 - 2026-10-31");
    });

    it("correctly models closed payroll period", () => {
      const period = new PayrollPeriod({
        id: "p-guid-2",
        periodName: "September 2026",
        startDate: "2026-09-01",
        endDate: "2026-09-30",
        status: "Closed",
      });

      expect(period.isOpen).toBe(false);
      expect(period.status).toBe("Closed");
    });
  });

  describe("PayrollLineItem & Calculation Classification", () => {
    it("distinguishes base wage, allowances, overtime and candidate deductions", () => {
      const baseItem = new PayrollLineItem({
        id: "li-1",
        lineType: "BaseWage",
        lineName: "Monthly Base Wage",
        amount: 25000,
      });

      const allowanceItem = new PayrollLineItem({
        id: "li-2",
        lineType: "Allowance",
        lineName: "Housing Allowance",
        amount: 5000,
      });

      const overtimeItem = new PayrollLineItem({
        id: "li-3",
        lineType: "Overtime",
        lineName: "Approved Overtime",
        amount: 2840.91,
        rateApplied: 284.09,
        unitsApplied: 10,
      });

      const deductionCandidate = new PayrollLineItem({
        id: "li-4",
        lineType: "DeductionCandidate",
        lineName: "Medical Insurance Contribution",
        amount: 750,
      });

      expect(baseItem.lineType).toBe("BaseWage");
      expect(allowanceItem.lineType).toBe("Allowance");
      expect(overtimeItem.lineType).toBe("Overtime");
      expect(deductionCandidate.isDeductionCandidate).toBe(true);
      expect(baseItem.isDeductionCandidate).toBe(false);
    });
  });

  describe("PayrollEmployeeDetail & Wage Basis Non-Normalization", () => {
    it("preserves Monthly wage basis with allowances and review flags", () => {
      const emp = new PayrollEmployeeDetail({
        id: "res-1",
        payrollRunId: "run-1",
        staffMemberId: "staff-1",
        staffName: "Tarek Mansour",
        employeeCode: "EMP-00101",
        departmentName: "Engineering",
        wageBasis: "Monthly",
        baseWageRate: 40000,
        payableUnits: 1,
        grossEarnings: 45000,
        netPayable: 45000,
        requiresReview: false,
        calculatedAtUtc: "2026-10-28T10:00:00Z",
        lineItems: [
          {
            id: "li-10",
            lineType: "BaseWage",
            lineName: "Monthly Wage",
            amount: 40000,
          },
          {
            id: "li-11",
            lineType: "Allowance",
            lineName: "Transportation",
            amount: 5000,
          },
        ],
      });

      expect(emp.wageBasis).toBe("Monthly");
      expect(emp.grossEarnings).toBe(45000);
      expect(emp.allowancesTotal).toBe(5000);
      expect(emp.requiresReview).toBe(false);
    });

    it("preserves Daily wage basis and calculates duration units correctly", () => {
      const dailyEmp = new PayrollEmployeeDetail({
        id: "res-2",
        payrollRunId: "run-1",
        staffMemberId: "staff-2",
        staffName: "Amr Hassan",
        employeeCode: "EMP-00102",
        departmentName: "Site Operations",
        wageBasis: "Daily",
        baseWageRate: 800,
        payableUnits: 22,
        grossEarnings: 17600,
        netPayable: 17600,
        requiresReview: false,
        calculatedAtUtc: "2026-10-28T10:00:00Z",
        lineItems: [
          {
            id: "li-20",
            lineType: "BaseWage",
            lineName: "Daily Wage (22 days)",
            amount: 17600,
            rateApplied: 800,
            unitsApplied: 22,
          },
        ],
      });

      expect(dailyEmp.wageBasis).toBe("Daily");
      expect(dailyEmp.payableUnits).toBe(22);
      expect(dailyEmp.grossEarnings).toBe(17600);
    });

    it("flags missing compensation or anomalies with reviewNotes", () => {
      const flaggedEmp = new PayrollEmployeeDetail({
        id: "res-3",
        payrollRunId: "run-1",
        staffMemberId: "staff-3",
        staffName: "Laila Samir",
        wageBasis: "Monthly",
        baseWageRate: 0,
        payableUnits: 0,
        grossEarnings: 0,
        netPayable: 0,
        requiresReview: true,
        reviewNotes: "No active compensation record found for employee in period.",
        calculatedAtUtc: "2026-10-28T10:00:00Z",
        lineItems: [],
      });

      expect(flaggedEmp.requiresReview).toBe(true);
      expect(flaggedEmp.reviewNotes).toContain("No active compensation record found");
    });
  });

  describe("PayrollRun Domain Entity", () => {
    it("reports draft status and review items count", () => {
      const run = new PayrollRun(
        {
          id: "run-guid-1",
          payrollPeriodId: "p-guid-1",
          periodName: "October 2026",
          title: "Main Run",
          status: "Draft",
          runNumber: "PR-2026-10-001",
          totalGrossEarnings: 150000,
          totalNetPay: 150000,
          totalStaffCount: 15,
          needsReviewCount: 2,
          calculatedAtUtc: "2026-10-28T10:00:00Z",
        },
        [
          {
            id: "r1",
            staffMemberId: "s1",
            staffName: "Staff One",
            wageBasis: "Monthly",
            payableUnits: 1,
            grossEarnings: 100000,
            netPayable: 100000,
            requiresReview: false,
          },
          {
            id: "r2",
            staffMemberId: "s2",
            staffName: "Staff Two",
            wageBasis: "Monthly",
            payableUnits: 0,
            grossEarnings: 0,
            netPayable: 0,
            requiresReview: true,
            reviewNotes: "Missing salary rate",
          },
        ]
      );

      expect(run.isDraft).toBe(true);
      expect(run.isFinalized).toBe(false);
      expect(run.hasReviewItems).toBe(true);
      expect(run.needsReviewCount).toBe(2);
      expect(run.employees.length).toBe(2);
    });
  });

  describe("PayrollMapper Invariants", () => {
    it("maps raw models to rich entities with null fallbacks", () => {
      const periodEntity = PayrollMapper.toPeriodEntity({
        id: "p1",
        periodName: "Nov 2026",
        startDate: "2026-11-01",
        endDate: "2026-11-30",
        status: "Open",
      });

      expect(periodEntity.periodName).toBe("Nov 2026");
      expect(periodEntity.notes).toBeUndefined();

      const runEntity = PayrollMapper.toRunEntity({
        id: "r1",
        payrollPeriodId: "p1",
        periodName: "Nov 2026",
        title: "Nov Draft",
        status: "Draft",
        runNumber: "PR-2026-11-001",
        totalGrossEarnings: 50000,
        totalNetPay: 50000,
        totalStaffCount: 5,
        needsReviewCount: 0,
        calculatedAtUtc: "2026-11-01T00:00:00Z",
        employees: [],
      });

      expect(runEntity.title).toBe("Nov Draft");
      expect(runEntity.totalGrossEarnings).toBe(50000);
      expect(runEntity.employees).toEqual([]);
    });
  });

  describe("Payroll Localization Key Parity", () => {
    it("ensures 100% key parity between English and Arabic locale files", () => {
      const enKeys = Object.keys(payrollEn).sort();
      const arKeys = Object.keys(payrollAr).sort();

      expect(enKeys).toEqual(arKeys);
      expect(enKeys.length).toBeGreaterThan(30);

      // Verify essential labels exist in both languages
      expect(payrollEn.notYetStatutorilyFinal).toBe("NOT YET STATUTORILY FINAL");
      expect(payrollAr.notYetStatutorilyFinal).toBe("غير معتمد قانونياً بعد");
      expect(payrollEn.candidateDeductionsNotice).toBeDefined();
      expect(payrollAr.candidateDeductionsNotice).toBeDefined();
    });
  });

  describe("Payroll Security & Permissions", () => {
    it("verifies required payroll permissions are defined in HRMS_PERMISSIONS", () => {
      expect(HRMS_PERMISSIONS.PAYROLL_VIEW).toBe("payroll.view");
      expect(HRMS_PERMISSIONS.PAYROLL_CALCULATE).toBe("payroll.calculate");
      expect(HRMS_PERMISSIONS.PAYROLL_VIEW_SENSITIVE).toBe("payroll.view-sensitive");
      expect(HRMS_PERMISSIONS.PAYROLL_APPROVE).toBe("payroll.approve");
    });
  });
});

