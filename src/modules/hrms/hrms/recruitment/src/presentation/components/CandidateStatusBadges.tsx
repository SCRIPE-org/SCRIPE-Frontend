"use client";

import React from "react";
import { Badge } from "@core/ui/badge";
import { useI18n } from "@core/providers/i18n-provider";

export function CandidateStatusBadge({ status }: { status: string }) {
  const { t } = useI18n();
  const label = t(`recruitment.status.${status}`, status);

  switch (status) {
    case "New":
      return (
        <Badge className="border-info/20 bg-info/10 text-info">
          {label}
        </Badge>
      );
    case "Screening":
      return (
        <Badge className="border-primary/20 bg-primary/10 text-primary">
          {label}
        </Badge>
      );
    case "InterviewScheduled":
      return (
        <Badge className="border-warning/20 bg-warning/10 text-warning">
          {label}
        </Badge>
      );
    case "Interviewed":
      return (
        <Badge className="border-info/20 bg-info/10 text-info">
          {label}
        </Badge>
      );
    case "Accepted":
      return (
        <Badge className="border-success/20 bg-success/10 text-success">
          {label}
        </Badge>
      );
    case "Rejected":
      return (
        <Badge className="border-destructive/20 bg-destructive/10 text-destructive">
          {label}
        </Badge>
      );
    case "Withdrawn":
    default:
      return (
        <Badge className="border-nx-line bg-nx-raised text-nx-ink-3">
          {label}
        </Badge>
      );
  }
}

export function InterviewStatusBadge({ status }: { status: string }) {
  const { t } = useI18n();
  const label = t(`recruitment.interviewStatus.${status}`, status);

  switch (status) {
    case "Scheduled":
      return (
        <Badge className="border-info/20 bg-info/10 text-info">
          {label}
        </Badge>
      );
    case "Rescheduled":
      return (
        <Badge className="border-warning/20 bg-warning/10 text-warning">
          {label}
        </Badge>
      );
    case "Completed":
      return (
        <Badge className="border-success/20 bg-success/10 text-success">
          {label}
        </Badge>
      );
    case "Cancelled":
    default:
      return (
        <Badge className="border-destructive/20 bg-destructive/10 text-destructive">
          {label}
        </Badge>
      );
  }
}

export function InterviewRecommendationBadge({
  recommendation,
}: {
  recommendation: string;
}) {
  const { t } = useI18n();
  const label = t(`recruitment.recommendation.${recommendation}`, recommendation);

  switch (recommendation) {
    case "StrongHire":
    case "Hire":
      return (
        <Badge className="border-success/20 bg-success/10 text-success">
          {label}
        </Badge>
      );
    case "Hold":
    case "Neutral":
      return (
        <Badge className="border-warning/20 bg-warning/10 text-warning">
          {label}
        </Badge>
      );
    case "NoHire":
    case "StrongNoHire":
      return (
        <Badge className="border-destructive/20 bg-destructive/10 text-destructive">
          {label}
        </Badge>
      );
    case "Pending":
    default:
      return (
        <Badge className="border-nx-line bg-nx-raised text-nx-ink-2">
          {label}
        </Badge>
      );
  }
}
