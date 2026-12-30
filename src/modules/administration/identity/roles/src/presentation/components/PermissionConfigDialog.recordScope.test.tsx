import React from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { PermissionConfigDialog } from "./PermissionConfigDialog";

vi.mock("@core/providers/i18n-provider", () => ({
  useI18n: () => ({
    t: (key: string) => key,
    language: "en",
  }),
}));

vi.mock("@core/hooks/use-permission", () => ({
  usePermission: () => false,
}));

vi.mock("@core/hooks/use-restrictable-custom-field-keys", () => ({
  useRestrictableCustomFieldKeys: () => ({
    keys: [],
    isTruncated: false,
    isLoading: false,
  }),
}));

vi.mock("@core/store/useAppStore", () => ({
  useAppStore: (selector: (s: { user: { tenantId: string } }) => unknown) =>
    selector({ user: { tenantId: "tenant-1" } }),
}));

vi.mock("@core/store/useSudoStore", () => ({
  useSudoStore: {
    getState: () => ({ modalOpen: false }),
  },
}));

describe("PermissionConfigDialog split RecordScope and tenant boundary controls", () => {
  it("renders separate RecordScope and Tenant Boundary sections and saves both axes independently", () => {
    const onSave = vi.fn();
    const onOpenChange = vi.fn();

    render(
      <PermissionConfigDialog
        open
        onOpenChange={onOpenChange}
        permission={{
          id: "perm-crm-opp-read",
          code: "crm.opportunities.read",
          displayName: "View Opportunities",
          resource: "crm.opportunities",
        }}
        currentAssignment={{
          permissionId: "perm-crm-opp-read",
          recordScope: "tenant_all",
          scopeOverride: "own_tenant",
        }}
        allowAllTenants={false}
        onSave={onSave}
      />,
    );

    expect(screen.getByText("role.recordScopeLabel")).toBeInTheDocument();
    expect(screen.getByText("role.tenantBoundaryLabel")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "common.save" }));

    expect(onSave).toHaveBeenCalledWith({
      permissionId: "perm-crm-opp-read",
      scopeOverride: "own_tenant",
      recordScope: "tenant_all",
      restrictedFields: undefined,
    });
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it("maps legacy scopeOverride='own' into recordScope='own' cleanly on open", () => {
    const onSave = vi.fn();

    render(
      <PermissionConfigDialog
        open
        onOpenChange={vi.fn()}
        permission={{
          id: "perm-crm-lead-read",
          code: "crm.leads.read",
          displayName: "View Leads",
          resource: "crm.leads",
        }}
        currentAssignment={{
          permissionId: "perm-crm-lead-read",
          scopeOverride: "own",
        }}
        allowAllTenants={false}
        onSave={onSave}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "common.save" }));

    expect(onSave).toHaveBeenCalledWith(
      expect.objectContaining({
        permissionId: "perm-crm-lead-read",
        recordScope: "own",
      }),
    );
  });

  it("hides unsupported RecordScope controls on non-CRM permissions", () => {
    const onSave = vi.fn();

    render(
      <PermissionConfigDialog
        open
        onOpenChange={vi.fn()}
        permission={{
          id: "perm-customer-accounts-delete",
          code: "customer-accounts.delete",
          displayName: "Delete Customer Accounts",
          resource: "customer-accounts",
        }}
        allowAllTenants={false}
        onSave={onSave}
      />,
    );

    expect(screen.getByText("role.recordScopeNotApplicable")).toBeInTheDocument();
  });
});
