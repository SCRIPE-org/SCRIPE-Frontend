"use client";

import React from "react";
import type { WorkScheduleDayData } from "../../domain/entities/WorkSchedule";
import { Badge } from "@core/ui/badge";
import { useI18n } from "@core/providers/i18n-provider";

interface WeeklySchedulePreviewProps {
  days: WorkScheduleDayData[];
}

export function WeeklySchedulePreview({ days }: WeeklySchedulePreviewProps) {
  const { t } = useI18n();
  // Sort by dayOfWeek 0..6
  const sortedDays = [...(days || [])].sort((a, b) => a.dayOfWeek - b.dayOfWeek);

  return (
    <div className="grid grid-cols-7 gap-1.5 py-1">
      {[0, 1, 2, 3, 4, 5, 6].map((idx) => {
        const day = sortedDays.find((d) => d.dayOfWeek === idx);
        const isWorking = day?.isWorkingDay;
        const name = t(`workSchedules.shortDaysOfWeek.${idx}`);

        return (
          <div
            key={idx}
            className={`flex flex-col items-center justify-between rounded border p-1.5 text-center transition-colors ${
              isWorking
                ? "border-nx-line-hi bg-nx-surface"
                : "border-nx-line/50 bg-nx-raised/30 opacity-60"
            }`}
          >
            <span className="text-[10px] font-semibold uppercase text-nx-ink-3">
              {name}
            </span>

            {isWorking ? (
              <div className="mt-1 flex flex-col items-center">
                <span className="text-[11px] font-mono font-medium text-nx-ink">
                  {day.startTime ? day.startTime.slice(0, 5) : "--:--"}
                </span>
                <span className="text-[9px] text-nx-ink-3">{t("workSchedules.toLabel")}</span>
                <span className="text-[11px] font-mono font-medium text-nx-ink">
                  {day.endTime ? day.endTime.slice(0, 5) : "--:--"}
                </span>
                <Badge className="mt-1 border-primary/20 bg-primary/10 text-[9px] font-mono text-primary px-1 py-0">
                  {day.expectedHours.toFixed(1)}h
                </Badge>
              </div>
            ) : (
              <span className="mt-2 text-[10px] text-nx-ink-3 font-medium">{t("workSchedules.offLabel")}</span>
            )}
          </div>
        );
      })}
    </div>
  );
}
