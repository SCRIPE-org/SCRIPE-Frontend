import type { InputHTMLAttributes, ReactNode } from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { AccountingAccountsView } from "./AccountingAccountsView";

const state = vi.hoisted(() => ({
  canView: false, canViewLegalEntities: false, canCreate: true, canUpdate: true, tenant: "tenant-a", legalEntityId: "legal-a", language: "en", direction: "ltr",
  accounts: { data: { items: [{ id: "account-a", code: "1000", nameEn: "Cash", nameAr: "نقدية", accountType: 1, normalBalance: 1, isActive: true, isPostable: false }], totalCount: 1 }, isLoading: false, isError: false, refetch: vi.fn() },
  legalEntities: { data: { items: [{ id: "legal-a", name: "Company" }], totalCount: 1 }, isError: false },
  selectedParent: { data: undefined },
  filters: { rootsOnly: true }, page: 1, search: "", entityPage: 1, entitySearch: "",
  changeFilters: vi.fn(), changeSearch: vi.fn(), changePage: vi.fn(), changeEntityPage: vi.fn(), changeEntitySearch: vi.fn(), selectLegalEntity: vi.fn(),
  create: { isPending: false, mutateAsync: vi.fn() }, update: { isPending: false, mutateAsync: vi.fn() }, searchParents: vi.fn(),
}));
vi.mock("@core/hooks/use-active-tenant-scope", () => ({ useActiveTenantIdSafe: () => "tenant-a" }));
vi.mock("@core/hooks/use-module-locales", () => ({ useModuleLocales: vi.fn() }));
vi.mock("@core/hooks/use-enhanced-toast", () => ({ useEnhancedToast: () => ({ success: vi.fn(), error: vi.fn() }) }));
vi.mock("@core/providers/i18n-provider", () => ({ useI18n: () => ({ t: (key: string) => key, language: state.language, direction: state.direction }) }));
vi.mock("../../../../src/presentation/components/FinanceNav", () => ({ FinanceNav: () => <nav data-testid="finance-nav" /> }));
vi.mock("@core/ui/empty-state", () => ({ EmptyState: ({ title, description }: { title: string; description?: string }) => <div><span>{title}</span><span>{description}</span></div> }));
vi.mock("../viewmodels/useAccountingAccountsViewModel", () => ({ useAccountingAccountsViewModel: () => state }));
vi.mock("@core/crud/components/generic-crud-view", () => ({ GenericCrudView: ({ config, viewModel }: { config: { getActions: () => { onClick: (item: unknown) => void }[] }, viewModel: { items: unknown[] } }) => <div>account data<button onClick={() => config.getActions()[0].onClick(viewModel.items[0])}>children</button></div> }));
vi.mock("@core/ui/select", () => ({
  Select: ({ children }: { children: ReactNode }) => <div>{children}</div>,
  SelectContent: ({ children }: { children: ReactNode }) => <div>{children}</div>,
  SelectItem: ({ children }: { children: ReactNode }) => <div>{children}</div>,
  SelectTrigger: ({ children }: { children: ReactNode }) => <div>{children}</div>,
  SelectValue: () => <span />,
}));
vi.mock("@core/ui/button", () => ({ Button: ({ children, onClick }: { children: ReactNode; onClick?: () => void }) => <button onClick={onClick}>{children}</button> }));
vi.mock("@core/ui/input", () => ({ Input: (props: InputHTMLAttributes<HTMLInputElement>) => <input {...props} /> }));
vi.mock("@core/ui/dialog", () => ({
  Dialog: ({ children }: { children: ReactNode }) => <div>{children}</div>,
  DialogContent: ({ children }: { children: ReactNode }) => <div>{children}</div>,
  DialogHeader: ({ children }: { children: ReactNode }) => <div>{children}</div>,
  DialogTitle: ({ children }: { children: ReactNode }) => <div>{children}</div>,
  DialogDescription: ({ children }: { children: ReactNode }) => <div>{children}</div>,
}));
vi.mock("../components/AccountingAccountForm", () => ({ AccountingAccountForm: () => <div>account form</div> }));

describe("AccountingAccountsView", () => {
  it("renders a permission state instead of account data when view permission is missing", () => {
    state.canView = false;
    render(<AccountingAccountsView />);
    expect(screen.getByText("financeAccounts.permission")).toBeTruthy();
    expect(screen.queryByText("account data")).toBeNull();
  });

  it("requires legal entity lookup access before presenting the account list", () => {
    state.canView = true;
    state.canViewLegalEntities = false;
    render(<AccountingAccountsView />);
    expect(screen.getByText("financeAccounts.legalPermission")).toBeTruthy();
    expect(screen.queryByText("account data")).toBeNull();
  });

  it("navigates from a root account to its direct children within the selected entity", () => {
    state.canView = true;
    state.canViewLegalEntities = true;
    state.language = "en";
    state.direction = "ltr";
    state.changeFilters.mockClear();
    render(<AccountingAccountsView />);
    fireEvent.click(screen.getByText("children"));
    expect(state.changeFilters).toHaveBeenCalledWith({ rootsOnly: false, parentAccountId: "account-a" });
    expect(screen.getByRole("button", { name: /1000\s*·\s*Cash/ })).toBeTruthy();
  });

  it("renders account names and layout direction in Arabic", () => {
    state.canView = true;
    state.canViewLegalEntities = true;
    state.language = "ar";
    state.direction = "rtl";
    const { container } = render(<AccountingAccountsView />);
    fireEvent.click(screen.getByText("children"));
    expect(screen.getByRole("button", { name: /1000\s*·\s*نقدية/ })).toBeTruthy();
    expect(container.querySelector('[dir="rtl"]')).toBeTruthy();
  });
});
