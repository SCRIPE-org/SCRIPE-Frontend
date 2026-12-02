"use client";

import React from "react";
import { Card, CardContent } from "@core/ui/card";
import type { TrialFunnelMetric } from "../../domain/entities/AcademyAnalytics";

interface TrialFunnelCardProps {
  funnel?: TrialFunnelMetric;
  t: (key: string, options?: Record<string, string | number>) => string;
}

export function TrialFunnelCard({ funnel, t }: TrialFunnelCardProps) {
  const total = funnel?.totalTrials ?? 0;
  const requested = funnel?.requestedCount ?? 0;
  const scheduled = funnel?.scheduledCount ?? 0;
  const completed = funnel?.completedCount ?? 0;
  const accepted = funnel?.acceptedCount ?? 0;
  const rejected = funnel?.rejectedCount ?? 0;
  const conversionRate = funnel?.conversionRatePercent ?? 0;

  const stages = [
    {
      label: t("academy.reports.trialFunnel.requested"),
      count: requested,
      color: "text-nx-ink-2",
      barColor: "bg-nx-ink-3",
    },
    {
      label: t("academy.reports.trialFunnel.scheduled"),
      count: scheduled,
      color: "text-info",
      barColor: "bg-info",
    },
    {
      label: t("academy.reports.trialFunnel.attendedEvaluated"),
      count: completed,
      color: "text-nx-warning-strong",
      barColor: "bg-warning",
    },
    {
      label: t("academy.reports.trialFunnel.accepted"),
      count: accepted,
      color: "text-success",
      barColor: "bg-success",
    },
    {
      label: t("academy.reports.trialFunnel.rejected"),
      count: rejected,
      color: "text-destructive",
      barColor: "bg-destructive",
    },
  ];

  return (
    <Card className="flex flex-col justify-between border-nx-line bg-nx-surface p-4">
      <CardContent className="flex h-full flex-col justify-between p-0">
        <div>
          <div className="flex items-center justify-between border-b border-nx-line pb-3">
            <div>
              <h2 className="text-sm font-semibold text-nx-ink">
                {t("academy.reports.trialFunnel.title")}
              </h2>
              <p className="mt-0.5 text-xs text-nx-ink-3">
                {t("academy.reports.trialFunnel.totalTrials")}:{" "}
                <span className="font-mono font-medium text-nx-ink tabular-nums">
                  {total}
                </span>
              </p>
            </div>
            <div className="text-end">
              <span className="block text-xs text-nx-ink-3">
                {t("academy.reports.trialFunnel.conversionRate")}
              </span>
              <span className="font-mono text-lg font-bold text-success tabular-nums">
                {conversionRate.toFixed(1)}%
              </span>
            </div>
          </div>

          <div className="mt-4 space-y-3">
            {stages.map((stage) => {
              const pct = total > 0 ? (stage.count / total) * 100 : 0;
              return (
                <div key={stage.label} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-nx-ink-2">{stage.label}</span>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs text-nx-ink-3 tabular-nums">
                        {pct.toFixed(0)}%
                      </span>
                      <span className={`font-mono font-bold tabular-nums ${stage.color}`}>
                        {stage.count}
                      </span>
                    </div>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-nx-raised-2">
                    <div
                      className={`h-full rounded-full ${stage.barColor}`}
                      style={{ width: `${Math.max(pct, stage.count > 0 ? 3 : 0)}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <p className="mt-4 border-t border-nx-line pt-2 text-xs text-nx-ink-3">
          {t("academy.reports.trialFunnel.conversionNote")}
        </p>
      </CardContent>
    </Card>
  );
}
