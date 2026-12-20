import { Activity, Award, Calendar, CheckCircle2, Clock, Hourglass, X } from "lucide-react";
import { Badge } from "@core/ui/badge";

export function getAthleteInitials(
  firstNameEn?: string | null,
  firstNameAr?: string | null,
): string {
  const name = (firstNameEn || firstNameAr || "").trim();
  if (!name) return "TR";
  const parts = name.split(/\s+/);
  return ((parts[0]?.[0] ?? "") + (parts[1]?.[0] ?? "")).toUpperCase() || "TR";
}

export function TrialStatusBadge({ status, t }: { status: string; t: (key: string) => string }) {
  switch (status) {
    case "Evaluated":
      return (
        <Badge variant="info" className="gap-1">
          <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
          <span>{t("academyTrials.statusEvaluated")}</span>
        </Badge>
      );
    case "Scheduled":
      return (
        <Badge variant="info" className="gap-1">
          <Calendar className="h-3 w-3" aria-hidden="true" />
          <span>{t("academyTrials.statusScheduled")}</span>
        </Badge>
      );
    case "Requested":
      return (
        <Badge variant="outline" className="gap-1">
          <Clock className="h-3 w-3" aria-hidden="true" />
          <span>{t("academyTrials.statusRequested")}</span>
        </Badge>
      );
    case "Attended":
      return (
        <Badge variant="warning" className="gap-1">
          <Activity className="h-3 w-3" aria-hidden="true" />
          <span>{t("academyTrials.statusAttended")}</span>
        </Badge>
      );
    case "Accepted":
      return (
        <Badge variant="success" className="gap-1">
          <Award className="h-3 w-3" aria-hidden="true" />
          <span>{t("academyTrials.statusAccepted")}</span>
        </Badge>
      );
    case "Waitlisted":
      return (
        <Badge variant="warning" className="gap-1">
          <Hourglass className="h-3 w-3" aria-hidden="true" />
          <span>{t("academyTrials.statusWaitlisted")}</span>
        </Badge>
      );
    case "Rejected":
      return (
        <Badge variant="destructive" className="gap-1">
          <X className="h-3 w-3" aria-hidden="true" />
          <span>{t("academyTrials.statusRejected")}</span>
        </Badge>
      );
    case "Cancelled":
      return <Badge variant="secondary">{t("academyTrials.statusCancelled")}</Badge>;
    default:
      return <Badge variant="outline">{status}</Badge>;
  }
}
