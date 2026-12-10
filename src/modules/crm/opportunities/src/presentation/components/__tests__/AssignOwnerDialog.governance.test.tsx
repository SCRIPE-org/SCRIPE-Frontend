import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { useAppStore } from "@core/store/useAppStore";

vi.mock("@core/providers/i18n-provider", () => ({
  useI18n: () => ({
    language: "en",
    t: (key: string) => key,
  }),
}));

vi.mock("@modules/crm", () => ({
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

import { AssignOwnerDialog } from "../AssignOwnerDialog";
import { AssignLeadOwnerDialog } from "@modules/crm/leads/src/presentation/components/AssignLeadOwnerDialog";
import type { CrmOpportunity } from "../../../domain/entities/OpportunityEntity";
import type { CrmLead } from "@modules/crm/leads/src/domain/entities/LeadEntity";

const baseOpportunity = {
  id: "opp-1",
  title: "Stadium Naming Deal",
  stageKey: "negotiation",
  stageLabelEnSnapshot: "Negotiation",
  pipelineId: "pipe-1",
  stageId: "stage-4",
  pipelineVersionSnapshot: 1,
  ownerUserId: "rep-owner-1",
  ownerDisplayName: "Original Rep",
  dealKind: "NewBusiness",
  currencyCode: "SAR",
  status: "Open",
  statusName: "Open",
  createdAt: "2026-12-01T00:00:00Z",
  rowVersion: "v1",
  maskedFieldKeys: [],
} as unknown as CrmOpportunity;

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

describe("Ownership Transfer Danger-Action Governance Dialogs", () => {
  beforeEach(() => {
    useAppStore.setState({
      user: { id: "manager-caller-99", email: "manager@club.org" } as never,
      permissions: ["crm.records.assign"],
      roles: ["SalesManager"] as never,
      isAuthenticated: true,
    });
  });

  it("Opportunity AssignOwnerDialog displays danger alert and blocks cross-owner takeover without >= 5 char reason", async () => {
    const onSubmit = vi.fn().mockResolvedValue(true);
    const onOpenChange = vi.fn();

    render(
      <AssignOwnerDialog
        open={true}
        onOpenChange={onOpenChange}
        opportunity={baseOpportunity}
        onSubmit={onSubmit}
      />,
    );

    const ownerInput = screen.getByTestId("assign-owner-id");
    fireEvent.change(ownerInput, { target: { value: "rep-target-2" } });

    expect(screen.getByTestId("assign-owner-danger-alert")).toBeInTheDocument();

    // Empty / < 5 chars reason must block submission
    const reasonBox = screen.getByPlaceholderText("crmOpportunities.dialogs.assign.dangerReasonPlaceholder");
    fireEvent.change(reasonBox, { target: { value: "abc" } });
    fireEvent.submit(reasonBox.closest("form")!);

    await waitFor(() => {
      expect(screen.getByText("crmOpportunities.dialogs.assign.dangerReasonRequiredError")).toBeInTheDocument();
    });
    expect(onSubmit).not.toHaveBeenCalled();

    // Valid >= 5 chars reason succeeds
    fireEvent.change(reasonBox, { target: { value: "Territory rebalance approved" } });
    fireEvent.submit(reasonBox.closest("form")!);

    await waitFor(() => {
      expect(onSubmit).toHaveBeenCalledWith(
        expect.objectContaining({
          opportunityId: "opp-1",
          ownerUserId: "rep-target-2",
          assignmentReason: "Territory rebalance approved",
        }),
      );
    });
  });

  it("Opportunity AssignOwnerDialog allows self-handoff with optional empty reason", async () => {
    useAppStore.setState({
      user: { id: "rep-owner-1", email: "rep@club.org" } as never,
      permissions: ["crm.records.assign"],
      roles: ["SalesRep"] as never,
      isAuthenticated: true,
    });

    const onSubmit = vi.fn().mockResolvedValue(true);
    render(
      <AssignOwnerDialog
        open={true}
        onOpenChange={vi.fn()}
        opportunity={baseOpportunity}
        onSubmit={onSubmit}
      />,
    );

    fireEvent.change(screen.getByTestId("assign-owner-id"), { target: { value: "rep-target-2" } });
    expect(screen.queryByTestId("assign-owner-danger-alert")).toBeNull();
    expect(screen.getByTestId("assign-owner-visibility-warning")).toBeInTheDocument();

    const submitBtn = screen.getByRole("button", { name: "crmOpportunities.dialogs.assign.submit" });
    fireEvent.submit(submitBtn.closest("form")!);

    await waitFor(() => {
      expect(onSubmit).toHaveBeenCalledWith(
        expect.objectContaining({
          opportunityId: "opp-1",
          ownerUserId: "rep-target-2",
        }),
      );
    });
  });

  it("Lead AssignLeadOwnerDialog displays danger alert and requires >= 5 char reason on cross-owner takeover", async () => {
    const onSubmit = vi.fn().mockResolvedValue(true);

    render(
      <AssignLeadOwnerDialog
        open={true}
        onOpenChange={vi.fn()}
        lead={baseLead}
        onSubmit={onSubmit}
      />,
    );

    fireEvent.change(screen.getByTestId("lead-assign-owner"), { target: { value: "rep-target-2" } });
    expect(screen.getByTestId("lead-assign-owner-danger-alert")).toBeInTheDocument();

    const submitBtn = screen.getByRole("button", { name: "crmLeads.assign.submit" });
    fireEvent.submit(submitBtn.closest("form")!);

    await waitFor(() => {
      expect(screen.getByText("crmLeads.assign.dangerReasonRequiredError")).toBeInTheDocument();
    });
    expect(onSubmit).not.toHaveBeenCalled();

    const reasonBox = screen.getByPlaceholderText("crmLeads.assign.dangerReasonPlaceholder");
    fireEvent.change(reasonBox, { target: { value: "Escalating inbound lead to enterprise desk" } });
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
