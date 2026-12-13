import type { ReactNode } from "react";
import { describe, expect, it, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import { JournalEntriesView } from "./JournalEntriesView";

const mockState = vi.hoisted(() => ({
  canView: true,
  canViewLegalEntities: true,
  canCreate: true,
  canUpdate: true,
  canApprove: true,
  canPost: true,
  canReverse: true,
  canDelete: true,
  legalEntityId: "le-1",
  language: "ar" as "en" | "ar",
  direction: "rtl" as "ltr" | "rtl",
  items: [{
    id: "je-1", legalEntityId: "le-1", accountingPeriodId: "p-1", periodCode: "2026-01",
    entryNumber: "JE-001", entryDate: "2026-01-10", description: "قيد نقدي", currencyCode: "EGP",
    status: 1, totalDebit: 500, totalCredit: 500, rowVersion: 1,
  }] as unknown[],
}));

vi.mock("@core/hooks/use-active-tenant-scope", () => ({ useActiveTenantIdSafe: () => "tenant-a" }));
vi.mock("@core/hooks/use-enhanced-toast", () => ({ useEnhancedToast: () => ({ success: vi.fn(), error: vi.fn() }) }));
vi.mock("@core/hooks/use-module-locales", () => ({ useModuleLocales: () => {} }));
vi.mock("@core/providers/i18n-provider", () => ({
  useI18n: () => ({ t: (k: string) => k, language: mockState.language, direction: mockState.direction }),
}));
vi.mock("../../../../src/presentation/components/FinanceNav", () => ({ FinanceNav: () => <nav /> }));
vi.mock("@core/crud/components/generic-crud-view", () => ({
  GenericCrudView: ({ config, viewModel }: {
    config: { columns: { key: string; render?: (v: unknown, item: unknown) => ReactNode }[]; getActions: () => { label: string; show?: (item: unknown) => boolean }[] };
    viewModel: { items: unknown[] };
  }) => (
    <div>
      {viewModel.items.map((item, idx) => (
        <div key={idx}>
          {config.columns.map((col) => <span key={col.key}>{col.render ? col.render(null, item) : null}</span>)}
          {config.getActions().filter((a) => !a.show || a.show(item)).map((a) => <button key={a.label}>{a.label}</button>)}
        </div>
      ))}
    </div>
  ),
}));
vi.mock("../viewmodels/useJournalEntriesViewModel", () => ({
  useJournalEntriesViewModel: () => ({
    tenant: "tenant-a",
    ...mockState,
    legalEntities: { data: { items: [{ id: "le-1", name: "Egypt Co" }], totalCount: 1 }, isError: false, isLoading: false },
    branches: { data: { items: [] } },
    departments: { data: { items: [] } },
    journals: {
      data: { items: mockState.items, totalCount: mockState.items.length },
      isLoading: false, isError: false, refetch: vi.fn(),
    },
    periods: { data: { items: [] } },
    postableAccounts: { data: { items: [] } },
    detail: { data: undefined, isLoading: false },
    create: { mutateAsync: vi.fn(), isPending: false },
    update: { mutateAsync: vi.fn(), isPending: false },
    approve: { mutateAsync: vi.fn(), isPending: false },
    post: { mutateAsync: vi.fn(), isPending: false },
    reverse: { mutateAsync: vi.fn(), isPending: false },
    remove: { mutateAsync: vi.fn(), isPending: false },
    entityPage: 1, entitySearch: "", page: 1, search: "", filters: {},
    selectLegalEntity: vi.fn(), changeEntitySearch: vi.fn(), changeEntityPage: vi.fn(),
    changeSearch: vi.fn(), changeFilters: vi.fn(), changePage: vi.fn(),
  }),
}));

describe("JournalEntriesView", () => {
  beforeEach(() => {
    mockState.canView = true;
    mockState.canViewLegalEntities = true;
    mockState.items = [{
      id: "je-1", legalEntityId: "le-1", accountingPeriodId: "p-1", periodCode: "2026-01",
      entryNumber: "JE-001", entryDate: "2026-01-10", description: "قيد نقدي", currencyCode: "EGP",
      status: 1, totalDebit: 500, totalCredit: 500, rowVersion: 1,
    }];
  });

  it("blocks access cleanly when finance.journals.view is missing", () => {
    mockState.canView = false;
    render(<JournalEntriesView />);
    expect(screen.getByText("financeJournals.permission")).toBeInTheDocument();
  });

  it("renders LTR entry numbers, totals, and draft lifecycle actions cleanly", () => {
    render(<JournalEntriesView />);
    expect(screen.getByText("JE-001")).toBeInTheDocument();
    expect(screen.getByText("قيد نقدي")).toBeInTheDocument();
    expect(screen.getByText("500.00 EGP")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "financeJournals.approve" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "financeJournals.post" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "financeJournals.edit" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "financeJournals.delete" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "financeJournals.reverse" })).not.toBeInTheDocument();
  });

  it("renders reverse-only immutability actions for posted journal entries", () => {
    mockState.items = [{
      id: "je-2", legalEntityId: "le-1", accountingPeriodId: "p-1", periodCode: "2026-01",
      entryNumber: "JE-002", entryDate: "2026-01-12", description: "Posted entry", currencyCode: "EGP",
      status: 2, totalDebit: 1000, totalCredit: 1000, rowVersion: 2,
    }];
    render(<JournalEntriesView />);
    expect(screen.getByRole("button", { name: "financeJournals.reverse" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "financeJournals.edit" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "financeJournals.delete" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "financeJournals.approve" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "financeJournals.post" })).not.toBeInTheDocument();
  });
});
