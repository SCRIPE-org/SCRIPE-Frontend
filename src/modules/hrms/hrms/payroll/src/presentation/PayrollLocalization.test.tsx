import React from "react";
import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi, beforeEach } from "vitest";
import { payrollEn } from "../../locales/payroll.en";
import { payrollAr } from "../../locales/payroll.ar";
import {
  PayrollPeriod,
  PayrollRun,
  PayrollEmployeeDetail,
  EmployeePayslip,
} from "../domain/entities/PayrollEntities";
import { PayrollManagementView } from "./views/PayrollManagementView";
import { PayslipModal } from "./components/PayslipModal";
import { EmployeeBreakdownDrawer } from "./components/EmployeeBreakdownDrawer";

let currentLocale: "en" | "ar" = "ar";
let mockVmState: Record<string, unknown> = {};
let mockHasPermission = false;

vi.mock("@core/hooks/use-permission", () => ({
  usePermission: () => mockHasPermission,
  usePermissions: () => ({ has: () => mockHasPermission }),
}));

function translateKey(key: string, params?: Record<string, unknown>): string {
  const dict = currentLocale === "ar" ? payrollAr : payrollEn;
  const subKey = key.replace(/^hrms\.payroll\./, "") as keyof typeof payrollEn;
  const raw = dict[subKey] ?? key;
  if (!params) return raw;
  return Object.entries(params).reduce(
    (acc, [paramKey, paramValue]) => acc.replace(`{${paramKey}}`, String(paramValue)),
    raw,
  );
}

vi.mock("@core/providers/i18n-provider", () => ({
  useI18n: () => ({
    t: (key: string, params?: Record<string, unknown>) => translateKey(key, params),
    direction: currentLocale === "ar" ? "rtl" : "ltr",
    language: currentLocale,
  }),
}));

vi.mock("./viewmodels/usePayrollViewModel", () => ({
  usePayrollViewModel: () => mockVmState,
}));

function buildMockRun(needsReviewCount: number, status: string) {
  const employees = [
    {
      id: "emp-res-1",
      staffMemberId: "staff-1",
      staffName: "سارة محمد إبراهيم",
      employeeCode: "EMP-000002",
      departmentName: undefined,
      wageBasis: "Monthly" as const,
      payableUnits: 30,
      grossEarnings: 21750,
      netPayable: 16567.64,
      requiresReview: needsReviewCount > 0,
    },
  ];

  return new PayrollRun(
    {
      id: "run-1",
      payrollPeriodId: "period-1",
      periodName: "CL November 2026 Payroll",
      title: "November Run",
      status: status as "Draft" | "NeedsReview" | "ReadyForApproval" | "Finalized",
      runNumber: "PR-2026-11-01",
      totalGrossEarnings: 21750,
      totalNetPay: 16567.64,
      totalStaffCount: 4,
      needsReviewCount,
      calculatedAtUtc: "2026-11-28T13:44:00Z",
      finalizedAtUtc: status === "Finalized" ? "2026-11-28T13:44:50Z" : undefined,
      finalizedBy: status === "Finalized" ? "ahlyuser" : undefined,
      paymentReference: "CLOSURE-BANK-2026-11",
      paymentMethod: "BankTransfer",
    },
    employees,
  );
}

function buildVm(needsReviewCount = 4, status = "Finalized") {
  const period = new PayrollPeriod({
    id: "period-1",
    periodName: "CL November 2026 Payroll",
    startDate: "2026-11-01",
    endDate: "2026-11-30",
    status: "Open",
  });

  return {
    periods: [period],
    selectedPeriodId: "period-1",
    setSelectedPeriodId: vi.fn(),
    isLoadingPeriods: false,
    createPeriod: vi.fn(),
    runs: [],
    selectedRun: buildMockRun(needsReviewCount, status),
    isLoadingRuns: false,
    isLoadingRunDetails: false,
    generateDraftRun: vi.fn(),
    recalculateRun: vi.fn(),
    finalizeRun: vi.fn(),
    recordPaymentReference: vi.fn(),
    selectRun: vi.fn(),
    selectedEmployeeDetail: null,
    isLoadingEmployeeDetail: false,
    openEmployeeBreakdown: vi.fn(),
    closeEmployeeBreakdown: vi.fn(),
    selectedPayslip: null,
    isLoadingPayslip: false,
    isPayslipOpen: false,
    openPayslip: vi.fn(),
    closePayslip: vi.fn(),
    isCreatePeriodOpen: false,
    setIsCreatePeriodOpen: vi.fn(),
    isGenerateRunOpen: false,
    setIsGenerateRunOpen: vi.fn(),
    isRecalculateOpen: false,
    setIsRecalculateOpen: vi.fn(),
    isFinalizeOpen: false,
    setIsFinalizeOpen: vi.fn(),
    isRecordPaymentOpen: false,
    setIsRecordPaymentOpen: vi.fn(),
    searchQuery: "",
    setSearchQuery: vi.fn(),
    filterReviewOnly: false,
    setFilterReviewOnly: vi.fn(),
    error: null,
    clearError: vi.fn(),
  };
}

describe("Payroll Localization Regression", () => {
  beforeEach(() => {
    currentLocale = "ar";
    mockVmState = buildVm(4, "Finalized");
  });

  it("maintains full EN/AR key parity in payroll locale files", () => {
    const enKeys = Object.keys(payrollEn).sort();
    const arKeys = Object.keys(payrollAr).sort();
    expect(arKeys).toEqual(enKeys);
    for (const key of arKeys) {
      expect((payrollAr as Record<string, string>)[key].trim().length).toBeGreaterThan(0);
    }
  });

  it("renders all KPI sub-captions and status badges in Arabic without English fallbacks", () => {
    const { container } = render(<PayrollManagementView />);
    const text = container.textContent ?? "";

    expect(text).toContain("عبر 4 موظف");
    expect(text).toContain("صافي الأجر المستحق بعد الاستقطاعات");
    expect(text).toContain("بنود تتطلب انتباه ومراجعة المشرف");
    expect(text).toContain("معتمد نهائياً");
    expect(text).toContain("شهري");

    expect(text).not.toContain("Across 4 staff");
    expect(text).not.toContain("Net payable after withholdings");
    expect(text).not.toContain("Items require supervisor attention");
    expect(text).not.toContain("Zero anomalies flagged");

    expect(text).not.toMatch(/\bhrms\.payroll\.[a-zA-Z0-9_]+\b/);
  });

  it("renders zero-anomalies and Ready table state in Arabic without English fallbacks", () => {
    mockVmState = buildVm(0, "Draft");
    const { container } = render(<PayrollManagementView />);
    const text = container.textContent ?? "";

    expect(text).toContain("لم يتم رصد أي ملاحظات أو تعارضات");
    expect(text).toContain("مسودة");
    expect(text).toContain("جاهز");
    expect(text).not.toContain("Zero anomalies flagged");
    expect(text).not.toContain(">Ready<");
  });

  it("shows Add Payment Reference and unverified notice when PaymentReported, and switches to reconciled notice when Reconciled", () => {
    mockHasPermission = true;
    try {
      const baseRun = buildMockRun(0, "Finalized");

      for (const locale of ["ar", "en"] as const) {
        currentLocale = locale;
        const dict = locale === "ar" ? payrollAr : payrollEn;

        const reportedVm = buildVm(0, "Finalized");
        reportedVm.selectedRun = new PayrollRun(
          {
            ...(baseRun as unknown as { data: Record<string, unknown> }).data,
            paymentStatus: "PaymentReported",
          } as never,
          baseRun.employees,
        );
        mockVmState = reportedVm;

        const reportedView = render(<PayrollManagementView />);
        const reportedText = reportedView.container.textContent ?? "";
        expect(reportedText).toContain(dict.addPaymentReference);
        expect(reportedText).toContain(dict.unverifiedNotice);
        expect(reportedText).not.toContain(dict.reconciledNotice);
        reportedView.unmount();

        const reconciledVm = buildVm(0, "Finalized");
        reconciledVm.selectedRun = new PayrollRun(
          {
            ...(baseRun as unknown as { data: Record<string, unknown> }).data,
            paymentStatus: "Reconciled",
            paymentReference: "FIN-WIRE-999",
          } as never,
          baseRun.employees,
        );
        mockVmState = reconciledVm;

        const reconciledView = render(<PayrollManagementView />);
        const reconciledText = reconciledView.container.textContent ?? "";
        expect(reconciledText).not.toContain(dict.addPaymentReference);
        expect(reconciledText).not.toContain(dict.unverifiedNotice);
        expect(reconciledText).toContain(dict.reconciledNotice);
        reconciledView.unmount();
      }
    } finally {
      mockHasPermission = false;
    }
  });

  it("renders unverified vs reconciled payment status label on PayslipModal in AR and EN", () => {
    const basePayslip = {
      employeeResultId: "res-pay-status",
      payrollRunId: "run-1",
      runNumber: "PR-2026-11-01",
      periodName: "CL November 2026 Payroll",
      startDate: "2026-11-01",
      endDate: "2026-11-30",
      staffMemberId: "staff-1",
      employeeCode: "EMP-000002",
      employeeName: "Sara Mohamed",
      wageBasis: "Monthly",
      grossEarnings: 21750,
      employeeSocialInsurance: 1837,
      incomeTaxWithholding: 2824.61,
      martyrsFund: 10.88,
      authorizedDeductions: 500,
      totalEmployeeWithholdings: 5172.49,
      netPayable: 16577.51,
      employerSocialInsurance: 3131.25,
      runStatus: "Finalized",
      paymentMethod: "BankTransfer",
      paymentReference: "FIN-WIRE-999",
      generatedAtUtc: "2026-11-28T13:44:50Z",
      lineItems: [],
    };

    for (const locale of ["ar", "en"] as const) {
      currentLocale = locale;
      const dict = locale === "ar" ? payrollAr : payrollEn;

      const reportedSlip = render(
        <PayslipModal
          payslip={new EmployeePayslip({ ...basePayslip, paymentStatus: "PaymentReported" })}
          isOpen={true}
          onClose={vi.fn()}
          isLoading={false}
        />,
      );
      const reportedText = reportedSlip.baseElement.textContent ?? "";
      expect(reportedText).toContain(`(${dict.unverifiedStatusLabel})`);
      expect(reportedText).not.toContain(`(${dict.reconciledStatusLabel})`);
      reportedSlip.unmount();

      const reconciledSlip = render(
        <PayslipModal
          payslip={new EmployeePayslip({ ...basePayslip, paymentStatus: "Reconciled" })}
          isOpen={true}
          onClose={vi.fn()}
          isLoading={false}
        />,
      );
      const reconciledText = reconciledSlip.baseElement.textContent ?? "";
      expect(reconciledText).not.toContain(`(${dict.unverifiedStatusLabel})`);
      expect(reconciledText).toContain(`(${dict.reconciledStatusLabel})`);
      reconciledSlip.unmount();
    }
  });

  it("preserves English KPI sub-captions cleanly when locale is EN", () => {
    currentLocale = "en";
    const { container } = render(<PayrollManagementView />);
    const text = container.textContent ?? "";

    expect(text).toContain("Across 4 staff");
    expect(text).toContain("Net payable after withholdings");
    expect(text).toContain("Items require supervisor attention");

    mockVmState = buildVm(0, "Draft");
    const { container: zeroContainer } = render(<PayrollManagementView />);
    expect(zeroContainer.textContent ?? "").toContain("Zero anomalies flagged");
  });

  it("localizes PayslipModal and EmployeeBreakdownDrawer in Arabic without leaked English headings", () => {
    const payslip = new EmployeePayslip({
      employeeResultId: "res-1",
      payrollRunId: "run-1",
      runNumber: "PR-2026-11-01",
      periodName: "CL November 2026 Payroll",
      startDate: "2026-11-01",
      endDate: "2026-11-30",
      staffMemberId: "staff-1",
      employeeCode: "EMP-000002",
      employeeName: "سارة محمد إبراهيم",
      wageBasis: "Monthly",
      grossEarnings: 21750,
      employeeSocialInsurance: 1837,
      incomeTaxWithholding: 2824.61,
      martyrsFund: 10.88,
      authorizedDeductions: 500,
      totalEmployeeWithholdings: 5172.49,
      netPayable: 16577.51,
      employerSocialInsurance: 3131.25,
      runStatus: "Finalized",
      generatedAtUtc: "2026-11-28T13:44:50Z",
      lineItems: [],
    });

    const detail = new PayrollEmployeeDetail({
      id: "res-1",
      payrollRunId: "run-1",
      staffMemberId: "staff-1",
      staffName: "سارة محمد إبراهيم",
      wageBasis: "Monthly",
      baseWageRate: 15000,
      payableUnits: 1,
      grossEarnings: 21750,
      netPayable: 16577.51,
      requiresReview: false,
      calculatedAtUtc: "2026-11-28T13:44:00Z",
      lineItems: [],
    });

    render(<PayslipModal payslip={payslip} isOpen={true} onClose={vi.fn()} isLoading={false} />);
    expect(screen.getByText("طباعة قسيمة الراتب")).toBeInTheDocument();
    expect(screen.getByText("قسيمة راتب رسمية")).toBeInTheDocument();
    expect(screen.getByText("الاستقطاعات والخصومات")).toBeInTheDocument();
    expect(screen.queryByText("Print Payslip")).not.toBeInTheDocument();
    expect(screen.queryByText("Official Payslip")).not.toBeInTheDocument();

    render(
      <EmployeeBreakdownDrawer detail={detail} isOpen={true} onClose={vi.fn()} isLoading={false} />,
    );
    expect(screen.getByText("الصافي")).toBeInTheDocument();
    expect(screen.getAllByText("لم يتم احتساب أي بنود.").length).toBeGreaterThan(0);
  });

  it("formats payroll period and payslip dates with HRMS locale formatter (DEF-QA-010)", () => {
    currentLocale = "en";
    mockVmState = buildVm(0, "Draft");
    const { container, unmount } = render(<PayrollManagementView />);
    const text = container.textContent ?? "";
    expect(text).toContain("CL November 2026 Payroll (01/11/2026 - 30/11/2026)");
    expect(text).toContain("Start Date: 01/11/2026");
    expect(text).toContain("End Date: 30/11/2026");
    // Strip the run number identifier (PR-2026-11-01) so we assert zero raw ISO dates are rendered
    const textWithoutRunNo = text.replace(/PR-2026-11-01/g, "");
    expect(textWithoutRunNo).not.toContain("2026-11-01");
    expect(textWithoutRunNo).not.toContain("2026-11-30");
    unmount();

    const payslip = new EmployeePayslip({
      employeeResultId: "res-2",
      payrollRunId: "run-1",
      runNumber: "PR-2026-11-01",
      periodName: "CL November 2026 Payroll",
      startDate: "2026-11-01",
      endDate: "2026-11-30",
      staffMemberId: "staff-1",
      employeeCode: "EMP-000002",
      employeeName: "Sara Mohamed",
      wageBasis: "Monthly",
      grossEarnings: 21750,
      employeeSocialInsurance: 1837,
      incomeTaxWithholding: 2824.61,
      martyrsFund: 10.88,
      authorizedDeductions: 500,
      totalEmployeeWithholdings: 5172.49,
      netPayable: 16577.51,
      employerSocialInsurance: 3131.25,
      runStatus: "Finalized",
      generatedAtUtc: "2026-11-28T13:44:50Z",
      lineItems: [],
    });

    // Dialog portals to document.body, so query screen/document.body
    const slip = render(
      <PayslipModal payslip={payslip} isOpen={true} onClose={vi.fn()} isLoading={false} />,
    );
    const slipEnText = (slip.baseElement.textContent ?? "").replace(/PR-2026-11-01/g, "");
    expect(slipEnText).toContain("01/11/2026");
    expect(slipEnText).toContain("30/11/2026");
    expect(slipEnText).not.toContain("2026-11-01");
    expect(slipEnText).not.toContain("2026-11-30");
    slip.unmount();

    // Verify NeedsReview & payment method badges are localized in Arabic (DEF-QA-014)
    currentLocale = "ar";
    const needsReviewSlip = new EmployeePayslip({
      employeeResultId: "res-3",
      payrollRunId: "run-1",
      runNumber: "PR-2026-11-01",
      periodName: "CL November 2026 Payroll",
      startDate: "2026-11-01",
      endDate: "2026-11-30",
      staffMemberId: "staff-1",
      employeeCode: "EMP-000002",
      employeeName: "سارة محمد إبراهيم",
      wageBasis: "Monthly",
      grossEarnings: 21750,
      employeeSocialInsurance: 1837,
      incomeTaxWithholding: 2824.61,
      martyrsFund: 10.88,
      authorizedDeductions: 500,
      totalEmployeeWithholdings: 5172.49,
      netPayable: 16577.51,
      employerSocialInsurance: 3131.25,
      runStatus: "NeedsReview",
      paymentMethod: "BankTransfer",
      paymentReference: "REF-123",
      generatedAtUtc: "2026-11-28T13:44:50Z",
      lineItems: [],
    });
    const slipAr = render(
      <PayslipModal payslip={needsReviewSlip} isOpen={true} onClose={vi.fn()} isLoading={false} />,
    );
    const slipArText = slipAr.baseElement.textContent ?? "";
    expect(slipArText).not.toContain("NeedsReview");
    expect(slipArText).not.toContain("BankTransfer");
    slipAr.unmount();

    currentLocale = "ar";
    const { container: arView, unmount: unmountAr } = render(<PayrollManagementView />);
    const arText = (arView.textContent ?? "").replace(/PR-2026-11-01/g, "").replace(/\u200f/g, "");
    expect(arText).not.toContain("2026-11-01");
    expect(arText).not.toContain("2026-11-30");
    expect(arText).toContain("٠١/١١/٢٠٢٦");
    expect(arText).toContain("٣٠/١١/٢٠٢٦");
    unmountAr();
  });
});
