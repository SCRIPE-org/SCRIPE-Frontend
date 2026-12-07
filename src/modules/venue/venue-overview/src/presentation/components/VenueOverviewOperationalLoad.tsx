"use client";

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@core/ui/card";
import type { VenueOverviewHourlyLoadBucket } from "../../domain/entities/VenueOverview";

interface Props {
  buckets: VenueOverviewHourlyLoadBucket[];
  t: (key: string, values?: Record<string, string | number>) => string;
}

/**
 * Documentation for module export
 */
export function VenueOverviewOperationalLoad({ buckets, t }: Props) {
  const maxTotal = Math.max(1, ...buckets.map((b) => b.total));
  const hasData = buckets.some((b) => b.total > 0);

  return (
    <Card className="border-nx-line bg-nx-surface">
      <CardHeader className="pb-3">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle className="text-sm font-bold text-nx-ink">
              {t("venueOverview.operationalLoad.title")}
            </CardTitle>
            <CardDescription className="text-xs text-nx-ink-2">
              {t("venueOverview.operationalLoad.subtitle")}
            </CardDescription>
          </div>

          {/* Accessible Chart Legend */}
          <div className="flex flex-wrap items-center gap-3 text-xs">
            <div className="flex items-center gap-1.5">
              <span className="rounded-nx-xs size-2.5 bg-success" aria-hidden="true" />
              <span className="text-nx-ink-2">
                {t("venueOverview.operationalLoad.legend.checkedIn")}
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="rounded-nx-xs size-2.5 bg-info" aria-hidden="true" />
              <span className="text-nx-ink-2">
                {t("venueOverview.operationalLoad.legend.confirmed")}
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="rounded-nx-xs size-2.5 bg-warning-strong" aria-hidden="true" />
              <span className="text-nx-ink-2">
                {t("venueOverview.operationalLoad.legend.held")}
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="rounded-nx-xs size-2.5 bg-nx-ink-3" aria-hidden="true" />
              <span className="text-nx-ink-2">
                {t("venueOverview.operationalLoad.legend.completed")}
              </span>
            </div>
          </div>
        </div>
      </CardHeader>

      <CardContent>
        {!hasData ? (
          <div className="bg-nx-surface-subtle flex h-48 items-center justify-center rounded-nx-sm border border-dashed border-nx-line p-6 text-center text-xs text-nx-ink-3">
            {t("venueOverview.operationalLoad.noLoad")}
          </div>
        ) : (
          <div className="space-y-2">
            {/* 24-Hour Stepped Histogram Visualization */}
            <div
              className="grid-cols-24 grid h-44 items-end gap-1 border-b border-nx-line px-1 pb-2 pt-4"
              aria-label={t("venueOverview.operationalLoad.title")}
              role="region"
            >
              {buckets.map((b) => {
                const heightPercent =
                  b.total > 0 ? Math.max(12, Math.round((b.total / maxTotal) * 100)) : 0;
                const checkedInPct = b.total > 0 ? (b.checkedIn / b.total) * 100 : 0;
                const confirmedPct = b.total > 0 ? (b.confirmed / b.total) * 100 : 0;
                const heldPct = b.total > 0 ? (b.held / b.total) * 100 : 0;
                const completedPct = b.total > 0 ? (b.completed / b.total) * 100 : 0;
                const summaryLabel = `${b.label}: ${b.total} ${t("venueOverview.operationalLoad.legend.total") || "total"} (${b.checkedIn} ${t("venueOverview.operationalLoad.legend.checkedIn")}, ${b.confirmed} ${t("venueOverview.operationalLoad.legend.confirmed")}, ${b.held} ${t("venueOverview.operationalLoad.legend.held")}, ${b.completed} ${t("venueOverview.operationalLoad.legend.completed")})`;

                return (
                  <div
                    key={b.hour}
                    tabIndex={0}
                    role="graphics-symbol"
                    aria-label={summaryLabel}
                    className="rounded-nx-xs group relative flex h-full w-full flex-col justify-end outline-none focus-visible:ring-1 focus-visible:ring-nx-accent"
                    title={`${b.label}: ${b.total} booking(s)`}
                  >
                    {/* Tooltip on Hover / Focus */}
                    <div className="rounded-nx-xs shadow-nx-md pointer-events-none absolute bottom-full left-1/2 z-popover mb-1 hidden -translate-x-1/2 flex-col whitespace-nowrap border border-nx-line bg-nx-surface p-1.5 font-mono text-[10px] tabular-nums text-nx-ink group-hover:flex group-focus-visible:flex">
                      <span className="border-b border-nx-line pb-0.5 font-bold">{b.label}</span>
                      <span>
                        {t("venueOverview.operationalLoad.legend.checkedIn")}: {b.checkedIn}
                      </span>
                      <span>
                        {t("venueOverview.operationalLoad.legend.confirmed")}: {b.confirmed}
                      </span>
                      <span>
                        {t("venueOverview.operationalLoad.legend.held")}: {b.held}
                      </span>
                      <span>
                        {t("venueOverview.operationalLoad.legend.completed")}: {b.completed}
                      </span>
                      <span className="border-t border-nx-line pt-0.5 font-bold">
                        {t("venueOverview.operationalLoad.legend.total")}: {b.total}
                      </span>
                    </div>

                    {/* Bar Container */}
                    {b.total > 0 ? (
                      <div
                        className="rounded-t-nx-xs flex w-full flex-col justify-end overflow-hidden transition-all duration-nx-micro"
                        style={{ height: `${heightPercent}%` }}
                      >
                        {b.checkedIn > 0 && (
                          <div
                            className="w-full bg-success"
                            style={{ height: `${checkedInPct}%` }}
                          />
                        )}
                        {b.confirmed > 0 && (
                          <div className="w-full bg-info" style={{ height: `${confirmedPct}%` }} />
                        )}
                        {b.held > 0 && (
                          <div
                            className="w-full bg-warning-strong"
                            style={{ height: `${heldPct}%` }}
                          />
                        )}
                        {b.completed > 0 && (
                          <div
                            className="bg-muted-foreground/40 w-full"
                            style={{ height: `${completedPct}%` }}
                          />
                        )}
                      </div>
                    ) : (
                      <div className="bg-nx-raised-2 rounded-t-nx-xs h-1 w-full" />
                    )}
                  </div>
                );
              })}
            </div>

            {/* Time Axis Labels (Every 3 hours) */}
            <div
              className="grid-cols-24 grid pt-1 text-center font-mono text-[10px] text-nx-ink-3"
              dir="ltr"
            >
              {buckets.map((b) => (
                <div key={b.hour} className="truncate">
                  {b.hour % 3 === 0 ? `${b.hour.toString().padStart(2, "0")}` : ""}
                </div>
              ))}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
