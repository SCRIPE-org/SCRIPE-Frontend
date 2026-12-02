import { describe, expect, it } from "vitest";
import {
  PayrollEmployeeDetail,
  PayrollLineItem,
} from "../domain/entities/PayrollEntities";
import { PayrollMapper } from "../data/mappers/PayrollMapper";
import { payrollEn } from "../../locales/payroll.en";
import { payrollAr } from "../../locales/payroll.ar";

describe("HRMS Phase 06 Sprint 02: Egyptian Statutory Presentation & Deductions Tests", () => {
  describe("Statutory Line Items & Totals", () => {
    it("correctly calculates employee social insurance, tax, martyrs fund, and employer share totals", () => {
      const lineItems = [
        new PayrollLineItem({
          id: "li-1",
          lineType: "BaseWage",
          lineName: "Monthly Base Wage",
          amount: 10000,
        }),
        new PayrollLineItem({
          id: "li-2",
          lineType: "EmployeeSocialInsurance",
          lineName: "Social Insurance (11% Employee)",
          amount: 1100,
        }),
        new PayrollLineItem({
          id: "li-3",
          lineType: "IncomeTaxWithholding",
          lineName: "Income Tax Withholding",
          amount: 592.50,
        }),
        new PayrollLineItem({
          id: "li-4",
          lineType: "MartyrsFund",
          lineName: "Martyrs Fund (0.05%)",
          amount: 5,
        }),
        new PayrollLineItem({
          id: "li-5",
          lineType: "EmployerSocialInsurance",
          lineName: "Social Insurance (18.75% Employer)",
          amount: 1875,
        }),
      ];

      const detail = new PayrollEmployeeDetail({
        id: "emp-res-1",
        payrollRunId: "run-1",
        staffMemberId: "staff-1",
        staffName: "Ahmed Mostafa",
        wageBasis: "Monthly",
        baseWageRate: 10000,
        payableUnits: 1,
        grossEarnings: 10000,
        employeeStatutoryWithholdings: 1697.50,
        employerStatutoryContributions: 1875.00,
        recordedDeductions: 0,
        netPayable: 8302.50,
        requiresReview: false,
        calculatedAtUtc: "2026-10-28T12:00:00Z",
        lineItems: lineItems.map((l) => l.toModel()),
      });

      expect(detail.grossEarnings).toBe(10000);
      expect(detail.employeeSocialInsuranceTotal).toBe(1100);
      expect(detail.incomeTaxTotal).toBe(592.50);
      expect(detail.martyrsFundTotal).toBe(5);
      expect(detail.employerSocialInsuranceTotal).toBe(1875);
      expect(detail.employeeStatutoryWithholdings).toBe(1697.50);
      expect(detail.employerStatutoryContributions).toBe(1875.00);
      expect(detail.netPayable).toBe(8302.50);

      // Verify Employer share does not deduct from Net Payable
      expect(detail.grossEarnings - detail.employeeStatutoryWithholdings).toBe(detail.netPayable);
    });

    it("identifies statutory line items correctly", () => {
      const empInsurance = new PayrollLineItem({
        id: "li-emp-ins",
        lineType: "EmployeeSocialInsurance",
        lineName: "Employee SI",
        amount: 1100,
      });

      const allowance = new PayrollLineItem({
        id: "li-allowance",
        lineType: "Allowance",
        lineName: "Transport Allowance",
        amount: 500,
      });

      expect(empInsurance.isStatutory).toBe(true);
      expect(allowance.isStatutory).toBe(false);
    });
  });

  describe("PayrollMapper Statutory Fields", () => {
    it("maps backend statutory withholdings and employer contributions seamlessly", () => {
      const backendDto = {
        id: "res-enc-1",
        payrollRunId: "run-enc-1",
        staffMemberId: "staff-enc-1",
        employeeName: "Sara Ibrahim",
        employeeCode: "EMP-00202",
        wageBasis: "Monthly",
        grossEarnings: 30000,
        employeeStatutoryWithholdings: 6542.84,
        employerStatutoryContributions: 3131.25,
        recordedDeductions: 500,
        netPayable: 22957.16,
        requiresReview: false,
        lineItems: [
          {
            id: "li-1",
            lineType: "EmployeeSocialInsurance",
            description: "Social Insurance (11%)",
            amount: 1837.00,
          },
          {
            id: "li-2",
            lineType: "EmployerSocialInsurance",
            description: "Social Insurance (18.75%)",
            amount: 3131.25,
          },
        ],
      };

      const entity = PayrollMapper.toEmployeeDetailEntity(backendDto);

      expect(entity.staffName).toBe("Sara Ibrahim");
      expect(entity.employeeCode).toBe("EMP-00202");
      expect(entity.grossEarnings).toBe(30000);
      expect(entity.employeeStatutoryWithholdings).toBe(6542.84);
      expect(entity.employerStatutoryContributions).toBe(3131.25);
      expect(entity.recordedDeductions).toBe(500);
      expect(entity.netPayable).toBe(22957.16);
      expect(entity.lineItems.length).toBe(2);
      expect(entity.lineItems[0].lineName).toBe("Social Insurance (11%)");
    });
  });

  describe("Localization EN/AR Parity for Statutory Payroll", () => {
    it("ensures all statutory keys exist in both English and Arabic", () => {
      const enKeys = Object.keys(payrollEn).sort();
      const arKeys = Object.keys(payrollAr).sort();

      expect(enKeys).toEqual(arKeys);

      const requiredStatutoryKeys = [
        "statutoryWithholdings",
        "employeeSocialInsurance",
        "incomeTaxWithholding",
        "martyrsFund",
        "employerSocialInsurance",
        "employerContributionNotice",
        "insurableWage",
        "authorizedDeductions",
        "reconciledNetPay",
      ];

      for (const key of requiredStatutoryKeys) {
        expect(payrollEn[key as keyof typeof payrollEn]).toBeDefined();
        expect(payrollAr[key as keyof typeof payrollAr]).toBeDefined();
        expect(payrollEn[key as keyof typeof payrollEn].length).toBeGreaterThan(0);
        expect(payrollAr[key as keyof typeof payrollAr].length).toBeGreaterThan(0);
      }
    });
  });
});

