import { type CellStatusDotTone } from "@core/crud";
import type { EnrollmentStatus } from "../../domain/entities/AcademyEnrollment";

export const enrollmentStatusTones: Record<EnrollmentStatus, CellStatusDotTone> = {
  Active: "success",
  Draft: "neutral",
  Review: "info",
  PendingFinance: "warning",
  Paused: "neutral",
  Transferred: "info",
  Completed: "success",
  Cancelled: "danger",
  Withdrawn: "danger",
};

export function getStatusLabelKey(status: EnrollmentStatus): string {
  switch (status) {
    case "Active":
      return "academyEnrollments.statusActive";
    case "Draft":
      return "academyEnrollments.statusDraft";
    case "Review":
      return "academyEnrollments.statusReview";
    case "PendingFinance":
      return "academyEnrollments.statusPendingFinance";
    case "Paused":
      return "academyEnrollments.statusPaused";
    case "Transferred":
      return "academyEnrollments.statusTransferred";
    case "Completed":
      return "academyEnrollments.statusCompleted";
    case "Withdrawn":
      return "academyEnrollments.statusWithdrawn";
    case "Cancelled":
      return "academyEnrollments.statusCancelled";
    default:
      return "academyEnrollments.statusDraft";
  }
}
