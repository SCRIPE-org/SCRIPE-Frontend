import React from "react";
import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { CrmWorkflowRoleActionConfigSection } from "./CrmWorkflowRoleActionConfigSection";
import type { CrmScopedRoleDefinition } from "@modules/crm/shared";

vi.mock("@core/providers/i18n-provider", () => ({
  useI18n: () => ({
    t: (key: string) => key,
    language: "en",
  }),
}));

describe("CrmWorkflowRoleActionConfigSection", () => {
  it("renders target role selector, SLA fields, and ownership transfer checkbox", () => {
    const onPatchConfig = vi.fn();
    const roles: CrmScopedRoleDefinition[] = [
      {
        id: "r-1",
        key: "pipe_role:deal_desk",
        nameEn: "Deal Desk Approver",
        nameAr: "معتمد مكتب الصفقات",
        descriptionEn: "",
        descriptionAr: "",
        memberNames: [],
        permissions: [],
      },
    ];

    render(
      <CrmWorkflowRoleActionConfigSection
        isAr={false}
        configDraft={{
          targetRoleKey: "pipe_role:deal_desk",
          actionTitle: "Review legal redlines",
          dueInDays: "3",
          reassignOwner: "false",
        }}
        crmRoles={roles}
        onPatchConfig={onPatchConfig}
      />,
    );

    expect(screen.getByTestId("rule-role-action-config")).toBeInTheDocument();
    expect(screen.getByTestId("role-action-target-select")).toBeInTheDocument();

    fireEvent.change(screen.getByTestId("role-action-title-input"), {
      target: { value: "Legal sign-off required" },
    });
    expect(onPatchConfig).toHaveBeenCalledWith({ actionTitle: "Legal sign-off required" });

    fireEvent.click(screen.getByTestId("role-action-reassign-checkbox"));
    expect(onPatchConfig).toHaveBeenCalledWith({ reassignOwner: "true" });
  });
});
