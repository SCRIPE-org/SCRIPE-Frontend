import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";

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

import { OpportunitiesBulkAssignDialog } from "../OpportunitiesBulkAssignDialog";

describe("OpportunitiesBulkAssignDialog Audit Governance", () => {
  it("renders danger alert and requires at least 5 chars of audit reason before confirming", async () => {
    const onConfirm = vi.fn().mockResolvedValue(true);
    const onOpenChange = vi.fn();

    render(
      <OpportunitiesBulkAssignDialog
        open={true}
        onOpenChange={onOpenChange}
        selectedCount={3}
        isSubmitting={false}
        onConfirm={onConfirm}
      />,
    );

    expect(screen.getByTestId("bulk-assign-danger-alert")).toBeInTheDocument();

    fireEvent.change(screen.getByTestId("bulk-assign-owner-id"), {
      target: { value: "rep-target-7" },
    });
    fireEvent.change(screen.getByTestId("bulk-assign-team-id"), {
      target: { value: "team-enterprise" },
    });

    const reasonInput = screen.getByTestId("bulk-assign-reason-input");
    fireEvent.change(reasonInput, { target: { value: "abc" } });
    fireEvent.submit(reasonInput.closest("form")!);

    await waitFor(() => {
      expect(
        screen.getByText("crmOpportunities.dialogs.assign.dangerReasonRequiredError"),
      ).toBeInTheDocument();
    });
    expect(onConfirm).not.toHaveBeenCalled();

    fireEvent.change(reasonInput, {
      target: { value: "Q1 regional territory handoff" },
    });
    fireEvent.submit(reasonInput.closest("form")!);

    await waitFor(() => {
      expect(onConfirm).toHaveBeenCalledWith(
        "rep-target-7",
        "team-enterprise",
        "Q1 regional territory handoff",
      );
    });
  });
});
