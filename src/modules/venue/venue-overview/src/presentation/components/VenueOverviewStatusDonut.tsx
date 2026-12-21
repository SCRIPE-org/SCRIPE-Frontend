"use client";

import React, { useMemo } from "react";
import { PieChart } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@core/ui/card";
import { ScripePieChart } from "@core/ui/chart";
import type { Booking360Status } from "@modules/venue/types";
import type { VenueOverviewAtAGlanceItem } from "../../domain/entities/VenueOverview";

interface Props {
  items: VenueOverviewAtAGlanceItem[];
  t: (key: string, values?: Record<string, string | number>) => string;
}

const STATUS_COLORS: Record<Booking360Status, { bg: string; canvasColor: string }> = {
  Confirmed: { bg: "bg-nx-accent-fill", canvasColor: "var(--nx-accent)" },
  CheckedIn: { bg: "bg-success", canvasColor: "hsl(var(--success))" },
  Held: { bg: "bg-warning", canvasColor: "hsl(var(--warning))" },
  Completed: { bg: "bg-nx-raised", canvasColor: "var(--nx-ink-3)" },
  Cancelled: { bg: "bg-destructive", canvasColor: "hsl(var(--destructive))" },
  NoShow: { bg: "bg-warning", canvasColor: "hsl(var(--warning))" },
  Draft: { bg: "bg-nx-raised-2", canvasColor: "var(--nx-ink-3)" },
  Requested: { bg: "bg-info", canvasColor: "hsl(var(--info))" },
  PendingApproval: { bg: "bg-warning", canvasColor: "hsl(var(--warning))" },
  PartiallyFulfilled: { bg: "bg-info", canvasColor: "hsl(var(--info))" },
  Rejected: { bg: "bg-destructive", canvasColor: "hsl(var(--destructive))" },
  Expired: { bg: "bg-nx-raised-2", canvasColor: "var(--nx-ink-3)" },
};

function getLocalizedStatusLabel(status: Booking360Status, t: Props["t"]): string {
  return t(`venueOverview.statusDonut.statuses.${status}`, { defaultValue: status });
}

/**
 * Today's booking lifecycle status donut chart rendered via governed Apache ECharts Canvas.
 * Localizes all 12 Booking360Status labels and preserves zero-count Confirmed/CheckedIn/Held legend rows.
 */
export function VenueOverviewStatusDonut({ items, t }: Props) {
  const totalCount = items.reduce((acc, item) => acc + item.count, 0);

  const pieData = useMemo(
    () =>
      items
        .filter((item) => item.count > 0)
        .map((item) => {
          const colors = STATUS_COLORS[item.status] || STATUS_COLORS.Confirmed;
          return {
            name: getLocalizedStatusLabel(item.status, t),
            value: item.count,
            color: colors.canvasColor,
          };
        }),
    [items, t],
  );

  const title = t("venueOverview.statusDonut.title", { defaultValue: "Today’s Booking Status" });

  return (
    <Card className="border-nx-line bg-nx-surface" data-testid="today-booking-status-card">
      <CardHeader className="border-b border-nx-line pb-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="rounded-nx-xs bg-nx-surface-subtle flex size-7 items-center justify-center border border-nx-line text-nx-accent">
              <PieChart className="size-4" aria-hidden="true" />
            </div>
            <div>
              <CardTitle className="text-sm font-bold text-nx-ink">{title}</CardTitle>
              <CardDescription className="text-xs text-nx-ink-2">
                {t("venueOverview.statusDonut.subtitle", {
                  defaultValue: "Lifecycle status distribution of today’s reservations.",
                })}
              </CardDescription>
            </div>
          </div>
          <span className="font-mono text-xs font-bold tabular-nums text-nx-ink">
            <bdi dir="ltr">{totalCount}</bdi>{" "}
            {t("venueOverview.demandChart.totalBookings", { defaultValue: "total" })}
          </span>
        </div>
      </CardHeader>

      <CardContent className="p-4">
        {totalCount === 0 ? (
          <div className="bg-nx-surface-subtle flex h-52 items-center justify-center rounded-nx-sm border border-dashed border-nx-line p-6 text-center text-xs text-nx-ink-3">
            {t("venueOverview.atAGlance.noBookings", {
              defaultValue: "No booking activity recorded for today.",
            })}
          </div>
        ) : (
          <div className="flex flex-col items-center justify-between gap-6 py-2 sm:flex-row">
            {/* ECharts Canvas Donut Chart */}
            <div className="relative size-36 shrink-0">
              <ScripePieChart
                ariaLabel={title}
                data={pieData}
                height={144}
                innerRadius="62%"
                outerRadius="88%"
                padAngle={2}
                centerOverlay={
                  <>
                    <span className="text-xl font-bold tabular-nums leading-none text-nx-ink">
                      {totalCount}
                    </span>
                    <span className="mt-0.5 text-[11px] font-semibold uppercase tracking-wide text-nx-ink-3">
                      {t("venueOverview.statusDonut.bookings", { defaultValue: "Bookings" })}
                    </span>
                  </>
                }
              />
            </div>

            {/* Breakdown Legend List */}
            <div className="w-full flex-1 space-y-2">
              {items
                .filter(
                  (item) =>
                    item.count > 0 ||
                    item.status === "Confirmed" ||
                    item.status === "CheckedIn" ||
                    item.status === "Held",
                )
                .map((item) => {
                  const colors = STATUS_COLORS[item.status] || STATUS_COLORS.Confirmed;
                  const pct = totalCount > 0 ? Math.round((item.count / totalCount) * 100) : 0;
                  const label = getLocalizedStatusLabel(item.status, t);

                  return (
                    <div
                      key={item.status}
                      className="rounded-nx-xs hover:bg-nx-surface-subtle flex items-center justify-between p-1.5 text-xs transition-colors"
                    >
                      <div className="flex min-w-0 items-center gap-2">
                        <span
                          className={`size-2.5 rounded-full ${colors.bg} shrink-0`}
                          aria-hidden="true"
                        />
                        <span className="truncate font-medium text-nx-ink">{label}</span>
                      </div>
                      <div className="flex shrink-0 items-center gap-3 tabular-nums">
                        <span className="font-bold text-nx-ink">{item.count}</span>
                        <span
                          className="w-9 text-right font-mono text-[11px] text-nx-ink-3"
                          dir="ltr"
                        >
                          {pct}%
                        </span>
                      </div>
                    </div>
                  );
                })}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
