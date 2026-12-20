import { expect, it } from "vitest";
import { seasonMetricsFor } from "./seasonMetrics";
const offering = {
  seasonId: "a",
  branchId: "one",
  programId: "football",
  nameEn: "A",
  nameAr: "A",
  maxCapacity: 3,
  enrolledCount: 2,
  status: "Active",
};
const enrollment = { athleteId: "p", offeringId: "one", billingStatus: "Paid", status: "Active" };
const data = {
  offerings: [
    { ...offering, id: "one" },
    { ...offering, id: "two" },
    { ...offering, id: "three", seasonId: "b" },
  ],
  groups: [
    {
      id: "team",
      offeringId: "one",
      nameEn: "Team",
      nameAr: "Team",
      headCoachId: "coach",
      maxCapacity: 1,
    },
  ],
  enrollments: [
    { ...enrollment, id: "1" },
    { ...enrollment, id: "2", offeringId: "two" },
    { ...enrollment, id: "3", status: "Cancelled" },
    { ...enrollment, id: "4", offeringId: "three" },
  ],
  sessions: [
    { id: "1", groupId: "team", locationNameAr: "Gym" },
    { id: "2", offeringId: "two" },
    { id: "3", offeringId: "three" },
  ],
};
it("counts distinct programs, active enrollments and sessions linked by group or offering", () => {
  expect(seasonMetricsFor({ id: "a" }, data, 2)).toMatchObject({
    programsWithSeasonOffering: 1,
    programsRate: 50,
    totalSeasonEnrolled: 2,
    capacityRate: 100,
    sessionsRate: 50,
    totalSeasonSessions: 2,
    groupsRate: 100,
  });
});
it("keeps empty season ratios finite and ignores stale data without a selection", () => {
  expect(seasonMetricsFor(null, data, 2)).toMatchObject({
    seasonOfferings: [],
    seasonActiveEnrollments: [],
    totalPrograms: 0,
  });
  expect(seasonMetricsFor({ id: "empty" }, data, 0)).toMatchObject({
    capacityRate: 0,
    programsRate: 0,
    groupsRate: 0,
    sessionsRate: 0,
  });
});
