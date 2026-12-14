import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { EXPENSES_MOCK_DATA } from "./expenses.test.fixtures";
import { ExpensesOverviewView } from "./ExpensesOverviewView";
import { ExpenseReportsView } from "./ExpenseReportsView";

const mockI18n = vi.hoisted(() => ({
  language: "ar" as "en" | "ar",
  direction: "rtl" as "ltr" | "rtl",
}));

vi.mock("@core/hooks/use-active-tenant-scope", () => ({
  useActiveTenantIdSafe: () => "tenant-1",
}));
vi.mock("@core/hooks/use-module-locales", () => ({
  useModuleLocales: () => {},
}));
vi.mock("@core/hooks/use-permission", () => ({
  usePermission: () => true,
}));
vi.mock("@core/providers/i18n-provider", () => ({
  useI18n: () => ({
    t: (key: string) => key,
    language: mockI18n.language,
    direction: mockI18n.direction,
    isRTL: mockI18n.language === "ar",
  }),
}));
vi.mock("../../../../src/presentation/components/FinanceNav", () => ({
  FinanceNav: () => <nav />,
}));
vi.mock("next/navigation", () => ({
  usePathname: () => "/finance/expenses",
}));
vi.mock("../viewmodels/useExpensesViewModel", () => ({
  useExpenseWorkspaceState: () => ({
    tenant: "tenant-1",
    canViewExpenses: true,
    canViewLegal: true,
    legalEntities: [{ id: "le-1", name: "SCRIPE Egypt" }],
    isLoadingLegal: false,
    legalEntityId: "le-1",
    setLegalEntityId: vi.fn(),
    branches: [{ id: "br-1", name: "Cairo HQ" }],
    departments: [{ id: "dep-1", nameEn: "Operations", nameAr: "العمليات", branchId: "br-1" }],
    categories: [],
    accounts: [],
    periods: [],
  }),
  useExpenseReportsQuery: () => ({
    data: EXPENSES_MOCK_DATA,
    isLoading: false,
    isError: false,
  }),
}));

describe("Expenses Overview & Reports views", () => {
  it("renders KPI figures and RTL workspace direction cleanly", () => {
    mockI18n.language = "ar";
    mockI18n.direction = "rtl";
    render(<ExpensesOverviewView initialLegalEntityId="le-1" />);
    expect(screen.getByText("financeExpenses.workspaceTitle")).toBeInTheDocument();
    expect(screen.getAllByText(/7,280\.00 EGP|٧٬٢٨٠٫٠٠/).length).toBeGreaterThanOrEqual(2);
    expect(screen.getByText("مصروفات مكتبية")).toBeInTheDocument();
  });

  it("renders multi-dimensional reports in English LTR without crashing", () => {
    mockI18n.language = "en";
    mockI18n.direction = "ltr";
    render(<ExpenseReportsView initialLegalEntityId="le-1" />);
    expect(screen.getByText("financeExpenses.reports.reconciledNote")).toBeInTheDocument();
    expect(screen.getByText("Office Expenses")).toBeInTheDocument();
  });
});
