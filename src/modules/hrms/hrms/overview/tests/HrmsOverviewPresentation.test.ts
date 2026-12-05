import { describe, expect, it } from "vitest";
import {
  HrmsOverview,
  WorkforcePulse,
  AttentionPulse,
  AttendanceSnapshot,
  CompensationOverview,
  WorkforceCensusItem,
  ExpiringContractItem,
} from "../src/domain/entities/HrmsOverview";
import { HRMS_OVERVIEW_ENDPOINTS } from "../src/data/services/hrms-overview.endpoints";
import { en as overviewEn } from "../locales/overview.en";
import { ar as overviewAr } from "../locales/overview.ar";

describe("HRMS Phase 05 Sprint 03: HR Overview Dashboard & Operational Reports", () => {
  describe("WorkforcePulse Entity", () => {
    it("models headcount breakdown and organizational distributions", () => {
      const pulse = new WorkforcePulse({
        totalHeadcount: 120,
        activeCount: 105,
        probationCount: 8,
        pendingStartCount: 3,
        endedCount: 4,
        branchDistribution: [{ id: "b1", name: "Cairo HQ", count: 80 }],
        departmentDistribution: [{ id: "d1", name: "Engineering", count: 45 }],
      });

      expect(pulse.totalHeadcount).toBe(120);
      expect(pulse.activeCount).toBe(105);
      expect(pulse.probationCount).toBe(8);
      expect(pulse.pendingStartCount).toBe(3);
      expect(pulse.endedCount).toBe(4);
      expect(pulse.branchDistribution).toHaveLength(1);
      expect(pulse.departmentDistribution).toHaveLength(1);
    });
  });

  describe("AttentionPulse Entity", () => {
    it("models expiring contracts, pending leaves, and unassigned compensation", () => {
      const attention = new AttentionPulse({
        contractsExpiring30DaysCount: 2,
        contractsExpiring60DaysCount: 5,
        expiringContracts: [
          {
            staffMemberId: "s1",
            staffName: "Amr Diab",
            contractId: "c1",
            contractNumber: "CNT-2026-001",
            contractType: "FixedTerm",
            endDate: "2026-07-01",
            daysRemaining: 25,
          },
        ],
        pendingLeaveRequestsCount: 3,
        pendingLeaveRequests: [
          {
            leaveRequestId: "lr1",
            staffMemberId: "s2",
            staffName: "Sherif Mounir",
            leaveTypeName: "Annual",
            startDate: "2026-07-05",
            endDate: "2026-07-10",
            totalDays: 5,
          },
        ],
        unassignedCompensationCount: 4,
      });

      expect(attention.contractsExpiring30DaysCount).toBe(2);
      expect(attention.contractsExpiring60DaysCount).toBe(5);
      expect(attention.expiringContracts).toHaveLength(1);
      expect(attention.pendingLeaveRequestsCount).toBe(3);
      expect(attention.pendingLeaveRequests).toHaveLength(1);
      expect(attention.unassignedCompensationCount).toBe(4);
      // Total attention items = 5 + 3 + 4 = 12
      expect(attention.totalAttentionItems).toBe(12);
    });
  });

  describe("AttendanceSnapshot Entity", () => {
    it("truthfully captures daily operational presence with approved leave separation", () => {
      const att = new AttendanceSnapshot({
        asOfDate: "2026-06-01",
        scheduledCount: 105,
        presentCount: 95,
        lateCount: 6,
        incompletePunchesCount: 2,
        confirmedAbsentCount: 1,
        approvedLeaveCount: 7,
      });

      expect(att.asOfDate).toBe("2026-06-01");
      expect(att.scheduledCount).toBe(105);
      expect(att.presentCount).toBe(95);
      expect(att.lateCount).toBe(6);
      expect(att.incompletePunchesCount).toBe(2);
      expect(att.confirmedAbsentCount).toBe(1);
      expect(att.approvedLeaveCount).toBe(7);
    });
  });

  describe("CompensationOverview Entity", () => {
    it("models authorized view with distinct wage bases and comparable monthly baseline", () => {
      const comp = new CompensationOverview({
        isRestricted: false,
        monthlyHeadcount: 85,
        dailyHeadcount: 12,
        hourlyHeadcount: 5,
        unassignedHeadcount: 3,
        totalMonthlyComparableBaseRate: 2150000,
        currency: "EGP",
      });

      expect(comp.isRestricted).toBe(false);
      expect(comp.monthlyHeadcount).toBe(85);
      expect(comp.dailyHeadcount).toBe(12);
      expect(comp.hourlyHeadcount).toBe(5);
      expect(comp.unassignedHeadcount).toBe(3);
      expect(comp.totalMonthlyComparableBaseRate).toBe(2150000);
      expect(comp.currency).toBe("EGP");
    });

    it("models confidential restricted view with null amounts and counts", () => {
      const restricted = new CompensationOverview({
        isRestricted: true,
        monthlyHeadcount: null,
        dailyHeadcount: null,
        hourlyHeadcount: null,
        unassignedHeadcount: null,
        totalMonthlyComparableBaseRate: null,
        currency: "EGP",
      });

      expect(restricted.isRestricted).toBe(true);
      expect(restricted.monthlyHeadcount).toBeNull();
      expect(restricted.dailyHeadcount).toBeNull();
      expect(restricted.hourlyHeadcount).toBeNull();
      expect(restricted.totalMonthlyComparableBaseRate).toBeNull();
    });
  });

  describe("Endpoints Contract Compliance", () => {
    it("generates correct lowercase kebab-case paths for overview and operational reports", () => {
      expect(HRMS_OVERVIEW_ENDPOINTS.OVERVIEW()).toBe("/v1/hrms-overview");
      expect(HRMS_OVERVIEW_ENDPOINTS.OVERVIEW("2026-06-01", "b-99")).toBe(
        "/v1/hrms-overview?asOfDate=2026-06-01&branchId=b-99",
      );
      expect(
        HRMS_OVERVIEW_ENDPOINTS.WORKFORCE_CENSUS(1, 15, "farouk", "b-99", undefined, "Active"),
      ).toBe(
        "/v1/hrms-reports/workforce-census?page=1&pageSize=15&search=farouk&branchId=b-99&status=Active",
      );
      expect(HRMS_OVERVIEW_ENDPOINTS.EXPIRING_CONTRACTS(1, 20, 60, "b-99")).toBe(
        "/v1/hrms-reports/expiring-contracts?page=1&pageSize=20&daysAhead=60&branchId=b-99",
      );
    });
  });

  describe("Bilingual Locale Parity", () => {
    it("ensures all English overview keys have matching Arabic translations", () => {
      const enKeys = Object.keys(overviewEn.hrms.overview).sort();
      const arKeys = Object.keys(overviewAr.hrms.overview).sort();

      expect(arKeys).toEqual(enKeys);
      for (const key of enKeys) {
        const enVal = (overviewEn.hrms.overview as Record<string, string>)[key];
        const arVal = (overviewAr.hrms.overview as Record<string, string>)[key];
        expect(enVal).toBeTruthy();
        expect(arVal).toBeTruthy();
      }
    });
  });
});
