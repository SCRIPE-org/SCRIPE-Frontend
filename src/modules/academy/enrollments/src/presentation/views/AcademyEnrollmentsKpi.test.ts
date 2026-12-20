import { summarizeEnrollments } from "./enrollmentSummary";
import { describe, it, expect } from "vitest";

describe("Academy Enrollments KPI Deduplication (DEF-008)", () => {
  it("counts distinct athletes for active enrollments when one athlete has multiple active enrollments", () => {
    const enrollments = [
      { id: "e1", athleteId: "ath-1", status: "Active", billingStatus: "Overdue" },
      { id: "e2", athleteId: "ath-1", status: "Active", billingStatus: "Paid" }, // same athlete, different offering
      { id: "e3", athleteId: "ath-2", status: "Active", billingStatus: "Overdue" },
      { id: "e4", athleteId: "ath-3", status: "Withdrawn", billingStatus: "Overdue" }, // withdrawn
      { id: "e5", athleteId: "ath-4", status: "PendingFinance", billingStatus: "Overdue" }, // not active
    ] as const;

    const result = summarizeEnrollments(enrollments);
    expect(result.count("Active")).toBe(3);
    expect(result.activeDistinct).toBe(2);
    expect(result.distinctTotal).toBe(4);
    expect(result.pendingPayment).toBe(4);
    expect(result.withdrawnCompleted).toBe(1);
    expect(result.count("Paused")).toBe(0);
  });
});
