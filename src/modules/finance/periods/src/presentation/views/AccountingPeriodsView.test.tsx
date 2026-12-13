import type { ReactNode } from "react";
import { describe, expect, it, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import { AccountingPeriodsView } from "./AccountingPeriodsView";

const mockState = vi.hoisted(() => ({
  canView: true,
  canViewLegalEntities: true,
  canCreate: true,
  canUpdate: true,
  canClose: true,
  canReopen: true,
  canLock: true,
  legalEntityId: "le-1",
  language: "ar" as "en" | "ar",
  direction: "rtl" as "ltr" | "rtl",
}));

vi.mock("@core/hooks/use-active-tenant-scope", () => ({ useActiveTenantIdSafe: () => "tenant-a" }));
vi.mock("@core/hooks/use-enhanced-toast", () => ({ useEnhancedToast: () => ({ success: vi.fn(), error: vi.fn() }) }));
vi.mock("@core/hooks/use-module-locales", () => ({ useModuleLocales: () => {} }));
vi.mock("@core/providers/i18n-provider", () => ({
  useI18n: () => ({ t: (k: string) => k, language: mockState.language, direction: mockState.direction }),
}));
vi.mock("../../../../src/presentation/components/FinanceNav", () => ({ FinanceNav: () => <nav /> }));
vi.mock("@core/crud/components/generic-crud-view", () => ({
  GenericCrudView: ({
    config,
    viewModel,
  }: {
    config: {
      columns: { key: string; render?: (v: unknown, item: unknown) => ReactNode }[];
      getActions: () => { label: string; show?: (item: unknown) => boolean }[];
    };
    viewModel: { items: unknown[] };
  }) => (
    <div>
      {viewModel.items.map((item, idx) => (
        <div key={idx}>
          {config.columns.map((col) => (
            <span key={col.key}>{col.render ? col.render(null, item) : null}</span>
          ))}
          {config
            .getActions()
            .filter((action) => !action.show || action.show(item))
            .map((action) => (
              <button key={action.label}>{action.label}</button>
            ))}
        </div>
      ))}
    </div>
  ),
}));
vi.mock("../viewmodels/useAccountingPeriodsViewModel", () => ({
  useAccountingPeriodsViewModel: () => ({
    tenant: "tenant-a",
    ...mockState,
    legalEntities: { data: { items: [{ id: "le-1", name: "Egypt Co" }], totalCount: 1 }, isError: false, isLoading: false },
    periods: {
      data: {
        items: [
          {
            id: "p-1",
            legalEntityId: "le-1",
            code: "2026-01",
            nameEn: "January 2026",
            nameAr: "يناير 2026",
            fiscalYear: 2026,
            periodNumber: 1,
            startDate: "2026-01-01",
            endDate: "2026-01-31",
            status: 1,
            rowVersion: 1,
          },
        ],
        totalCount: 1,
      },
      isLoading: false,
      isError: false,
      refetch: vi.fn(),
    },
    create: { mutateAsync: vi.fn(), isPending: false },
    update: { mutateAsync: vi.fn(), isPending: false },
    close: { mutateAsync: vi.fn(), isPending: false },
    reopen: { mutateAsync: vi.fn(), isPending: false },
    lock: { mutateAsync: vi.fn(), isPending: false },
    entityPage: 1,
    entitySearch: "",
    page: 1,
    search: "",
    filters: {},
    selectLegalEntity: vi.fn(),
    changeEntitySearch: vi.fn(),
    changeEntityPage: vi.fn(),
    changeSearch: vi.fn(),
    changeFilters: vi.fn(),
    changePage: vi.fn(),
  }),
}));

describe("AccountingPeriodsView", () => {
  beforeEach(() => {
    mockState.canView = true;
    mockState.canViewLegalEntities = true;
  });

  it("blocks access cleanly when finance.periods.view is missing", () => {
    mockState.canView = false;
    render(<AccountingPeriodsView />);
    expect(screen.getByText("financePeriods.permission")).toBeInTheDocument();
  });

  it("renders localized Arabic period names, LTR codes, and open period actions", () => {
    render(<AccountingPeriodsView />);
    expect(screen.getByText("يناير 2026")).toBeInTheDocument();
    expect(screen.getByText("2026-01")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "financePeriods.close" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "financePeriods.lock" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "financePeriods.reopen" })).not.toBeInTheDocument();
  });
});
