import { describe, expect, it } from "vitest";
import {
  PayrollRun,
  EmployeePayslip,
} from "../domain/entities/PayrollEntities";
import { PayrollMapper } from "../data/mappers/PayrollMapper";
import { payrollEn } from "../../locales/payroll.en";
import { payrollAr } from "../../locales/payroll.ar";
import { HRMS_PERMISSIONS } from "@/modules/hrms/hrms/permission-constants";

describe("HRMS Phase 06 Sprint 03: Payroll Finalization, Payslips & Payment References Presentation Tests", () => {
  describe("PayrollRun Finalization & Payment Status Getters", () => {
    it("correctly identifies finalized runs with payment references", () => {
      const run = new PayrollRun({
        id: "run-final-1",
        payrollPeriodId: "period-1",
        periodName: "October 2026",
        title: "Main October Run",
        status: "Finalized",
        runNumber: "PR-2026-10-01",
        totalGrossEarnings: 150000,
        totalNetPay: 124500,
        totalStaffCount: 15,
        needsReviewCount: 0,
        calculatedAtUtc: "2026-10-28T10:00:00Z",
        finalizedAtUtc: "2026-10-28T12:00:00Z",
        finalizedBy: "cfo@scripe.internal",
        paymentStatus: "PaymentReported",
        paymentReference: "MISR-ACH-998877",
        paymentMethod: "BankTransfer",
        paymentReportedAtUtc: "2026-10-28T12:30:00Z",
      });

      expect(run.isFinalized).toBe(true);
      expect(run.isDraft).toBe(false);
      expect(run.isPaymentReported).toBe(true);
      expect(run.paymentStatus).toBe("PaymentReported");
      expect(run.paymentReference).toBe("MISR-ACH-998877");
      expect(run.paymentMethod).toBe("BankTransfer");
      expect(run.finalizedBy).toBe("cfo@scripe.internal");
    });
  });

  describe("EmployeePayslip Domain Entity", () => {
    it("computes complete earnings, withholdings, net pay, and employer liability", () => {
      const payslipData = {
        employeeResultId: "res-emp-1",
        payrollRunId: "run-1",
        runNumber: "PR-2026-10-01",
        periodName: "October 2026",
        startDate: "2026-10-01",
        endDate: "2026-10-31",
        staffMemberId: "staff-1",
        employeeCode: "EMP-00101",
        employeeName: "Mostafa Mahmoud",
        jobTitle: "Senior Architect",
        departmentName: "Technology",
        wageBasis: "Monthly",
        baseRate: 25000,
        baseEarnings: 25000,
        recurringAllowances: 5000,
        oneOffEarnings: 2000,
        approvedOvertimeEarnings: 1500,
        grossEarnings: 33500,
        employeeSocialInsurance: 1837.00, // Capped at 2026 max of 16,700 @ 11%
        incomeTaxWithholding: 5410.25,
        martyrsFund: 16.75, // 0.05% of 33,500
        authorizedDeductions: 500.00,
        totalEmployeeWithholdings: 7764.00,
        netPayable: 25736.00,
        employerSocialInsurance: 3131.25, // 18.75% of 16,700
        runStatus: "Finalized",
        finalizedAtUtc: "2026-10-28T12:00:00Z",
        paymentStatus: "PaymentReported",
        paymentReference: "MISR-ACH-998877",
        paymentMethod: "BankTransfer",
        generatedAtUtc: "2026-10-28T12:05:00Z",
        lineItems: [],
      };

      const payslip = new EmployeePayslip(payslipData);

      expect(payslip.employeeName).toBe("Mostafa Mahmoud");
      expect(payslip.grossEarnings).toBe(33500);
      expect(payslip.employeeSocialInsurance).toBe(1837.00);
      expect(payslip.incomeTaxWithholding).toBe(5410.25);
      expect(payslip.martyrsFund).toBe(16.75);
      expect(payslip.authorizedDeductions).toBe(500.00);
      expect(payslip.netPayable).toBe(25736.00);
      expect(payslip.employerSocialInsurance).toBe(3131.25);
      expect(payslip.paymentReference).toBe("MISR-ACH-998877");
      expect(payslip.paymentMethod).toBe("BankTransfer");

      // Verify that employer social insurance is NOT deducted from net pay:
      expect(payslip.grossEarnings - payslip.totalEmployeeWithholdings).toBe(payslip.netPayable);
    });
  });

  describe("PayrollMapper Payslip Conversion", () => {
    it("maps backend payslip DTO into domain entity faithfully", () => {
      const backendDto = {
        employeeResultId: "enc-res-99",
        payrollRunId: "enc-run-99",
        runNumber: "PR-2026-10-99",
        periodName: "October 2026",
        startDate: "2026-10-01",
        endDate: "2026-10-31",
        staffMemberId: "enc-staff-99",
        employeeCode: "EMP-00999",
        employeeName: "Nouran Ezzat",
        jobTitle: "Lead Recruiter",
        wageBasis: "Monthly",
        grossEarnings: 15000,
        employeeSocialInsurance: 1650,
        incomeTaxWithholding: 1250,
        martyrsFund: 7.50,
        authorizedDeductions: 0,
        totalEmployeeWithholdings: 2907.50,
        netPayable: 12092.50,
        employerSocialInsurance: 2812.50,
        runStatus: "Finalized",
        paymentStatus: "NotReported",
        generatedAtUtc: "2026-10-28T12:00:00Z",
        lineItems: [
          {
            id: "li-1",
            lineType: "BaseWage",
            description: "Base Monthly Wage",
            amount: 15000,
          },
        ],
      };

      const payslip = PayrollMapper.toPayslipEntity(backendDto);

      expect(payslip.employeeName).toBe("Nouran Ezzat");
      expect(payslip.grossEarnings).toBe(15000);
      expect(payslip.netPayable).toBe(12092.50);
      expect(payslip.runStatus).toBe("Finalized");
      expect(payslip.lineItems.length).toBe(1);
    });
  });

  describe("Sprint 03 Permissions & Governance", () => {
    it("verifies payroll.approve permission exists in frontend constants", () => {
      expect(HRMS_PERMISSIONS.PAYROLL_APPROVE).toBe("payroll.approve");
    });
  });
});

