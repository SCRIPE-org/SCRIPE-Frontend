"use client";

import React from "react";
import {
  CalendarClock,
  CheckSquare,
  MapPin,
  Plus,
  RefreshCw,
  User,
  XCircle,
} from "lucide-react";
import { Button } from "@core/ui/button";
import { Card } from "@core/ui/card";
import { Badge } from "@core/ui/badge";
import { useI18n } from "@core/providers/i18n-provider";
import type { CandidateInterview } from "../../domain/entities/Candidate";
import {
  InterviewRecommendationBadge,
  InterviewStatusBadge,
} from "./CandidateStatusBadges";

interface CandidateInterviewsTabProps {
  interviews: CandidateInterview[];
  canSchedule: boolean;
  canManageInterviews: boolean;
  onSchedule: () => void;
  onReschedule: (interview: CandidateInterview) => void;
  onCancel: (interview: CandidateInterview) => void;
  onEvaluate: (interview: CandidateInterview) => void;
}

export function CandidateInterviewsTab({
  interviews,
  canSchedule,
  canManageInterviews,
  onSchedule,
  onReschedule,
  onCancel,
  onEvaluate,
}: CandidateInterviewsTabProps) {
  const { t, language } = useI18n();
  const locale = language === "ar" ? "ar-EG" : "en-GB";

  const formatDateTime = (iso?: string | null) => {
    if (!iso) return "—";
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
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-nx-ink">
            {t("recruitment.profile.interviews.title")}
          </h2>
          <p className="text-xs text-nx-ink-3">
            {t("recruitment.profile.interviews.subtitle")}
          </p>
        </div>

        {canManageInterviews && canSchedule && (
          <Button
            onClick={onSchedule}
            className="bg-primary text-nx-on-fill hover:bg-primary/90 font-medium gap-2 shrink-0"
          >
            <Plus className="h-4 w-4" />
            {t("recruitment.profile.interviews.scheduleButton")}
          </Button>
        )}
      </div>

      {interviews.length === 0 ? (
        <Card className="border-nx-line bg-nx-surface p-10 text-center text-nx-ink">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-nx-line bg-nx-raised text-nx-ink-3">
            <CalendarClock className="h-6 w-6" />
          </div>
          <h3 className="mt-3 text-base font-semibold text-nx-ink">
            {t("recruitment.profile.interviews.emptyTitle")}
          </h3>
          <p className="mt-1 text-sm text-nx-ink-3">
            {t("recruitment.profile.interviews.emptyDesc")}
          </p>
        </Card>
      ) : (
        <div className="space-y-3">
          {interviews.map((interview) => {
            const duration = interview.durationMinutes;
            return (
              <Card
                key={interview.id}
                className="border-nx-line bg-nx-surface p-5 text-nx-ink hover:border-nx-line-hi transition-colors"
              >
                <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4">
                  <div className="space-y-3 flex-1 min-w-0">
                    <div className="flex items-center flex-wrap gap-2">
                      <Badge className="border-nx-line bg-nx-raised text-nx-ink font-mono">
                        {t("recruitment.badges.roundLabel", {
                          round: String(interview.roundNumber),
                        })}
                      </Badge>
                      <span className="font-semibold text-nx-ink">
                        {t(
                          `recruitment.interviewType.${interview.interviewType}`,
                          interview.interviewType
                        )}
                      </span>
                      <InterviewStatusBadge status={interview.status} />
                      {interview.recommendation && (
                        <InterviewRecommendationBadge
                          recommendation={interview.recommendation}
                        />
                      )}
                      {interview.score !== null && (
                        <Badge className="border-primary/20 bg-primary/10 text-primary font-mono">
                          {t("recruitment.profile.interviews.scoreLabel")}:{" "}
                          {interview.score}/100
                        </Badge>
                      )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs text-nx-ink-2">
                      <div className="flex items-center gap-2">
                        <CalendarClock className="h-4 w-4 text-nx-ink-3 shrink-0" />
                        <div>
                          <span dir="ltr">{formatDateTime(interview.scheduledStartAt)}</span>
                          {duration !== null && (
                            <span className="text-nx-ink-3 ms-1.5">
                              ({t("recruitment.profile.interviews.duration", {
                                minutes: String(duration),
                              })})
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <User className="h-4 w-4 text-nx-ink-3 shrink-0" />
                        <span className="truncate">
                          {interview.interviewerName || t("recruitment.unassigned")}
                        </span>
                      </div>

                      <div className="flex items-center gap-2">
                        <MapPin className="h-4 w-4 text-nx-ink-3 shrink-0" />
                        <span className="truncate" dir="auto">
                          {interview.locationOrLink || "—"}
                        </span>
                      </div>
                    </div>

                    {(interview.evaluationSummary ||
                      interview.notes ||
                      interview.rescheduleReason ||
                      interview.cancellationReason) && (
                      <div className="rounded-lg border border-nx-line bg-nx-raised/40 p-3 space-y-1.5 text-xs">
                        {interview.evaluationSummary && (
                          <p className="text-nx-ink">
                            <span className="font-semibold text-nx-ink-2">
                              {t("recruitment.profile.interviews.evaluationSummary")}:{" "}
                            </span>
                            {interview.evaluationSummary}
                          </p>
                        )}
                        {interview.notes && (
                          <p className="text-nx-ink-2">
                            <span className="font-semibold text-nx-ink-3">
                              {t("recruitment.profile.interviews.notesLabel")}:{" "}
                            </span>
                            {interview.notes}
                          </p>
                        )}
                        {interview.rescheduleReason && (
                          <p className="text-warning">
                            <span className="font-semibold">
                              {t("recruitment.profile.interviews.rescheduleReason")}:{" "}
                            </span>
                            {interview.rescheduleReason}
                          </p>
                        )}
                        {interview.cancellationReason && (
                          <p className="text-destructive">
                            <span className="font-semibold">
                              {t("recruitment.profile.interviews.cancelReason")}:{" "}
                            </span>
                            {interview.cancellationReason}
                          </p>
                        )}
                      </div>
                    )}
                  </div>

                  {canManageInterviews && interview.canModify && (
                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => onEvaluate(interview)}
                        className="border-nx-line text-nx-ink hover:border-nx-line-hi gap-1.5"
                      >
                        <CheckSquare className="h-3.5 w-3.5 text-primary" />
                        {t("recruitment.profile.interviews.evaluate")}
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => onReschedule(interview)}
                        className="border-nx-line text-nx-ink hover:border-nx-line-hi gap-1.5"
                      >
                        <RefreshCw className="h-3.5 w-3.5" />
                        {t("recruitment.profile.interviews.reschedule")}
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => onCancel(interview)}
                        className="border-destructive/30 text-destructive hover:bg-destructive/10 gap-1.5"
                      >
                        <XCircle className="h-3.5 w-3.5" />
                        {t("recruitment.profile.interviews.cancel")}
                      </Button>
                    </div>
                  )}
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
