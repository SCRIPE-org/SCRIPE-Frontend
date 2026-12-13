import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { AccountingAccountForm } from "./AccountingAccountForm";

vi.mock("@core/providers/permission-provider", () => ({
  usePermissions: () => ({ hasPermission: () => true, hasAnyPermission: () => true, hasAllPermissions: () => true }),
  PermissionGate: ({ children }: { children: unknown }) => children,
}));

globalThis.ResizeObserver ??= class { observe() {} unobserve() {} disconnect() {} } as unknown as typeof ResizeObserver;
if (typeof Element.prototype.scrollIntoView !== "function") Element.prototype.scrollIntoView = () => {};

describe("AccountingAccountForm with GenericForm", () => {
  it("requires bilingual names and submits a scoped account through the real form", async () => {
    const onSubmit = vi.fn().mockResolvedValue(undefined);
    render(<AccountingAccountForm legalEntityId="entity-a" searchParents={vi.fn().mockResolvedValue([])} onSubmit={onSubmit} onCancel={vi.fn()} />);
    const save = screen.getByRole("button", { name: "common.save" });
    fireEvent.click(save);
    expect(onSubmit).not.toHaveBeenCalled();
    fireEvent.change(screen.getByLabelText("financeAccounts.code"), { target: { value: "1000" } });
    fireEvent.change(screen.getByLabelText("financeAccounts.nameEn"), { target: { value: "Cash" } });
    fireEvent.change(screen.getByLabelText("financeAccounts.nameAr"), { target: { value: "نقدية" } });
    fireEvent.click(save);
    await waitFor(() => expect(onSubmit).toHaveBeenCalledWith(expect.objectContaining({
      legalEntityId: "entity-a", code: "1000", nameEn: "Cash", nameAr: "نقدية", accountType: 1, normalBalance: 1, parentAccountId: null,
    })));
  });

  it("supports editing an existing account and preserving Arabic names cleanly", async () => {
    const onSubmit = vi.fn().mockResolvedValue(undefined);
    render(
      <AccountingAccountForm
        legalEntityId="entity-a"
        account={{
          id: "acc-1",
          code: "2100",
          nameEn: "Accounts Payable",
          nameAr: "ذمم دائنة",
          legalEntityId: "entity-a",
          parentAccountId: null,
          accountType: 2,
          normalBalance: 2,
          isPostable: true,
          isActive: true,
          rowVersion: 4,
        }}
        searchParents={vi.fn().mockResolvedValue([])}
        onSubmit={onSubmit}
        onCancel={vi.fn()}
      />,
    );
    fireEvent.change(screen.getByLabelText("financeAccounts.nameAr"), { target: { value: "الموردون" } });
    fireEvent.click(screen.getByRole("button", { name: "common.save" }));
    await waitFor(() =>
      expect(onSubmit).toHaveBeenCalledWith(
        expect.objectContaining({
          legalEntityId: "entity-a",
          code: "2100",
          nameEn: "Accounts Payable",
          nameAr: "الموردون",
          accountType: 2,
          normalBalance: 2,
          rowVersion: 4,
        }),
      ),
    );
  });
});
