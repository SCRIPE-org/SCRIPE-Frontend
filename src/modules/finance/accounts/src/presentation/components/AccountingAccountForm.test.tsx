import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { AccountingAccountForm } from "./AccountingAccountForm";
import type { AccountingAccount } from "../../domain/entities/AccountingAccount";

vi.mock("@core/providers/i18n-provider", () => ({ useI18n: () => ({ t: (key: string) => key }) }));
vi.mock("@core/ui/forms/generic-form", () => ({
  GenericForm: ({ onSubmit }: { onSubmit: (values: Record<string, unknown>) => Promise<void> }) => (
    <button onClick={() => onSubmit({ code: " 1000 ", nameEn: " Cash ", nameAr: " نقدية ", accountType: "1", normalBalance: "1", parentAccountId: "parent", isPostable: true, isActive: false })}>submit</button>
  ),
}));

describe("AccountingAccountForm", () => {
  it("keeps the selected legal entity and concurrency version on edit", async () => {
    const submit = vi.fn().mockResolvedValue(undefined);
    const account: AccountingAccount = { id: "account", code: "1000", nameEn: "Cash", nameAr: "نقدية", legalEntityId: "legal", parentAccountId: "parent", accountType: 1, normalBalance: 1, isPostable: true, isActive: true, rowVersion: 7 };
    render(<AccountingAccountForm legalEntityId="legal" account={account} searchParents={vi.fn()} onSubmit={submit} onCancel={vi.fn()} />);
    fireEvent.click(screen.getByText("submit"));
    await waitFor(() => expect(submit).toHaveBeenCalledWith(expect.objectContaining({
      legalEntityId: "legal", rowVersion: 7, isActive: false, code: "1000", accountType: 1,
    })));
  });
});
