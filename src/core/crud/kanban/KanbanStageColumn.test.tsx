import React from "react";
import { describe, it, expect, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { KanbanStageColumn } from "./KanbanStageColumn";
import type { WorkflowKanbanStageConfig } from "./types";

interface TestItem {
  id: string;
  title: string;
  stageKey: string;
}

const mockStage: WorkflowKanbanStageConfig<TestItem> = {
  stageKey: "negotiation",
  label: "Negotiation",
  category: "in_progress",
  wipLimit: 3,
};

describe("KanbanStageColumn", () => {
  it("renders idle column with data-testid, data-stage-key, data-over-stage=false, data-drop-status", () => {
    render(
      <KanbanStageColumn
        stage={mockStage}
        items={[{ id: "1", title: "Contract Proposal", stageKey: "negotiation" }]}
        activeItem={null}
        activeStageKey={null}
      />,
    );

    const col = screen.getByTestId("kanban-column-negotiation");
    expect(col).toBeInTheDocument();
    expect(col).toHaveAttribute("data-stage-key", "negotiation");
    expect(col).toHaveAttribute("data-over-stage", "false");
    expect(col.className).toContain("w-[256px]");
    expect(col.className).toContain("min-w-[256px]");
    expect(screen.getByText("Negotiation")).toBeInTheDocument();
  });

  it("renders unmistakable dashed drop slot when hovered over by active drag item", () => {
    const activeItem: TestItem = { id: "2", title: "Early Work Item", stageKey: "discovery" };

    render(
      <KanbanStageColumn
        stage={mockStage}
        items={[]}
        activeItem={activeItem}
        activeStageKey="discovery"
        isOverStage={true}
        evaluateDropTarget={() => ({
          state: "allowed_screen_required",
          badgeText: "Transition Screen Required",
        })}
      />,
    );

    const col = screen.getByTestId("kanban-column-negotiation");
    expect(col).toHaveAttribute("data-over-stage", "true");
    expect(col).toHaveAttribute("data-drop-status", "allowed_screen_required");

    const dropSlot = screen.getByTestId("kanban-drop-slot-negotiation");
    expect(dropSlot).toBeInTheDocument();
    expect(dropSlot).toHaveTextContent("Transition Screen Required");
  });

  it("renders blocked drop slot with reason when transition is forbidden", () => {
    const activeItem: TestItem = { id: "2", title: "Early Work Item", stageKey: "discovery" };

    render(
      <KanbanStageColumn
        stage={mockStage}
        items={[]}
        activeItem={activeItem}
        activeStageKey="discovery"
        isOverStage={true}
        evaluateDropTarget={() => ({
          state: "blocked",
          reason: "Separation of duties required",
        })}
      />,
    );

    const col = screen.getByTestId("kanban-column-negotiation");
    expect(col).toHaveAttribute("data-over-stage", "true");
    expect(col).toHaveAttribute("data-drop-status", "blocked");

    const dropSlot = screen.getByTestId("kanban-drop-slot-negotiation");
    expect(dropSlot).toBeInTheDocument();
    expect(dropSlot).toHaveTextContent("Separation of duties required");
  });

  it("renders allowed instant drop badge with Nexus accent color-mix border instead of border-primary/50", () => {
    const activeItem: TestItem = { id: "2", title: "Work Item Beta", stageKey: "discovery" };

    render(
      <KanbanStageColumn
        stage={mockStage}
        items={[]}
        activeItem={activeItem}
        activeStageKey="discovery"
        isOverStage={true}
        evaluateDropTarget={() => ({
          state: "allowed_instant",
          badgeText: "Instant Move",
        })}
      />,
    );

    const headerBadges = screen.getAllByText("Instant Move");
    expect(headerBadges.length).toBeGreaterThanOrEqual(2);
    const headerBadgeEl = headerBadges[0].closest(".badge");
    expect(headerBadgeEl?.className).toContain("var(--nx-accent)");
    expect(headerBadgeEl?.className).not.toContain("border-primary/50");
  });

  it("renders Row 2 header summary + quick-add button, Row 1 stage actions, and bottom footer add button", () => {
    const onAdd = vi.fn();
    const stageWithSummary: WorkflowKanbanStageConfig<TestItem> = {
      ...mockStage,
      headerSummary: (items) => <span data-testid="stage-summary-val">{items.length} active</span>,
    };

    render(
      <KanbanStageColumn
        stage={stageWithSummary}
        items={[{ id: "1", title: "Contract Proposal", stageKey: "negotiation" }]}
        activeItem={null}
        activeStageKey={null}
        onAddItemToStage={onAdd}
        addItemLabel="Add work item"
        renderStageActions={(st) => (
          <button type="button" data-testid={`stage-action-${st.stageKey}`}>
            Stage menu
          </button>
        )}
      />,
    );

    expect(screen.getByTestId("stage-summary-val")).toHaveTextContent("1 active");
    expect(screen.getByTestId("stage-action-negotiation")).toBeInTheDocument();

    const quickAddHeaderBtn = screen.getByTestId("kanban-stage-quick-add-negotiation");
    expect(quickAddHeaderBtn).toHaveAttribute("aria-label", "Add item to Negotiation");
    fireEvent.click(quickAddHeaderBtn);
    expect(onAdd).toHaveBeenCalledWith("negotiation");

    const footerAddBtn = screen.getByTestId("kanban-stage-add-btn-negotiation");
    expect(footerAddBtn).toHaveTextContent("Add work item");
    fireEvent.click(footerAddBtn);
    expect(onAdd).toHaveBeenCalledTimes(2);
    expect(onAdd).toHaveBeenLastCalledWith("negotiation");
  });

  it("hides quick-add triggers when column is disabled (read-only) and toggles via collapsed rail", () => {
    const onAdd = vi.fn();

    const { rerender } = render(
      <KanbanStageColumn
        stage={mockStage}
        items={[{ id: "1", title: "Contract Proposal", stageKey: "negotiation" }]}
        activeItem={null}
        activeStageKey={null}
        disabled={true}
        onAddItemToStage={onAdd}
      />,
    );

    expect(screen.queryByTestId("kanban-stage-quick-add-negotiation")).toBeNull();
    expect(screen.queryByTestId("kanban-stage-add-btn-negotiation")).toBeNull();

    rerender(
      <KanbanStageColumn
        stage={mockStage}
        items={[{ id: "1", title: "Contract Proposal", stageKey: "negotiation" }]}
        activeItem={null}
        activeStageKey={null}
        disabled={false}
        onAddItemToStage={onAdd}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "Collapse Negotiation" }));
    const collapsedRail = screen.getByTestId("kanban-collapsed-rail-negotiation");
    expect(collapsedRail).toBeInTheDocument();
    expect(collapsedRail.tagName).toBe("BUTTON");
    expect(collapsedRail).toHaveAttribute("aria-expanded", "false");
    expect(collapsedRail).not.toHaveAttribute("aria-hidden");
    expect(collapsedRail).toHaveTextContent("Negotiation");

    fireEvent.click(collapsedRail);
    expect(screen.queryByTestId("kanban-collapsed-rail-negotiation")).toBeNull();
    expect(screen.getByRole("button", { name: "Collapse Negotiation" })).toHaveAttribute(
      "aria-expanded",
      "true",
    );
  });

  it("renders a calm min-h-[72px] dashed Drop here hint when empty and editable, and emptyLabel when disabled", () => {
    const { rerender } = render(
      <KanbanStageColumn
        stage={mockStage}
        items={[]}
        activeItem={null}
        activeStageKey={null}
        emptyLabel="No data available"
        onAddItemToStage={vi.fn()}
      />,
    );

    const emptyLane = screen.getByTestId("kanban-empty-lane-negotiation");
    expect(emptyLane).toBeInTheDocument();
    expect(emptyLane).toHaveTextContent("Drop here");
    expect(emptyLane.className).toContain("min-h-[72px]");
    expect(emptyLane.className).toContain("border-dashed");
    expect(emptyLane.className).toContain("var(--nx-line)");
    expect(emptyLane.className).not.toContain("border-nx-line/60");
    expect(screen.getByTestId("kanban-stage-add-btn-negotiation")).toBeInTheDocument();

    rerender(
      <KanbanStageColumn
        stage={mockStage}
        items={[]}
        activeItem={null}
        activeStageKey={null}
        disabled={true}
        emptyLabel="No data available"
      />,
    );

    expect(screen.getByTestId("kanban-empty-lane-negotiation")).toHaveTextContent(
      "No data available",
    );
  });
});
