import { describe, expect, it, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import { GeneralLedgerView } from "./GeneralLedgerView";

const mockState = vi.hoisted(() => ({
  canView: true,
  canViewLegalEntities: true,
  legalEntityId: "le-1",
  accountingAccountId: "acc-cash",
  language: "ar" as "en" | "ar",
  direction: "rtl" as "ltr" | "rtl",
}));

vi.mock("next/navigation", () => ({ useSearchParams: () => new URLSearchParams() }));
vi.mock("@core/hooks/use-active-tenant-scope", () => ({ useActiveTenantIdSafe: () => "tenant-a" }));
vi.mock("@core/hooks/use-module-locales", () => ({ useModuleLocales: () => {} }));
vi.mock("@core/providers/i18n-provider", () => ({
  useI18n: () => ({ t: (k: string) => k, language: mockState.language, direction: mockState.direction }),
}));
vi.mock("../../../../src/presentation/components/FinanceNav", () => ({ FinanceNav: () => <nav /> }));
vi.mock("../viewmodels/useGeneralLedgerViewModel", () => ({
  useGeneralLedgerViewModel: () => ({
    tenant: "tenant-a",
    ...mockState,
    accountingPeriodId: "",
    fromDate: "",
    toDate: "",
    branchId: "",
    departmentId: "",
    search: "",
    page: 1,
    entityPage: 1,
    entitySearch: "",
    legalEntities: { data: { items: [{ id: "le-1", name: "Egypt Co" }], totalCount: 1 }, isError: false, isLoading: false },
    accounts: { data: { items: [{ id: "acc-cash", code: "1010", nameEn: "Cash", nameAr: "النقدية" }] } },
    periods: { data: { items: [] } },
    branches: { data: { items: [] } },
    departments: { data: { items: [] } },
    ledger: {
      isError: false,
      data: {
        legalEntityId: "le-1",
        accountingAccountId: "acc-cash",
        accountCode: "1010",
        accountNameEn: "Cash",
        accountNameAr: "النقدية",
        accountType: 1,
        normalBalance: 1,
        currencyCode: "EGP",
        openingDebitTotal: 100000,
        openingCreditTotal: 0,
        openingBalance: 100000,
        periodDebitTotal: 0,
        periodCreditTotal: 10000,
        closingBalance: 90000,
        totalCount: 1,
        pageNumber: 1,
        pageSize: 50,
        items: [{
          journalEntryId: "je-2",
          journalLineId: "line-2",
          accountingPeriodId: "p-1",
          periodCode: "2026-01",
          entryNumber: "JE-002",
          entryDate: "2026-01-12",
          description: "Operating Expense",
          currencyCode: "EGP",
          entryStatus: 2,
          lineNumber: 2,
          debitAmount: 0,
          creditAmount: 10000,
          runningBalance: 90000,
        }],
      },
    },
    entryDetail: { data: undefined, isLoading: false },
    selectLegalEntity: vi.fn(),
    selectAccount: vi.fn(),
    changeEntitySearch: vi.fn(),
    changeEntityPage: vi.fn(),
    changePeriod: vi.fn(),
    changeFromDate: vi.fn(),
    changeToDate: vi.fn(),
    changeBranch: vi.fn(),
    changeDepartment: vi.fn(),
    changeSearch: vi.fn(),
    changePage: vi.fn(),
  }),
}));

describe("GeneralLedgerView", () => {
  beforeEach(() => {
    mockState.canView = true;
    mockState.canViewLegalEntities = true;
  });

  it("blocks access when finance.ledger.view is missing", () => {
    mockState.canView = false;
    render(<GeneralLedgerView />);
    expect(screen.getByText("financeLedger.permission")).toBeInTheDocument();
  });

  it("renders opening balance, movements, running balance, and drill-down action", () => {
    render(<GeneralLedgerView />);
    expect(screen.getByText("100000.00 EGP (financeLedger.debitSide)")).toBeInTheDocument();
    expect(screen.getAllByText("90000.00 EGP (financeLedger.debitSide)").length).toBeGreaterThanOrEqual(2);
    expect(screen.getByText("JE-002")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "financeLedger.viewEntry" })).toBeInTheDocument();
  });
});
