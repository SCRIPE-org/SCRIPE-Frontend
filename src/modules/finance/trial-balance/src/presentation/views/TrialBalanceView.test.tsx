import { describe, expect, it, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import { TrialBalanceView } from "./TrialBalanceView";

const mockState = vi.hoisted(() => ({
  canView: true,
  canViewLedger: true,
  canViewLegalEntities: true,
  legalEntityId: "le-1",
  language: "ar" as "en" | "ar",
  direction: "rtl" as "ltr" | "rtl",
}));

vi.mock("@core/hooks/use-active-tenant-scope", () => ({ useActiveTenantIdSafe: () => "tenant-a" }));
vi.mock("@core/hooks/use-module-locales", () => ({ useModuleLocales: () => {} }));
vi.mock("@core/providers/i18n-provider", () => ({
  useI18n: () => ({ t: (k: string) => k, language: mockState.language, direction: mockState.direction }),
}));
vi.mock("../../../../src/presentation/components/FinanceNav", () => ({ FinanceNav: () => <nav /> }));
vi.mock("../viewmodels/useTrialBalanceViewModel", () => ({
  useTrialBalanceViewModel: () => ({
    tenant: "tenant-a",
    ...mockState,
    fiscalYear: "2026",
    accountingPeriodId: "",
    fromDate: "",
    toDate: "",
    branchId: "",
    departmentId: "",
    includeZeroBalances: false,
    includeHierarchy: true,
    entityPage: 1,
    entitySearch: "",
    legalEntities: { data: { items: [{ id: "le-1", name: "Egypt Co" }], totalCount: 1 }, isError: false, isLoading: false },
    periods: { data: { items: [] } },
    branches: { data: { items: [] } },
    departments: { data: { items: [] } },
    trialBalance: {
      isError: false,
      data: {
        legalEntityId: "le-1",
        fiscalYear: 2026,
        currencyCode: "EGP",
        includeZeroBalances: false,
        includeHierarchy: true,
        totalOpeningDebit: 0,
        totalOpeningCredit: 0,
        totalPeriodDebit: 100000,
        totalPeriodCredit: 100000,
        totalClosingDebit: 100000,
        totalClosingCredit: 100000,
        isBalanced: true,
        rows: [
          {
            accountingAccountId: "acc-cash",
            level: 0,
            code: "1010",
            nameEn: "Cash",
            nameAr: "النقدية",
            accountType: 1,
            normalBalance: 1,
            isPostable: true,
            isActive: true,
            openingDebit: 0,
            openingCredit: 0,
            periodDebit: 100000,
            periodCredit: 0,
            closingDebit: 100000,
            closingCredit: 0,
          },
          {
            accountingAccountId: "acc-cap",
            level: 0,
            code: "3010",
            nameEn: "Capital",
            nameAr: "رأس المال",
            accountType: 3,
            normalBalance: 2,
            isPostable: true,
            isActive: true,
            openingDebit: 0,
            openingCredit: 0,
            periodDebit: 0,
            periodCredit: 100000,
            closingDebit: 0,
            closingCredit: 100000,
          },
        ],
      },
    },
    selectLegalEntity: vi.fn(),
    changeEntitySearch: vi.fn(),
    changeEntityPage: vi.fn(),
    changeFiscalYear: vi.fn(),
    changePeriod: vi.fn(),
    changeFromDate: vi.fn(),
    changeToDate: vi.fn(),
    changeBranch: vi.fn(),
    changeDepartment: vi.fn(),
    toggleIncludeZero: vi.fn(),
    toggleIncludeHierarchy: vi.fn(),
  }),
}));

describe("TrialBalanceView", () => {
  beforeEach(() => {
    mockState.canView = true;
    mockState.canViewLegalEntities = true;
  });

  it("blocks access cleanly when finance.trial-balance.view is missing", () => {
    mockState.canView = false;
    render(<TrialBalanceView />);
    expect(screen.getByText("financeTrialBalance.permission")).toBeInTheDocument();
  });

  it("renders six-column balanced totals and ledger drill-down links", () => {
    render(<TrialBalanceView />);
    expect(screen.getByText("financeTrialBalance.balanced")).toBeInTheDocument();
    expect(screen.getByText("1010")).toBeInTheDocument();
    expect(screen.getByText("النقدية")).toBeInTheDocument();
    expect(screen.getAllByText("100000.00 EGP").length).toBeGreaterThanOrEqual(4);
    expect(screen.getAllByRole("link", { name: "financeTrialBalance.viewLedger" })).toHaveLength(2);
  });
});
