import { describe, expect, it } from "vitest";
import {
  CompensationRecord,
  StaffCompensationSummary,
} from "../domain/entities/CompensationRecord";
import {
  CompensationComponent,
  CompensationComponentsSummary,
} from "../domain/entities/CompensationComponent";
import { COMPENSATION_ENDPOINTS } from "../data/services/compensation.endpoints";
import { COMPENSATION_COMPONENT_ENDPOINTS } from "../data/services/compensation-component.endpoints";
import { en as staffEn } from "../../locales/staff-member.en";
import { ar as staffAr } from "../../locales/staff-member.ar";

describe("HRMS Phase 05 Sprint 01: Compensation Baseline & Salary History", () => {
  describe("CompensationRecord Entity Invariants", () => {
    it("correctly models authoritative compensation properties and ongoing interval", () => {
      const record = new CompensationRecord({
        id: "comp-rec-1",
        staffMemberId: "staff-1",
        wageBasis: "Monthly",
        baseRate: 35000,
        currency: "EGP",
        effectiveFrom: "2026-01-01",
        effectiveTo: null,
        sourceContractId: "contract-1",
        sourceContractNumber: "CNT-2026-001",
        changeReason: "Annual review",
        notes: "Approved by board",
        isActive: true,
        createdAt: "2026-01-01T10:00:00Z",
      });

      expect(record.id).toBe("comp-rec-1");
      expect(record.staffMemberId).toBe("staff-1");
      expect(record.wageBasis).toBe("Monthly");
      expect(record.baseRate).toBe(35000);
      expect(record.currency).toBe("EGP");
      expect(record.effectiveFrom).toBe("2026-01-01");
      expect(record.effectiveTo).toBeNull();
      expect(record.isOngoing).toBe(true);
      expect(record.sourceContractNumber).toBe("CNT-2026-001");
      expect(record.changeReason).toBe("Annual review");
      expect(record.isActive).toBe(true);
    });

    it("correctly handles confidential rate redaction (null baseRate)", () => {
      const redacted = new CompensationRecord({
        id: "comp-rec-2",
        staffMemberId: "staff-1",
        wageBasis: "Daily",
        baseRate: null,
        currency: "EGP",
        effectiveFrom: "2026-01-01",
        effectiveTo: "2026-06-30",
        sourceContractId: null,
        sourceContractNumber: null,
        changeReason: null,
        notes: null,
        isActive: true,
        createdAt: "2026-01-01T10:00:00Z",
      });

      expect(redacted.baseRate).toBeNull();
      expect(redacted.isOngoing).toBe(false);
      expect(redacted.wageBasis).toBe("Daily");
    });

    it("supports immutable copyWith operations", () => {
      const original = new CompensationRecord({
        id: "comp-rec-3",
        staffMemberId: "staff-1",
        wageBasis: "Hourly",
        baseRate: 250,
        currency: "EGP",
        effectiveFrom: "2026-01-01",
        effectiveTo: null,
        isActive: true,
        createdAt: "2026-01-01T10:00:00Z",
      });

      const updated = original.copyWith({ baseRate: 300, changeReason: "Overtime adjustment" });
      expect(original.baseRate).toBe(250);
      expect(updated.baseRate).toBe(300);
      expect(updated.changeReason).toBe("Overtime adjustment");
      expect(updated.id).toBe("comp-rec-3");
    });
  });

  describe("StaffCompensationSummary Entity", () => {
    it("correctly models contractual baseline provenance", () => {
      const summary = new StaffCompensationSummary({
        staffMemberId: "staff-2",
        staffName: "Kareem Hassan",
        source: "EmploymentContractBaseline",
        activeRate: {
          id: "",
          staffMemberId: "staff-2",
          wageBasis: "Monthly",
          baseRate: 28000,
          currency: "EGP",
          effectiveFrom: "2026-01-01",
          effectiveTo: "2027-01-01",
          sourceContractId: "contract-42",
          sourceContractNumber: "CNT-2026-0042",
          changeReason: "Contractual Baseline (CNT-2026-0042)",
          notes: "Derived baseline",
          isActive: true,
          createdAt: "2026-01-01T00:00:00Z",
        },
        history: [],
      });

      expect(summary.source).toBe("EmploymentContractBaseline");
      expect(summary.activeRate).not.toBeNull();
      expect(summary.activeRate?.baseRate).toBe(28000);
      expect(summary.activeRate?.sourceContractNumber).toBe("CNT-2026-0042");
      expect(summary.history).toHaveLength(0);
    });
  });

  describe("Endpoints Contract Compliance", () => {
    it("uses lowercase kebab-case url paths per SCRIPE api conventions", () => {
      expect(COMPENSATION_ENDPOINTS.STAFF_COMPENSATION("staff-99")).toBe(
        "/v1/compensation/staff/staff-99",
      );
      expect(COMPENSATION_ENDPOINTS.STAFF_COMPENSATION("staff-99", "2026-06-01")).toBe(
        "/v1/compensation/staff/staff-99?asOfDate=2026-06-01",
      );
      expect(COMPENSATION_ENDPOINTS.HISTORY("staff-99")).toBe(
        "/v1/compensation/staff/staff-99/history",
      );
      expect(COMPENSATION_ENDPOINTS.REGISTER).toBe("/v1/compensation");
      expect(COMPENSATION_ENDPOINTS.UPDATE("rec-99")).toBe("/v1/compensation/rec-99");
    });
  });

  describe("Bilingual Locale Parity", () => {
    it("ensures all English compensation keys have matching Arabic translations", () => {
      const enComp = (staffEn.staffMember as Record<string, unknown>).compensation as Record<
        string,
        string
      >;
      const arComp = (staffAr.staffMember as Record<string, unknown>).compensation as Record<
        string,
        string
      >;

      expect(enComp).toBeDefined();
      expect(arComp).toBeDefined();

      const enKeys = Object.keys(enComp).sort();
      const arKeys = Object.keys(arComp).sort();

      expect(arKeys).toEqual(enKeys);
      for (const key of enKeys) {
        expect(enComp[key]).toBeTruthy();
        expect(arComp[key]).toBeTruthy();
      }
    });
  });

  describe("HRMS Phase 05 Sprint 02: Remuneration Components & Deductions", () => {
    describe("CompensationComponent Entity Invariants", () => {
      it("correctly models recurring allowance with ongoing interval", () => {
        const comp = new CompensationComponent({
          id: "comp-1",
          staffMemberId: "staff-1",
          category: "Allowance",
          frequency: "MonthlyRecurring",
          title: "Housing Allowance",
          amount: 5000,
          currency: "EGP",
          effectiveFrom: "2026-01-01",
          effectiveTo: null,
          code: "ALLOW-HOUS-01",
          isTaxable: true,
          isSubjectToSocialInsurance: false,
          status: "Active",
          notes: "Approved contract perk",
          createdAt: "2026-01-01T00:00:00Z",
        });

        expect(comp.id).toBe("comp-1");
        expect(comp.category).toBe("Allowance");
        expect(comp.frequency).toBe("MonthlyRecurring");
        expect(comp.isRecurring).toBe(true);
        expect(comp.isDeduction).toBe(false);
        expect(comp.isOngoing).toBe(true);
        expect(comp.amount).toBe(5000);
        expect(comp.currency).toBe("EGP");
        expect(comp.status).toBe("Active");
      });

      it("correctly models administrative deduction and cancellation audit", () => {
        const deduction = new CompensationComponent({
          id: "comp-2",
          staffMemberId: "staff-1",
          category: "Deduction",
          frequency: "MonthlyRecurring",
          title: "Salary Advance Recovery",
          amount: 1500,
          currency: "EGP",
          effectiveFrom: "2026-02-01",
          effectiveTo: "2026-05-31",
          code: "DED-ADV-01",
          isTaxable: false,
          isSubjectToSocialInsurance: false,
          status: "Cancelled",
          cancellationReason: "Early lump-sum settlement by employee",
          cancelledAt: "2026-03-01T12:00:00Z",
          cancelledByUserId: "admin-user-1",
          notes: "Settled at HR desk",
          createdAt: "2026-02-01T00:00:00Z",
        });

        expect(deduction.isDeduction).toBe(true);
        expect(deduction.status).toBe("Cancelled");
        expect(deduction.cancellationReason).toBe("Early lump-sum settlement by employee");
        expect(deduction.cancelledAt).toBe("2026-03-01T12:00:00Z");
        expect(deduction.cancelledByUserId).toBe("admin-user-1");
        expect(deduction.isOngoing).toBe(false);
      });

      it("correctly models confidential amount redaction", () => {
        const redacted = new CompensationComponent({
          id: "comp-3",
          staffMemberId: "staff-1",
          category: "Bonus",
          frequency: "OneTime",
          title: "Discretionary Achievement Bonus",
          amount: null,
          currency: "EGP",
          effectiveFrom: "2026-03-15",
          effectiveTo: "2026-03-15",
          status: "Active",
          createdAt: "2026-03-01T00:00:00Z",
        });

        expect(redacted.amount).toBeNull();
        expect(redacted.category).toBe("Bonus");
        expect(redacted.isRecurring).toBe(false);
      });

      it("supports immutable copyWith operations", () => {
        const orig = new CompensationComponent({
          id: "comp-4",
          staffMemberId: "staff-1",
          category: "Commission",
          frequency: "MonthlyRecurring",
          title: "Sales Target KPI Share",
          amount: 3000,
          currency: "EGP",
          effectiveFrom: "2026-01-01",
          status: "Active",
          createdAt: "2026-01-01T00:00:00Z",
        });

        const updated = orig.copyWith({ amount: 4500, notes: "Quota over-achieved" });
        expect(orig.amount).toBe(3000);
        expect(updated.amount).toBe(4500);
        expect(updated.notes).toBe("Quota over-achieved");
        expect(updated.id).toBe("comp-4");
      });
    });

    describe("CompensationComponentsSummary Entity", () => {
      it("aggregates active components and calculates net monthly recurring impact", () => {
        const summary = new CompensationComponentsSummary({
          staffMemberId: "staff-1",
          totalAllowances: 6000,
          totalDeductions: 1500,
          totalBonuses: 10000,
          totalCommissions: 2500,
          currency: "EGP",
          items: [
            {
              id: "c1",
              staffMemberId: "staff-1",
              category: "Allowance",
              frequency: "MonthlyRecurring",
              title: "Housing",
              amount: 4000,
              currency: "EGP",
              effectiveFrom: "2026-01-01",
              isTaxable: true,
              isSubjectToSocialInsurance: false,
              status: "Active",
              createdAt: "2026-01-01T00:00:00Z",
            },
            {
              id: "c2",
              staffMemberId: "staff-1",
              category: "Allowance",
              frequency: "MonthlyRecurring",
              title: "Transportation",
              amount: 2000,
              currency: "EGP",
              effectiveFrom: "2026-01-01",
              isTaxable: true,
              isSubjectToSocialInsurance: false,
              status: "Active",
              createdAt: "2026-01-01T00:00:00Z",
            },
            {
              id: "c3",
              staffMemberId: "staff-1",
              category: "Deduction",
              frequency: "MonthlyRecurring",
              title: "Advance Recovery",
              amount: 1500,
              currency: "EGP",
              effectiveFrom: "2026-01-01",
              isTaxable: false,
              isSubjectToSocialInsurance: false,
              status: "Active",
              createdAt: "2026-01-01T00:00:00Z",
            },
          ],
        });

        expect(summary.totalMonthlyRecurringAllowances).toBe(6000);
        expect(summary.totalMonthlyRecurringDeductions).toBe(1500);
        expect(summary.netMonthlyRecurring).toBe(4500);
        expect(summary.components).toHaveLength(3);
        expect(summary.allowances).toHaveLength(2);
        expect(summary.deductions).toHaveLength(1);
      });
    });

    describe("Compensation Component Endpoints Contract Compliance", () => {
      it("uses lowercase kebab-case url paths matching backend routes", () => {
        expect(COMPENSATION_COMPONENT_ENDPOINTS.LIST("staff-10")).toBe(
          "/v1/compensation-components/staff/staff-10",
        );
        expect(COMPENSATION_COMPONENT_ENDPOINTS.SUMMARY("staff-10")).toBe(
          "/v1/compensation-components/staff/staff-10/summary",
        );
        expect(COMPENSATION_COMPONENT_ENDPOINTS.CREATE).toBe("/v1/compensation-components");
        expect(COMPENSATION_COMPONENT_ENDPOINTS.UPDATE("comp-88")).toBe(
          "/v1/compensation-components/comp-88",
        );
        expect(COMPENSATION_COMPONENT_ENDPOINTS.CANCEL("comp-88")).toBe(
          "/v1/compensation-components/comp-88/cancel",
        );
      });
    });

    describe("Components Bilingual Locale Parity", () => {
      it("ensures all English component keys have matching Arabic translations", () => {
        const enComp = (staffEn.staffMember as Record<string, unknown>).components as Record<
          string,
          string
        >;
        const arComp = (staffAr.staffMember as Record<string, unknown>).components as Record<
          string,
          string
        >;

        expect(enComp).toBeDefined();
        expect(arComp).toBeDefined();

        const enKeys = Object.keys(enComp).sort();
        const arKeys = Object.keys(arComp).sort();

        expect(arKeys).toEqual(enKeys);
        for (const key of enKeys) {
          expect(enComp[key]).toBeTruthy();
          expect(arComp[key]).toBeTruthy();
        }
      });
    });
  });
});
