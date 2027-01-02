"use client";

import React, { useMemo } from "react";
import { History } from "lucide-react";
import { Card } from "@core/ui/card";
import { LifecycleTimeline, type LifecycleTimelineItem } from "@core/ui/lifecycle-timeline";
import { useI18n } from "@core/providers/i18n-provider";
import { formatHrmsDate } from "../../../../../shared/utils/hrmsDateFormat";
import {
  localizeLifecycleNotes,
  localizeLifecycleReason,
  localizeLifecycleSummary,
  resolveLifecycleChangeTypeBadge,
  type EmployeeProfileVm,
} from "./profile-types";

interface EmployeeHistoryTabProps {
  vm: EmployeeProfileVm;
  dateLocale: string;
}

export function EmployeeHistoryTab({ vm, dateLocale: _dateLocale }: EmployeeHistoryTabProps) {
  const { t, language } = useI18n();

  const timelineItems: LifecycleTimelineItem[] = useMemo(
    () =>
      vm.history.map((item) => {
        const badge = resolveLifecycleChangeTypeBadge(item.changeType, t);
        return {
          id: item.id,
          badgeLabel: badge.label,
          badgeTone: badge.tone,
          effectiveDateLabel: formatHrmsDate(item.effectiveDate, language),
          recordedDateLabel: formatHrmsDate(item.createdAt, language),
          reason: localizeLifecycleReason(item.reason, t),
          notes: localizeLifecycleNotes(item.notes, t),
          previousSummary: localizeLifecycleSummary(item, "prev", language, t),
          newSummary: localizeLifecycleSummary(item, "new", language, t),
        };
      }),
    [language, t, vm.history],
  );

  return (
    <Card
      role="tabpanel"
      id="panel-history"
      aria-labelledby="tab-history"
      className="border-nx-line bg-nx-surface p-6 text-nx-ink"
    >
      <div className="mb-6 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <History className="h-5 w-5 text-primary" />
          <div>
            <h2 className="text-base font-semibold text-nx-ink">
              {t("staffMember.profile.historyTitle")}
            </h2>
            <p className="text-xs text-nx-ink-3">{t("staffMember.profile.historySubtitle")}</p>
          </div>
        </div>
      </div>

      <LifecycleTimeline
        items={timelineItems}
        isLoading={vm.isLoadingHistory}
        emptyMessage={t("staffMember.profile.noHistory")}
        effectivePrefix={t("staffMember.profile.effective")}
        recordedPrefix={t("staffMember.profile.recorded")}
        previousLabel={t("staffMember.profile.previousLabel")}
        newLabel={t("staffMember.profile.newLabel")}
      />
    </Card>
  );
}
