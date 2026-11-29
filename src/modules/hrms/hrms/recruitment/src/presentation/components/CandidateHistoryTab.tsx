"use client";

import React from "react";
import { History } from "lucide-react";
import { Card } from "@core/ui/card";
import { Badge } from "@core/ui/badge";
import { useI18n } from "@core/providers/i18n-provider";
import type { CandidateActivity } from "../../domain/entities/Candidate";

interface CandidateHistoryTabProps {
  activities: CandidateActivity[];
}

function formatUtcTimestamp(raw: string, locale: string): string {
  const isoCandidate = raw.includes("T") ? raw : raw.replace(" ", "T");
  const date = new Date(isoCandidate);
  if (Number.isNaN(date.getTime())) return raw;
  return date.toLocaleString(locale, {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function formatLifecycleStatus(rawStatus: string, language: string): string {
  const normalized = rawStatus.trim().toLowerCase();
  if (language === "ar") {
    if (normalized === "active") return "نشط";
    if (normalized === "pendingstart" || normalized === "pending start") return "بانتظار المباشرة";
    if (normalized === "inactive") return "غير نشط";
    if (normalized === "terminated") return "منتهي الخدمة";
    if (normalized === "ended") return "منتهي";
  } else {
    if (normalized === "pendingstart") return "Pending Start";
  }
  return rawStatus;
}

export function formatCandidateActivityDescription(
  act: CandidateActivity,
  t: (key: string, fallbackOrParams?: string | Record<string, string>, params?: Record<string, string>) => string,
  language: string
): string | null {
  const desc = act.description?.trim();
  if (!desc) return null;
  const locale = language === "ar" ? "ar-EG" : "en-GB";

  // 1. Candidate created
  const createdMatch = desc.match(/^Candidate\s+(.+?)\s+\(([^)]+)\)\s+added to recruitment pipeline\.$/i);
  if (createdMatch) {
    return t("recruitment.profile.history.createdDesc", {
      name: createdMatch[1],
      code: createdMatch[2],
    });
  }

  // 2. Profile updated
  const updatedMatch = desc.match(/^Candidate profile updated for\s+(.+?)\.?$/i);
  if (updatedMatch) {
    return t("recruitment.profile.history.profileUpdatedDesc", {
      name: updatedMatch[1],
    });
  }

  // 3. Document uploaded / removed
  const docUploadedMatch = desc.match(/^Uploaded\s+([A-Za-z]+)\s+document\s+'(.+?)'\.$/i);
  if (docUploadedMatch) {
    return t("recruitment.profile.history.documentUploadedDesc", {
      docType: t(`recruitment.documentType.${docUploadedMatch[1]}`, docUploadedMatch[1]),
      title: docUploadedMatch[2],
    });
  }

  const docDeletedMatch = desc.match(/^Removed\s+([A-Za-z]+)\s+document\s+'(.+?)'\.$/i);
  if (docDeletedMatch) {
    return t("recruitment.profile.history.documentDeletedDesc", {
      docType: t(`recruitment.documentType.${docDeletedMatch[1]}`, docDeletedMatch[1]),
      title: docDeletedMatch[2],
    });
  }

  // 4. Status changed / FinalDecision
  const statusChangedMatch = desc.match(/^Status changed from\s+([A-Za-z]+)\s+to\s+([A-Za-z]+)\.$/i);
  if (statusChangedMatch) {
    return t("recruitment.profile.history.statusChangedDesc", {
      from: t(`recruitment.status.${statusChangedMatch[1]}`, statusChangedMatch[1]),
      to: t(`recruitment.status.${statusChangedMatch[2]}`, statusChangedMatch[2]),
    });
  }

  // 5. Interview scheduled
  const scheduledMatch = desc.match(/^(?:Interview\s+)?Round\s+#?(\d+)\s+\(([^)]+)\)\s+(?:interview\s+)?scheduled\s+with\s+(.+?)\.$/i);
  if (scheduledMatch) {
    return t("recruitment.profile.history.interviewScheduledDesc", {
      round: scheduledMatch[1],
      interviewType: t(`recruitment.interviewType.${scheduledMatch[2]}`, scheduledMatch[2]),
      interviewer: scheduledMatch[3],
    });
  }

  // 6. Interview rescheduled
  const rescheduledMatch = desc.match(
    /^(?:Interview\s+)?Round\s+#?(\d+)\s+\(([^)]+)\)\s+rescheduled from\s+(.+?)\s+to\s+(.+?)\.$/i
  );
  if (rescheduledMatch) {
    return t("recruitment.profile.history.interviewRescheduledDesc", {
      round: rescheduledMatch[1],
      interviewType: t(`recruitment.interviewType.${rescheduledMatch[2]}`, rescheduledMatch[2]),
      from: formatUtcTimestamp(rescheduledMatch[3], locale),
      to: formatUtcTimestamp(rescheduledMatch[4], locale),
    });
  }

  // 7. Interview cancelled
  const cancelledMatch = desc.match(/^(?:Interview\s+)?Round\s+#?(\d+)\s+\(([^)]+)\)\s+(?:interview\s+)?cancelled\.$/i);
  if (cancelledMatch) {
    return t("recruitment.profile.history.interviewCancelledDesc", {
      round: cancelledMatch[1],
      interviewType: t(`recruitment.interviewType.${cancelledMatch[2]}`, cancelledMatch[2]),
    });
  }

  // 8. Interview evaluated
  const evaluatedMatch = desc.match(
    /^(?:Interview\s+)?Round\s+#?(\d+)\s+\(([^)]+)\)\s+evaluated:\s+([A-Za-z]+)\s+\(Score:\s*(\d+)\/100\)\.$/i
  );
  if (evaluatedMatch) {
    return t("recruitment.profile.history.interviewEvaluatedDesc", {
      round: evaluatedMatch[1],
      interviewType: t(`recruitment.interviewType.${evaluatedMatch[2]}`, evaluatedMatch[2]),
      recommendation: t(`recruitment.recommendation.${evaluatedMatch[3]}`, evaluatedMatch[3]),
      score: evaluatedMatch[4],
    });
  }

  // 9. Converted to employee
  const convertedMatch = desc.match(
    /^Converted to employee\s+([^\s]+)\s+\(Hire Date:\s*([^,]+),\s*Status:\s*([^)]+)\)\.$/i
  );
  if (convertedMatch) {
    return t("recruitment.profile.history.convertedDesc", {
      code: convertedMatch[1],
      hireDate: convertedMatch[2],
      status: formatLifecycleStatus(convertedMatch[3], language),
    });
  }

  return desc;
}

export function CandidateHistoryTab({ activities }: CandidateHistoryTabProps) {
  const { t, language } = useI18n();
  const locale = language === "ar" ? "ar-EG" : "en-GB";

  const formatTimestamp = (iso: string) => {
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) return iso;
    return date.toLocaleString(locale, {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-lg font-semibold text-nx-ink">
          {t("recruitment.profile.history.title")}
        </h2>
        <p className="text-xs text-nx-ink-3">
          {t("recruitment.profile.history.subtitle")}
        </p>
      </div>

      {activities.length === 0 ? (
        <Card className="border-nx-line bg-nx-surface p-10 text-center text-nx-ink">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-nx-line bg-nx-raised text-nx-ink-3">
            <History className="h-6 w-6" />
          </div>
          <h3 className="mt-3 text-base font-semibold text-nx-ink">
            {t("recruitment.profile.history.emptyTitle")}
          </h3>
          <p className="mt-1 text-sm text-nx-ink-3">
            {t("recruitment.profile.history.emptyDesc")}
          </p>
        </Card>
      ) : (
        <Card className="border-nx-line bg-nx-surface p-5 text-nx-ink">
          <div className="divide-y divide-nx-line">
            {activities.map((act) => {
              const localizedDesc = formatCandidateActivityDescription(act, t as never, language);
              const hasRealStatusTransition =
                Boolean(act.previousStatus) &&
                Boolean(act.newStatus) &&
                act.previousStatus !== act.newStatus;

              return (
                <div
                  key={act.id}
                  className="py-3.5 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center flex-wrap gap-2">
                      <Badge className="border-nx-line bg-nx-raised text-nx-ink">
                        {t(`recruitment.activityType.${act.activityType}`, act.activityType)}
                      </Badge>
                      {hasRealStatusTransition && (
                        <span className="text-xs font-medium text-primary">
                          {t("recruitment.profile.history.statusTransition", {
                            from: t(`recruitment.status.${act.previousStatus}`, act.previousStatus!),
                            to: t(`recruitment.status.${act.newStatus}`, act.newStatus!),
                          })}
                        </span>
                      )}
                    </div>
                    {localizedDesc && (
                      <p className="text-sm text-nx-ink-2" dir="auto">
                        {localizedDesc}
                      </p>
                    )}
                    {(act.reason || act.notes) && (
                      <p className="text-xs text-nx-ink-3" dir="auto">
                        {[act.reason, act.notes].filter(Boolean).join(" — ")}
                      </p>
                    )}
                  </div>

                  <div className="text-xs text-nx-ink-3 shrink-0 sm:text-right rtl:sm:text-left">
                    <div dir="ltr">{formatTimestamp(act.createdAt)}</div>
                    {act.actorName && (
                      <div className="mt-0.5">
                        {t("recruitment.profile.history.byActor", {
                          actor: act.actorName,
                        })}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </Card>
      )}
    </div>
  );
}
