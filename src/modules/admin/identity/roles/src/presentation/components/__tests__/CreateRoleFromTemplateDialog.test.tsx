import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";

vi.mock("@core/providers/i18n-provider", () => ({
  useI18n: () => ({
    language: "en",
    t: (key: string, params?: Record<string, unknown>) =>
      params ? `${key}:${JSON.stringify(params)}` : key,
  }),
}));

import { CreateRoleFromTemplateDialog } from "../CreateRoleFromTemplateDialog";
import type { RoleTemplate } from "../../../domain/entities/RoleRequests";

const templates: RoleTemplate[] = [
  {
    key: "crm_sales_manager",
    defaultCode: "CRM_SALES_MANAGER",
    category: "CRM",
    requiredFeatureName: "CRM.Enabled",
    nameEn: "CRM Sales Manager",
    nameAr: "مدير مبيعات CRM",
    descriptionEn: "Team & subordinate pipeline oversight",
    descriptionAr: "إشراف الفريق والمسار",
    readScopeSummary: "managed_teams",
    writeScopeSummary: "managed_teams",
    recommendedForEn: "Sales Managers",
    recommendedForAr: "مديري المبيعات",
    matchedPermissionCount: 42,
  },
  {
    key: "crm_executive_viewer",
    defaultCode: "CRM_EXEC_VIEWER",
    category: "CRM",
    requiredFeatureName: "CRM.Enabled",
    nameEn: "CRM Executive Viewer",
    nameAr: "مشرف تنفيذي",
    descriptionEn: "Tenant-wide read-only oversight",
    descriptionAr: "قراءة شاملة للمستأجر",
    readScopeSummary: "tenant_all",
    writeScopeSummary: "none",
    recommendedForEn: "Executives",
    recommendedForAr: "الإدارة العليا",
    matchedPermissionCount: 14,
  },
];

describe("CreateRoleFromTemplateDialog", () => {
  it("renders Edition templates with Read/Write scope badges and submits customized payload", async () => {
    const onCreateFromTemplate = vi.fn().mockResolvedValue("role-new-1");
    const onOpenChange = vi.fn();

    render(
      <CreateRoleFromTemplateDialog
        open={true}
        onOpenChange={onOpenChange}
        templates={templates}
        tenantId="tenant-1"
        onCreateFromTemplate={onCreateFromTemplate}
      />,
    );

    expect(screen.getByTestId("role-template-card-crm_sales_manager")).toBeInTheDocument();
    expect(screen.getByTestId("role-template-card-crm_executive_viewer")).toBeInTheDocument();

    fireEvent.click(screen.getByTestId("role-template-card-crm_executive_viewer"));

    const nameEnInput = screen.getByLabelText("roles.nameEn");
    fireEvent.change(nameEnInput, { target: { value: "Board Commercial Viewer" } });

    const codeInput = screen.getByLabelText("roles.code");
    fireEvent.change(codeInput, { target: { value: "BOARD_VIEWER" } });

    fireEvent.click(screen.getByTestId("create-role-from-template-submit"));

    await waitFor(() => {
      expect(onCreateFromTemplate).toHaveBeenCalledWith(
        expect.objectContaining({
          templateKey: "crm_executive_viewer",
          nameEn: "Board Commercial Viewer",
          code: "BOARD_VIEWER",
          tenantId: "tenant-1",
        }),
      );
    });
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it("keeps empty draft value when operator clears input with Backspace without snapping back", () => {
    render(
      <CreateRoleFromTemplateDialog
        open={true}
        onOpenChange={vi.fn()}
        templates={templates}
        tenantId="tenant-1"
        onCreateFromTemplate={vi.fn()}
      />,
    );

    const nameEnInput = screen.getByLabelText("roles.nameEn") as HTMLInputElement;
    expect(nameEnInput.value).toBe("CRM Sales Manager");

    fireEvent.change(nameEnInput, { target: { value: "" } });
    expect(nameEnInput.value).toBe("");
  });
});
