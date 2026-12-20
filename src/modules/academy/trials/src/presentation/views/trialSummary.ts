import type { AcademyTrial } from "../../domain/entities/AcademyTrial";

export function summarizeTrials(rows: readonly Pick<AcademyTrial, "status">[]) {
  let pendingCount = 0,
    scheduledCount = 0,
    decisionPendingCount = 0,
    decidedCount = 0,
    acceptedCount = 0;
  for (const { status } of rows) {
    switch (status) {
      case "Requested":
        pendingCount++;
        break;
      case "Scheduled":
        scheduledCount++;
        break;
      case "Evaluated":
      case "Attended":
        decisionPendingCount++;
        break;
      case "Accepted":
        acceptedCount++;
        decidedCount++;
        break;
      case "Rejected":
      case "Waitlisted":
        decidedCount++;
        break;
    }
  }
  const completedTrialsCount = decisionPendingCount + acceptedCount;
  const totalTrialsCount = rows.length;
  const inProgressTrialsCount = scheduledCount;
  const conversionRate =
    decidedCount > 0 ? `${Math.round((acceptedCount / decidedCount) * 100)}%` : "0%";
  const progressPercent =
    totalTrialsCount > 0 ? Math.round((completedTrialsCount / totalTrialsCount) * 100) : 0;

  const circumference = 251.3;
  const completedDash =
    totalTrialsCount > 0 ? (completedTrialsCount / totalTrialsCount) * circumference : 0;
  const inProgressDash =
    totalTrialsCount > 0 ? (inProgressTrialsCount / totalTrialsCount) * circumference : 0;

  return {
    pendingCount,
    scheduledCount,
    decisionPendingCount,
    decidedCount,
    acceptedCount,
    conversionRate,
    completedTrialsCount,
    totalTrialsCount,
    progressPercent,
    completedDash,
    inProgressDash,
    circumference,
  };
}
