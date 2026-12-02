"use client";

import React from "react";
import { Badge } from "@core/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@core/ui/card";
import type { SessionAttendanceMetrics } from "../../domain/entities/AcademyAnalytics";

interface SessionMetricsCardProps {
  sessionMetrics?: SessionAttendanceMetrics;
  t: (key: string, options?: Record<string, string | number>) => string;
}

export function SessionMetricsCard({ sessionMetrics, t }: SessionMetricsCardProps) {
  const attendanceRate = sessionMetrics?.attendanceRatePercent;
  const workloadHours = sessionMetrics?.coachSessionWorkloadHours;
  const utilizationRate = sessionMetrics?.sessionUtilizationRatePercent;
  const scheduled = sessionMetrics?.totalScheduledSessions ?? 0;
  const completed = sessionMetrics?.totalCompletedSessions ?? 0;

  return (
    <Card className="border-nx-line bg-nx-surface">
      <CardHeader className="flex flex-col gap-2 border-b border-nx-line p-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <CardTitle className="text-sm font-semibold text-nx-ink">
            {t("academy.reports.sessionMetrics.title")}
          </CardTitle>
          <p className="mt-0.5 text-xs text-nx-ink-2">
            {t("academy.reports.sessionMetrics.description")}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant="neutral">
            {t("academy.reports.sessionMetrics.scheduledCount", { count: scheduled })}
          </Badge>
          <Badge variant="accent">
            {t("academy.reports.sessionMetrics.completedCount", { count: completed })}
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="grid grid-cols-1 gap-3 p-4 sm:grid-cols-3">
        <div className="rounded-nx-md border border-nx-line bg-nx-raised p-3">
          <span className="block text-xs text-nx-ink-3">
            {t("academy.reports.sessionMetrics.attendanceRate")}
          </span>
          <span className="mt-1 block font-mono text-lg font-bold text-nx-ink tabular-nums">
            {attendanceRate !== null && attendanceRate !== undefined
              ? `${attendanceRate.toFixed(1)}%`
              : t("academy.reports.sessionMetrics.pendingValue")}
          </span>
        </div>

        <div className="rounded-nx-md border border-nx-line bg-nx-raised p-3">
          <span className="block text-xs text-nx-ink-3">
            {t("academy.reports.sessionMetrics.coachWorkload")}
          </span>
          <span className="mt-1 block font-mono text-lg font-bold text-nx-ink tabular-nums">
            {workloadHours !== null && workloadHours !== undefined
              ? t("academy.reports.sessionMetrics.hoursUnit", {
                  hours: workloadHours.toFixed(1),
                })
              : t("academy.reports.sessionMetrics.pendingValue")}
          </span>
        </div>

        <div className="rounded-nx-md border border-nx-line bg-nx-raised p-3">
          <span className="block text-xs text-nx-ink-3">
            {t("academy.reports.sessionMetrics.sessionUtilization")}
          </span>
          <span className="mt-1 block font-mono text-lg font-bold text-nx-ink tabular-nums">
            {utilizationRate !== null && utilizationRate !== undefined
              ? `${utilizationRate.toFixed(1)}%`
              : t("academy.reports.sessionMetrics.pendingValue")}
          </span>
        </div>
      </CardContent>
    </Card>
  );
}
