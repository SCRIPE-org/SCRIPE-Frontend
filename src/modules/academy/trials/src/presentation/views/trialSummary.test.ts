import { it, expect } from "vitest";
import { summarizeTrials } from "./trialSummary";
it("keeps the queue, completed sessions and admission denominators distinct", () => {
  const statuses = [
    "Requested",
    "Scheduled",
    "Attended",
    "Evaluated",
    "Accepted",
    "Rejected",
    "Waitlisted",
    "Cancelled",
  ] as const;
  expect(summarizeTrials(statuses.map((status) => ({ status })))).toMatchObject({
    pendingCount: 1,
    scheduledCount: 1,
    decisionPendingCount: 2,
    decidedCount: 3,
    acceptedCount: 1,
    conversionRate: "33%",
    totalTrialsCount: 8,
    completedTrialsCount: 3,
    progressPercent: 38,
  });
  expect(summarizeTrials([])).toMatchObject({
    conversionRate: "0%",
    progressPercent: 0,
    completedDash: 0,
    inProgressDash: 0,
  });
});
