import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { useAppStore } from "@core/store/useAppStore";

vi.mock("@core/providers/i18n-provider", () => ({
  useI18n: () => ({
    language: "en",
    t: (key: string) => key,
  }),
}));

vi.mock("@modules/crm/shared", () => ({
  CrmEntitySearchSelect: ({
    id,
    value,
    onChange,
  }: {
    id?: string;
    value: string;
    onChange: (val: string) => void;
  }) => (
    <input
      data-testid={id ?? "entity-search-select"}
      value={value}
      onChange={(e) => onChange(e.target.value)}
    />
  ),
}));

import { AssignLeadOwnerDialog } from "../AssignLeadOwnerDialog";
import type { CrmLead } from "../../../domain/entities/LeadEntity";

const baseLead = {
  id: "lead-1",
  title: "Academy Partnership Lead",
  status: "Working",
  statusName: "Working",
  stageKey: "working",
  ownerUserId: "rep-owner-1",
  ownerDisplayName: "Original Rep",
  rowVersion: "v1",
} as unknown as CrmLead;

describe("AssignLeadOwnerDialog Danger-Action Governance", () => {
  beforeEach(() => {
    useAppStore.setState({
      user: { id: "manager-caller-99", email: "manager@club.org" } as never,
      permissions: ["crm.records.assign"],
      roles: ["SalesManager"] as never,
      isAuthenticated: true,
    });
  });

  it("displays danger alert and requires >= 5 char reason on cross-owner takeover", async () => {
    const onSubmit = vi.fn().mockResolvedValue(true);

    render(
      <AssignLeadOwnerDialog
        open={true}
        onOpenChange={vi.fn()}
        lead={baseLead}
        onSubmit={onSubmit}
      />,
    );

    fireEvent.change(screen.getByTestId("lead-assign-owner"), {
      target: { value: "rep-target-2" },
    });
    expect(screen.getByTestId("lead-assign-owner-danger-alert")).toBeInTheDocument();

    const submitBtn = screen.getByRole("button", { name: "crmLeads.assign.submit" });
    fireEvent.submit(submitBtn.closest("form")!);

    await waitFor(() => {
      expect(screen.getByText("crmLeads.assign.dangerReasonRequiredError")).toBeInTheDocument();
    });
    expect(onSubmit).not.toHaveBeenCalled();

    const reasonBox = screen.getByPlaceholderText("crmLeads.assign.dangerReasonPlaceholder");
    fireEvent.change(reasonBox, {
      target: { value: "Escalating inbound lead to enterprise desk" },
    });
    fireEvent.submit(reasonBox.closest("form")!);

    await waitFor(() => {
      expect(onSubmit).toHaveBeenCalledWith(
        expect.objectContaining({
          leadId: "lead-1",
          ownerUserId: "rep-target-2",
          assignmentReason: "Escalating inbound lead to enterprise desk",
        }),
      );
    });
  });
});
