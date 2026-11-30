"use client";

import React from "react";
import { Card, CardContent } from "@core/ui/card";
import type { AcademyOperationalMetrics } from "../../domain/entities/AcademyAnalytics";
import { Activity, CheckCircle, Filter, Layers, Trophy, Users } from "lucide-react";

interface AnalyticsKpiCardsProps {
  metrics: AcademyOperationalMetrics | null;
  t: (key: string, options?: Record<string, string | number>) => string;
}

export function AnalyticsKpiCards({ metrics, t }: AnalyticsKpiCardsProps) {
  const cards = [
    {
      key: "registered",
      label: t("academy.reports.kpi.registeredAthletes"),
      detail: metrics
        ? `${metrics.uniqueAthletesWithEnrollments} ${t("academy.reports.kpi.withEnrollments")}`
        : "",
      value: metrics?.totalRegisteredAthletes,
      icon: Users,
    },
    {
      key: "active",
      label: t("academy.reports.kpi.activeEnrollments"),
      detail: t("academy.reports.kpi.activeEnrollmentsSub"),
      value: metrics?.activeEnrollmentsCount,
      icon: CheckCircle,
    },
    {
      key: "unique",
      label: t("academy.reports.kpi.uniqueAthletes"),
      detail: t("academy.reports.kpi.uniqueAthletesSub"),
      value: metrics?.totalUniqueAthletes,
      icon: Activity,
    },
    {
      key: "multi-sport",
      label: t("academy.reports.kpi.multiSport"),
      detail: t("academy.reports.kpi.multiSportSub"),
      value: metrics?.multiSportAthletesCount,
      icon: Trophy,
    },
    {
      key: "capacity",
      label: t("academy.reports.kpi.groupCapacity"),
      detail: t("academy.reports.kpi.groupCapacitySub"),
      value: metrics
        ? `${metrics.groupCapacityUtilization.averageFillRatePercent.toFixed(1)}%`
        : undefined,
      icon: Layers,
    },
    {
      key: "trials",
      label: t("academy.reports.kpi.trialConversion"),
      detail: t("academy.reports.kpi.trialConversionSub"),
      value: metrics
        ? `${metrics.trialFunnel.conversionRatePercent.toFixed(1)}%`
        : undefined,
      icon: Filter,
    },
  ];

  return (
    <div className="grid grid-cols-2 gap-3.5 md:grid-cols-3 xl:grid-cols-6">
      {cards.map(({ key, label, detail, value, icon: Icon }) => (
        <Card
          key={key}
          className="flex flex-col justify-between border-nx-line bg-nx-surface p-4 hover:border-nx-line-hi"
        >
          <CardContent className="p-0">
            <div className="flex items-center justify-between">
              <div className="flex h-9 w-9 items-center justify-center rounded-nx-lg border border-nx-line bg-nx-raised text-nx-accent">
                <Icon className="h-4 w-4" aria-hidden="true" />
              </div>
            </div>
            <div className="mt-3">
              <div className="text-xs font-medium text-nx-ink-3">
                {label}
              </div>
              <div className="mt-0.5 font-mono text-2xl font-bold text-nx-ink tabular-nums">
                {value ?? "—"}
              </div>
              <div className="mt-1 min-h-4 text-xs font-medium text-nx-ink-3">
                {value === undefined ? "" : detail}
              </div>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
