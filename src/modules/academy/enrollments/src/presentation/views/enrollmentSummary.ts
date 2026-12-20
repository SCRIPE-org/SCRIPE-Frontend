import type { AcademyEnrollment, EnrollmentStatus } from "../../domain/entities/AcademyEnrollment";

export function summarizeEnrollments(
  rows: readonly Pick<AcademyEnrollment, "athleteId" | "status" | "billingStatus">[],
) {
  const all = new Set<string>(),
    active = new Set<string>();
  const counts = new Map<EnrollmentStatus, number>();
  let pendingPayment = 0;
  for (const { athleteId, status, billingStatus } of rows) {
    all.add(athleteId);
    if (status === "Active") active.add(athleteId);
    if (status === "PendingFinance" || billingStatus === "Overdue") pendingPayment++;
    counts.set(status, (counts.get(status) ?? 0) + 1);
  }
  const count = (status: EnrollmentStatus) => counts.get(status) ?? 0;
  return {
    activeDistinct: active.size,
    distinctTotal: all.size,
    pendingPayment,
    pendingReview: count("Draft") + count("Review"),
    pausedTransferred: count("Paused") + count("Transferred"),
    withdrawnCompleted: count("Withdrawn") + count("Completed"),
    count,
  };
}
