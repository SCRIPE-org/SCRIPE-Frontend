import React from "react";
import { renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { I18nProvider, useI18n } from "@core/providers/i18n-provider";
import { en as overviewEn } from "../../overview/locales/overview.en";
import { ar as overviewAr } from "../../overview/locales/overview.ar";
import { en as leavesEn } from "../../leaves/locales/leaves.en";
import { ar as leavesAr } from "../../leaves/locales/leaves.ar";
import { en as schedulesEn } from "../../schedules/locales/schedules.en";
import { ar as schedulesAr } from "../../schedules/locales/schedules.ar";
import { en as staffEn } from "../../staff-member/locales/staff-member.en";
import { ar as staffAr } from "../../staff-member/locales/staff-member.ar";

const HRMS_LOCALES = [
  { en: overviewEn, ar: overviewAr },
  { en: leavesEn, ar: leavesAr },
  { en: schedulesEn, ar: schedulesAr },
  { en: staffEn, ar: staffAr },
] as const;

function translate(
  t: (key: string, params?: Record<string, string | number>) => string,
  key: string,
  params?: Record<string, string | number>,
): string {
  return t(key, params);
}

describe("HRMS CLDR pluralization (EN & AR)", () => {
  it("resolves English singular and plural forms across leaves, overview, schedules, and profile", () => {
    const wrapper = ({ children }: { children: React.ReactNode }) => (
      <I18nProvider initialLanguage="en" locales={HRMS_LOCALES}>
        {children}
      </I18nProvider>
    );
    const { result } = renderHook(() => useI18n(), { wrapper });
    const t = result.current.t;

    expect(translate(t, "leaves.common.dayCount", { count: 0 })).toBe("0 days");
    expect(translate(t, "leaves.common.dayCount", { count: 1 })).toBe("1 day");
    expect(translate(t, "leaves.common.dayCount", { count: 2 })).toBe("2 days");
    expect(translate(t, "leaves.common.dayCount", { count: 5 })).toBe("5 days");
    expect(translate(t, "leaves.common.dayCount", { count: 1.5 })).toBe("1.5 days");

    expect(translate(t, "leaves.scheduleAware.chargeableDays", { count: 1 })).toBe(
      "1 Chargeable Day",
    );
    expect(translate(t, "leaves.scheduleAware.chargeableDays", { count: 3 })).toBe(
      "3 Chargeable Days",
    );
    expect(translate(t, "leaves.modals.submitRequest.calculatedCount", { count: 1 })).toBe(
      "Calculated: 1 day",
    );
    expect(translate(t, "leaves.modals.decision.balanceDebitWarningCount", { count: 1 })).toBe(
      "Approving will atomically debit 1 day from the employee's annual leave balance.",
    );
    expect(translate(t, "leaves.modals.settlement.maxAllowedCount", { count: 1 })).toBe(
      "Maximum allowable: 1 remaining day",
    );

    expect(translate(t, "hrms.overview.staffNeedRateCount", { count: 1 })).toBe(
      "1 active employee needs a rate baseline registered.",
    );
    expect(translate(t, "hrms.overview.staffNeedRateCount", { count: 4 })).toBe(
      "4 active employees need rate baselines registered.",
    );
    expect(translate(t, "hrms.overview.actionItemsCount", { count: 1 })).toBe("1 Action Item");
    expect(translate(t, "hrms.overview.actionItemsCount", { count: 3 })).toBe("3 Action Items");
    expect(translate(t, "hrms.overview.daysRemainingCount", { count: 1 })).toBe("1 day");
    expect(translate(t, "hrms.overview.daysRemainingCount", { count: 14 })).toBe("14 days");

    expect(translate(t, "workSchedules.workingDaysBadge", { count: 1 })).toBe("1 day");
    expect(translate(t, "workSchedules.workingDaysBadge", { count: 5 })).toBe("5 days");

    expect(translate(t, "staffMember.leavesSection.dayCount", { count: 1 })).toBe("1 day");
    expect(translate(t, "staffMember.leavesSection.dayCount", { count: 21 })).toBe("21 days");
    expect(translate(t, "staffMember.contracts.noticeDaysCount", { count: 1 })).toBe(
      "Notice: 1 day",
    );
    expect(translate(t, "staffMember.contracts.noticeDaysCount", { count: 30 })).toBe(
      "Notice: 30 days",
    );
  });

  it("resolves all Arabic CLDR plural forms (0, 1, 2, 3, 10, 11, 100, 0.5)", () => {
    const wrapper = ({ children }: { children: React.ReactNode }) => (
      <I18nProvider initialLanguage="ar" locales={HRMS_LOCALES}>
        {children}
      </I18nProvider>
    );
    const { result } = renderHook(() => useI18n(), { wrapper });
    const t = result.current.t;

    expect(translate(t, "leaves.common.dayCount", { count: 0 })).toBe("0 يوم");
    expect(translate(t, "leaves.common.dayCount", { count: 1 })).toBe("يوم واحد");
    expect(translate(t, "leaves.common.dayCount", { count: 2 })).toBe("يومان");
    expect(translate(t, "leaves.common.dayCount", { count: 3 })).toBe("3 أيام");
    expect(translate(t, "leaves.common.dayCount", { count: 10 })).toBe("10 أيام");
    expect(translate(t, "leaves.common.dayCount", { count: 11 })).toBe("11 يوماً");
    expect(translate(t, "leaves.common.dayCount", { count: 100 })).toBe("100 يوم");
    expect(translate(t, "leaves.common.dayCount", { count: 0.5 })).toBe("0.5 يوم");

    expect(translate(t, "hrms.overview.staffNeedRateCount", { count: 1 })).toBe(
      "موظف نشط واحد بحاجة إلى توثيق أساس الأجر.",
    );
    expect(translate(t, "hrms.overview.staffNeedRateCount", { count: 2 })).toBe(
      "موظفان نشطان بحاجة إلى توثيق أساس الأجر.",
    );
    expect(translate(t, "hrms.overview.staffNeedRateCount", { count: 5 })).toBe(
      "5 موظفين نشطين بحاجة إلى توثيق أساس الأجر.",
    );
    expect(translate(t, "hrms.overview.staffNeedRateCount", { count: 12 })).toBe(
      "12 موظفاً نشطاً بحاجة إلى توثيق أساس الأجر.",
    );
    expect(translate(t, "hrms.overview.actionItemsCount", { count: 1 })).toBe("بند واحد يتطلب إجراء");
    expect(translate(t, "hrms.overview.actionItemsCount", { count: 2 })).toBe("بندان يتطلبان إجراء");

    expect(translate(t, "workSchedules.workingDaysBadge", { count: 1 })).toBe("يوم واحد");
    expect(translate(t, "workSchedules.workingDaysBadge", { count: 5 })).toBe("5 أيام");

    expect(translate(t, "staffMember.contracts.noticeDaysCount", { count: 1 })).toBe(
      "فترة الإشعار: يوم واحد",
    );
    expect(translate(t, "staffMember.contracts.noticeDaysCount", { count: 30 })).toBe(
      "فترة الإشعار: 30 يوماً",
    );
  });
});
