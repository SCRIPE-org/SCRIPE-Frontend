"use client";

import React from "react";
import type { WorkScheduleDayData } from "../../domain/entities/WorkSchedule";
import { WeeklySchedulePreview as CoreWeeklySchedulePreview } from "@core/ui/weekly-schedule-preview";
import { useI18n } from "@core/providers/i18n-provider";

interface WeeklySchedulePreviewProps {
  days: WorkScheduleDayData[];
}

export function WeeklySchedulePreview({ days }: WeeklySchedulePreviewProps) {
  const { t } = useI18n();

  return (
    <CoreWeeklySchedulePreview
      days={days}
      getDayLabel={(idx) => t(`workSchedules.shortDaysOfWeek.${idx}`)}
      toLabel={t("workSchedules.toLabel")}
      offLabel={t("workSchedules.offLabel")}
    />
  );
}
