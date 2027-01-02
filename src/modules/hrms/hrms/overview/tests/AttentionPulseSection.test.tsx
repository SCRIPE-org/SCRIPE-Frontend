import React from "react";
import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import {
  interpolateI18nParams,
  resolveI18nEntry,
} from "@core/providers/utils/i18n-plural";
import { AttentionPulse } from "../src/domain/entities/HrmsOverview";
import { AttentionPulseSection } from "../src/presentation/components/AttentionPulseSection";
import { en as overviewEn } from "../locales/overview.en";
import { ar as overviewAr } from "../locales/overview.ar";

let mockLanguage: "en" | "ar" = "ar";

vi.mock("@core/providers/i18n-provider", () => ({
  useI18n: () => ({
    language: mockLanguage,
    direction: mockLanguage === "ar" ? "rtl" : "ltr",
    t: (key: string, params?: Record<string, string | number>) => {
      const dict = mockLanguage === "ar" ? overviewAr : overviewEn;
      const entry = resolveI18nEntry(
        dict as unknown as Record<string, unknown>,
        key,
        mockLanguage,
        params,
      );
      return entry !== null ? interpolateI18nParams(entry, params) : key;
    },
  }),
}));

vi.mock("@core/routing/link", () => ({
  default: ({ href, children, ...rest }: React.AnchorHTMLAttributes<HTMLAnchorElement> & { href: string }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));

describe("AttentionPulseSection leave localization and pluralization (DEF-QA-009)", () => {
  const makeAttention = () =>
    new AttentionPulse({
      contractsExpiring30DaysCount: 1,
      contractsExpiring60DaysCount: 1,
      expiringContracts: [
        {
          staffMemberId: "s1",
          staffName: "Sara Ali",
          contractId: "c1",
          contractNumber: "CNT-1",
          contractType: "FixedTerm",
          endDate: "2027-01-20",
          daysRemaining: 22,
        },
      ],
      pendingLeaveRequestsCount: 6,
      pendingLeaveRequests: [
        {
          leaveRequestId: "l1",
          staffMemberId: "s1",
          staffName: "Sara Ali",
          leaveTypeName: "Annual Leave",
          leaveTypeNameAr: "إجازة اعتيادية سنوية",
          leaveTypeCode: "ANNUAL",
          startDate: "2027-01-10",
          endDate: "2027-01-12",
          totalDays: 3,
        },
        {
          leaveRequestId: "l2",
          staffMemberId: "s2",
          staffName: "Omar Hassan",
          leaveTypeName: "Sick Leave",
          leaveTypeNameAr: null,
          leaveTypeCode: "SICK",
          startDate: "2027-01-10",
          endDate: "2027-01-10",
          totalDays: 1,
        },
        {
          leaveRequestId: "l3",
          staffMemberId: "s3",
          staffName: "Mona Adel",
          leaveTypeName: "Founder Sabbatical",
          leaveTypeNameAr: null,
          leaveTypeCode: "CUSTOM_SABBATICAL",
          startDate: "2027-01-11",
          endDate: "2027-01-12",
          totalDays: 2,
        },
      ],
      unassignedCompensationCount: 0,
    });

  it("renders Arabic leave type labels, system fallback, untouched custom name, and Arabic pluralized days", () => {
    mockLanguage = "ar";
    const { container } = render(
      <AttentionPulseSection attention={makeAttention()} onOpenContractsReport={vi.fn()} />,
    );

    expect(screen.getByText("إجازة اعتيادية سنوية")).toBeTruthy();
    expect(screen.getByText("إجازة مرضية")).toBeTruthy();
    expect(screen.getByText("Founder Sabbatical")).toBeTruthy();
    expect(screen.queryByText("Annual Leave")).toBeNull();
    expect(screen.queryByText("3d")).toBeNull();

    expect(screen.getByText("3 أيام")).toBeTruthy();
    expect(screen.getByText("يوم واحد")).toBeTruthy();
    expect(screen.getByText("يومان")).toBeTruthy();

    // All three action arrows flip in RTL
    const arrows = container.querySelectorAll("svg.lucide-arrow-right");
    expect(arrows.length).toBe(3);
    for (const arrow of arrows) {
      expect(arrow.getAttribute("class") ?? "").toContain("rtl:rotate-180");
    }
  });

  it("renders English leave types and day pluralization in LTR", () => {
    mockLanguage = "en";
    render(<AttentionPulseSection attention={makeAttention()} onOpenContractsReport={vi.fn()} />);

    expect(screen.getByText("Annual Leave")).toBeTruthy();
    expect(screen.getByText("Sick Leave")).toBeTruthy();
    expect(screen.getByText("Founder Sabbatical")).toBeTruthy();
    expect(screen.getByText("3 days")).toBeTruthy();
    expect(screen.getByText("1 day")).toBeTruthy();
    expect(screen.getByText("2 days")).toBeTruthy();
  });

  it("handles fractional and >10 Arabic day counts correctly", () => {
    mockLanguage = "ar";
    const attention = new AttentionPulse({
      contractsExpiring30DaysCount: 0,
      contractsExpiring60DaysCount: 0,
      expiringContracts: [],
      pendingLeaveRequestsCount: 3,
      pendingLeaveRequests: [
        {
          leaveRequestId: "f1",
          staffMemberId: "s1",
          staffName: "A",
          leaveTypeName: "Custom AR",
          leaveTypeNameAr: "إجازة خاصة",
          leaveTypeCode: "CUSTOM",
          startDate: "2027-01-10",
          endDate: "2027-01-10",
          totalDays: 0.5,
        },
        {
          leaveRequestId: "f2",
          staffMemberId: "s2",
          staffName: "B",
          leaveTypeName: "Annual Leave",
          leaveTypeNameAr: "إجازة اعتيادية سنوية",
          leaveTypeCode: "ANNUAL",
          startDate: "2027-01-10",
          endDate: "2027-01-20",
          totalDays: 10,
        },
        {
          leaveRequestId: "f3",
          staffMemberId: "s3",
          staffName: "C",
          leaveTypeName: "Annual Leave",
          leaveTypeNameAr: "إجازة اعتيادية سنوية",
          leaveTypeCode: "ANNUAL",
          startDate: "2027-01-10",
          endDate: "2027-01-24",
          totalDays: 11,
        },
      ],
      unassignedCompensationCount: 0,
    });

    render(<AttentionPulseSection attention={attention} />);
    expect(screen.getByText("إجازة خاصة")).toBeTruthy();
    expect(screen.getByText("0.5 يوم")).toBeTruthy();
    expect(screen.getByText("10 أيام")).toBeTruthy();
    expect(screen.getByText("11 يوم")).toBeTruthy();
  });

  it("pluralizes unassigned active employee and expiring contract counters in EN and AR", () => {
    const cases: Array<{
      lang: "en" | "ar";
      unassigned: number;
      contracts: number;
      expectedUnassigned: string;
      expectedContracts: string;
    }> = [
      {
        lang: "en",
        unassigned: 1,
        contracts: 1,
        expectedUnassigned: "1 active employee needs a rate baseline registered.",
        expectedContracts: "1 contract approaching termination within 60 days.",
      },
      {
        lang: "en",
        unassigned: 2,
        contracts: 2,
        expectedUnassigned: "2 active employees need rate baselines registered.",
        expectedContracts: "2 contracts approaching termination within 60 days.",
      },
      {
        lang: "ar",
        unassigned: 1,
        contracts: 1,
        expectedUnassigned: "موظف نشط واحد بحاجة إلى توثيق أساس الأجر.",
        expectedContracts: "عقد واحد يقترب من موعد الانتهاء خلال الستين يوماً القادمة.",
      },
      {
        lang: "ar",
        unassigned: 2,
        contracts: 2,
        expectedUnassigned: "موظفان نشطان بحاجة إلى توثيق أساس الأجر.",
        expectedContracts: "عقدان يقتربان من موعد الانتهاء خلال الستين يوماً القادمة.",
      },
      {
        lang: "ar",
        unassigned: 3,
        contracts: 3,
        expectedUnassigned: "3 موظفين نشطين بحاجة إلى توثيق أساس الأجر.",
        expectedContracts: "3 عقود تقترب من موعد الانتهاء خلال الستين يوماً القادمة.",
      },
      {
        lang: "ar",
        unassigned: 11,
        contracts: 11,
        expectedUnassigned: "11 موظفاً نشطاً بحاجة إلى توثيق أساس الأجر.",
        expectedContracts: "11 عقداً يقترب من موعد الانتهاء خلال الستين يوماً القادمة.",
      },
    ];

    for (const c of cases) {
      mockLanguage = c.lang;
      const pulse = new AttentionPulse({
        contractsExpiring30DaysCount: 0,
        contractsExpiring60DaysCount: c.contracts,
        expiringContracts: [],
        pendingLeaveRequestsCount: 0,
        pendingLeaveRequests: [],
        unassignedCompensationCount: c.unassigned,
      });
      const { unmount } = render(<AttentionPulseSection attention={pulse} />);
      expect(screen.getByText(c.expectedUnassigned)).toBeTruthy();
      expect(screen.getByText(c.expectedContracts)).toBeTruthy();
      unmount();
    }
  });
});
