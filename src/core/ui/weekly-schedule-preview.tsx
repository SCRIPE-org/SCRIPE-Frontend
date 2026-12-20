"use client";

import * as React from "react";
import { Badge } from "@core/ui/badge";
import { cn } from "@core/common/utils";

export interface WeeklyScheduleDayItem {
  dayOfWeek: number;
  isWorkingDay: boolean;
  startTime?: string | null;
  endTime?: string | null;
  expectedHours: number;
}

export interface WeeklySchedulePreviewProps {
  days: readonly WeeklyScheduleDayItem[];
  getDayLabel: (dayIndex: number) => string;
  toLabel: string;
  offLabel: string;
  className?: string;
}

/**
 * Reusable 7-day compact weekly schedule grid rendered with Tailwind v4.3.5-safe Nexus tokens.
 */
export function WeeklySchedulePreview({
  days,
  getDayLabel,
  toLabel,
  offLabel,
  className,
}: WeeklySchedulePreviewProps) {
  const sortedDays = React.useMemo(
    () => [...(days || [])].sort((a, b) => a.dayOfWeek - b.dayOfWeek),
    [days],
  );

  return (
    <div className={cn("grid grid-cols-7 gap-1.5 py-1", className)}>
      {[0, 1, 2, 3, 4, 5, 6].map((idx) => {
        const day = sortedDays.find((d) => d.dayOfWeek === idx);
        const isWorking = Boolean(day?.isWorkingDay);

        return (
          <div
            key={idx}
            className={cn(
              "flex flex-col items-center justify-between rounded border p-1.5 text-center transition-colors",
              isWorking
                ? "border-nx-line-hi bg-nx-surface"
                : "border-nx-line bg-nx-raised opacity-60",
            )}
          >
            <span className="text-[max(11px,0.75rem)] font-semibold uppercase text-nx-ink-3">
              {getDayLabel(idx)}
            </span>

            {isWorking && day ? (
              <div className="mt-1 flex flex-col items-center">
                <span className="font-mono text-[11px] font-medium text-nx-ink" dir="ltr">
                  {day.startTime ? day.startTime.slice(0, 5) : "--:--"}
                </span>
                <span className="text-[max(11px,0.6875rem)] text-nx-ink-3">{toLabel}</span>
                <span className="font-mono text-[11px] font-medium text-nx-ink" dir="ltr">
                  {day.endTime ? day.endTime.slice(0, 5) : "--:--"}
                </span>
                <Badge
                  variant="accent"
                  className="mt-1 px-1 py-0 font-mono text-[max(11px,0.6875rem)]"
                >
                  {day.expectedHours.toFixed(1)}h
                </Badge>
              </div>
            ) : (
              <span className="mt-2 text-[max(11px,0.75rem)] font-medium text-nx-ink-3">
                {offLabel}
              </span>
            )}
          </div>
        );
      })}
    </div>
  );
}
