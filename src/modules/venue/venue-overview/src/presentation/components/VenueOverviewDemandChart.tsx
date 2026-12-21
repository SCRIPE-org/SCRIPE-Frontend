"use client";

import React, { useMemo } from "react";
import { BarChart3 } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@core/ui/card";
import { ScripeBarChart } from "@core/ui/chart";
import type { VenueOverviewHourlyLoadBucket } from "../../domain/entities/VenueOverview";

interface Props {
  buckets: VenueOverviewHourlyLoadBucket[];
  t: (key: string, values?: Record<string, string | number>) => string;
}

/**
 * Hourly stacked booking demand chart rendered via governed Apache ECharts Canvas.
 * Includes the `other` bucket and uses localized legend labels across EN/AR RTL.
 */
export function VenueOverviewDemandChart({ buckets, t }: Props) {
  const hasData = buckets.some((b) => b.total > 0);
  const totalBookings = buckets.reduce((acc, b) => acc + b.total, 0);

  // Show operating range (06:00 to 23:00)
  const displayBuckets = useMemo(
    () =>
      buckets.slice(6, 24).map((b) => ({
        label: b.label,
        hourTick: b.hour % 2 === 0 ? b.hour.toString().padStart(2, "0") : "",
        checkedIn: b.checkedIn,
        confirmed: b.confirmed,
        held: b.held,
        completed: b.completed,
        other: b.other,
      })),
    [buckets],
  );

  const series = useMemo(
    () => [
      {
        key: "checkedIn",
        label: t("venueOverview.operationalLoad.legend.checkedIn", {
          defaultValue: "Checked In",
        }),
        color: "hsl(var(--success))",
        stack: "demand",
        barRadius: 0 as number,
      },
      {
        key: "confirmed",
        label: t("venueOverview.operationalLoad.legend.confirmed", {
          defaultValue: "Confirmed",
        }),
        color: "var(--nx-accent)",
        stack: "demand",
        barRadius: 0 as number,
      },
      {
        key: "held",
        label: t("venueOverview.operationalLoad.legend.held", {
          defaultValue: "Held",
        }),
        color: "hsl(var(--warning))",
        stack: "demand",
        barRadius: 0 as number,
      },
      {
        key: "completed",
        label: t("venueOverview.operationalLoad.legend.completed", {
          defaultValue: "Completed",
        }),
        color: "var(--nx-ink-3)",
        stack: "demand",
        barRadius: 0 as number,
      },
      {
        key: "other",
        label: t("venueOverview.operationalLoad.legend.other", {
          defaultValue: "Other",
        }),
        color: "hsl(var(--info))",
        stack: "demand",
        barRadius: [3, 3, 0, 0] as [number, number, number, number],
      },
    ],
    [t],
  );

  const title = t("venueOverview.operationalLoad.title", { defaultValue: "Bookings by Time" });

  return (
    <Card className="border-nx-line bg-nx-surface" data-testid="bookings-by-time-chart">
      <CardHeader className="border-b border-nx-line pb-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="rounded-nx-xs bg-nx-surface-subtle flex size-7 items-center justify-center border border-nx-line text-nx-accent">
              <BarChart3 className="size-4" aria-hidden="true" />
            </div>
            <div>
              <CardTitle className="text-sm font-bold text-nx-ink">{title}</CardTitle>
              <CardDescription className="text-xs text-nx-ink-2">
                {t("venueOverview.operationalLoad.subtitle", {
                  defaultValue: "Today’s booking demand distribution across operating hours.",
                })}
              </CardDescription>
            </div>
          </div>
          <span className="font-mono text-xs font-bold tabular-nums text-nx-ink">
            <bdi dir="ltr">{totalBookings}</bdi>{" "}
            {t("venueOverview.demandChart.totalBookings", { defaultValue: "total" })}
          </span>
        </div>
      </CardHeader>

      <CardContent className="p-4">
        {!hasData ? (
          <div className="bg-nx-surface-subtle flex h-52 items-center justify-center rounded-nx-sm border border-dashed border-nx-line p-6 text-center text-xs text-nx-ink-3">
            {t("venueOverview.operationalLoad.noLoad", {
              defaultValue: "No booking demand recorded for today.",
            })}
          </div>
        ) : (
          <section className="space-y-2" aria-label={title}>
            <ScripeBarChart
              ariaLabel={title}
              data={displayBuckets}
              xKey="label"
              xColumnLabel={t("common.time", { defaultValue: "Time" })}
              height={200}
              allowDecimals={false}
              showLegend
              xTickFormatter={(val) => {
                const match = displayBuckets.find((b) => b.label === val);
                return match ? match.hourTick : val;
              }}
              series={series}
            />
            <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[11px] text-nx-ink-2">
              <div className="flex items-center gap-1.5">
                <span className="size-2 rounded-full bg-nx-accent" aria-hidden="true" />
                <span>
                  {t("venueOverview.demandChart.scheduled", { defaultValue: "Scheduled demand" })}
                </span>
              </div>
              <span className="font-mono text-[11px] text-nx-ink-3">
                <bdi dir="ltr">
                  {t("venueOverview.demandChart.hoursRange", { defaultValue: "06:00 – 23:00" })}
                </bdi>
              </span>
            </div>
          </section>
        )}
      </CardContent>
    </Card>
  );
}
