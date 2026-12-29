import React from "react";
import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { AttentionPulse } from "../src/domain/entities/HrmsOverview";
import { AttentionPulseSection } from "../src/presentation/components/AttentionPulseSection";
import { en as overviewEn } from "../locales/overview.en";
import { ar as overviewAr } from "../locales/overview.ar";

let mockLanguage: "en" | "ar" = "ar";

function lookupKey(obj: Record<string, unknown>, key: string): string | undefined {
  const parts = key.split(".");
  let current: unknown = obj;
  for (const part of parts) {
    if (!current || typeof current !== "object" || !(part in current)) return undefined;
    current = (current as Record<string, unknown>)[part];
  }
  return typeof current === "string" ? current : undefined;
}

vi.mock("@core/providers/i18n-provider", () => ({
  useI18n: () => ({
    language: mockLanguage,
    direction: mockLanguage === "ar" ? "rtl" : "ltr",
    t: (key: string, params?: Record<string, string | number>) => {
      const dict = mockLanguage === "ar" ? overviewAr : overviewEn;
      let val = lookupKey(dict as unknown as Record<string, unknown>, key) ?? key;
      if (params) {
        for (const [k, v] of Object.entries(params)) {
          val = val.replace(new RegExp(`\\{${k}\\}`, "g"), String(v));
        }
      }
      return val;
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
});
