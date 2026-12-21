import React from "react";
import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { GenericWorkflowKanban } from "./GenericWorkflowKanban";
import type { WorkflowKanbanConfig, WorkflowKanbanStageConfig } from "./types";

interface TestItem {
  id: string;
  title: string;
  stageKey: string;
  amount?: number;
}

const mockStages: WorkflowKanbanStageConfig<TestItem>[] = [
  {
    stageKey: "discovery",
    label: "Discovery",
    category: "todo",
  },
  {
    stageKey: "qualification",
    label: "Qualification",
    category: "in_progress",
    wipLimit: 5,
  },
  {
    stageKey: "closed_won",
    label: "Closed Won",
    category: "done",
  },
  {
    stageKey: "closed_lost",
    label: "Closed Lost",
    category: "lost",
  },
];

const mockItems: TestItem[] = [
  { id: "deal-1", title: "Deal One", stageKey: "discovery", amount: 10000 },
  { id: "deal-2", title: "Deal Two", stageKey: "qualification", amount: 25000 },
  { id: "deal-3", title: "Deal Three", stageKey: "closed_won", amount: 50000 },
];

describe("GenericWorkflowKanban", () => {
  it("renders all configured stages and cards", () => {
    const config: WorkflowKanbanConfig<TestItem> = {
      stages: mockStages,
      stageField: "stageKey",
    };

    render(<GenericWorkflowKanban config={config} items={mockItems} />);

    expect(screen.getByText("Discovery")).toBeInTheDocument();
    expect(screen.getByText("Qualification")).toBeInTheDocument();
    expect(screen.getByText("Closed Won")).toBeInTheDocument();
    expect(screen.getByText("Closed Lost")).toBeInTheDocument();

    expect(screen.getByText("Deal One")).toBeInTheDocument();
    expect(screen.getByText("Deal Two")).toBeInTheDocument();
    expect(screen.getByText("Deal Three")).toBeInTheDocument();
  });

  it("renders WIP limit indicator in column header", () => {
    const config: WorkflowKanbanConfig<TestItem> = {
      stages: mockStages,
      stageField: "stageKey",
    };

    render(<GenericWorkflowKanban config={config} items={mockItems} />);

    // Qualification column has wipLimit 5 and 1 item -> displays "1 / 5"
    expect(screen.getByText("1 / 5")).toBeInTheDocument();
  });

  it("handles density changes via toolbar buttons", () => {
    const config: WorkflowKanbanConfig<TestItem> = {
      stages: mockStages,
      stageField: "stageKey",
      cardDensity: "standard",
    };

    render(<GenericWorkflowKanban config={config} items={mockItems} />);

    const compactBtn = screen.getByRole("button", { name: /^compact$/i });
    expect(compactBtn).toBeInTheDocument();
    fireEvent.click(compactBtn);
  });

  it("renders and dismisses error messages cleanly", () => {
    const onDismiss = vi.fn();
    const config: WorkflowKanbanConfig<TestItem> = {
      stages: mockStages,
      stageField: "stageKey",
      errorMessage: "Transition rejected by Four-Eyes separation of duties.",
      onDismissError: onDismiss,
    };

    render(<GenericWorkflowKanban config={config} items={mockItems} />);

    expect(
      screen.getByText("Transition rejected by Four-Eyes separation of duties."),
    ).toBeInTheDocument();

    const dismissBtn = screen.getByRole("button", { name: /dismiss error/i });
    fireEvent.click(dismissBtn);
    expect(onDismiss).toHaveBeenCalledTimes(1);
  });

  it("supports smart 3-state Jira Drop Evaluation callback definition", () => {
    const evaluateDropTarget = vi.fn((item: TestItem, targetStageKey: string) => {
      if (targetStageKey === "closed_lost") {
        return {
          state: "allowed_screen_required" as const,
          badgeText: "Requires Loss Reason",
        };
      }
      if (targetStageKey === "closed_won" && item.id === "deal-1") {
        return {
          state: "blocked" as const,
          reason: "Cannot jump directly to Closed Won without Qualification",
        };
      }
      return {
        state: "allowed_instant" as const,
        badgeText: "Instant Move",
      };
    });

    const onMoveItem = vi.fn();

    const config: WorkflowKanbanConfig<TestItem> = {
      stages: mockStages,
      stageField: "stageKey",
      evaluateDropTarget,
      onMoveItem,
    };

    render(<GenericWorkflowKanban config={config} items={mockItems} />);

    // Board renders without crashing
    expect(screen.getByText("4 Stages")).toBeInTheDocument();
    expect(screen.getByText("3 Cards")).toBeInTheDocument();

    // Verify data-testid and data-stage-key attributes on all columns
    expect(screen.getByTestId("kanban-column-discovery")).toHaveAttribute(
      "data-stage-key",
      "discovery",
    );
    expect(screen.getByTestId("kanban-column-qualification")).toHaveAttribute(
      "data-stage-key",
      "qualification",
    );
    expect(screen.getByTestId("kanban-column-closed_won")).toHaveAttribute(
      "data-stage-key",
      "closed_won",
    );
    expect(screen.getByTestId("kanban-column-closed_lost")).toHaveAttribute(
      "data-stage-key",
      "closed_lost",
    );
  });

  it("renders swimlanes with scoped collapse/expand buttons and stage columns", () => {
    const config: WorkflowKanbanConfig<TestItem> = {
      stages: mockStages,
      stageField: "stageKey",
      swimlaneMode: "custom",
      swimlanes: [
        { id: "enterprise", label: "Enterprise Deals", filter: (i) => (i.amount ?? 0) >= 20000 },
        { id: "smb", label: "SMB Deals", filter: (i) => (i.amount ?? 0) < 20000 },
      ],
    };

    render(<GenericWorkflowKanban config={config} items={mockItems} />);

    expect(screen.getByText("Enterprise Deals")).toBeInTheDocument();
    expect(screen.getByText("SMB Deals")).toBeInTheDocument();

    const collapseEnterpriseBtn = screen.getByRole("button", {
      name: /collapse enterprise deals/i,
    });
    expect(collapseEnterpriseBtn).toBeInTheDocument();
    fireEvent.click(collapseEnterpriseBtn);

    const collapseSmbBtn = screen.getByRole("button", { name: /collapse smb deals/i });
    expect(collapseSmbBtn).toBeInTheDocument();
  });

  it("attaches direct full-card drag without GripVertical handle or nested role=button around action buttons", () => {
    const onDelete = vi.fn();
    const config: WorkflowKanbanConfig<TestItem> = {
      stages: mockStages,
      stageField: "stageKey",
    };

    render(
      <GenericWorkflowKanban
        config={config}
        items={mockItems}
        renderRowActionButtons={(item) => (
          <button type="button" onClick={() => onDelete(item.id)}>
            Delete {item.title}
          </button>
        )}
      />,
    );

    expect(screen.queryByRole("button", { name: /^drag /i })).toBeNull();
    const cards = screen.getAllByTestId("kanban-sortable-card");
    expect(cards.length).toBeGreaterThanOrEqual(3);
    expect(cards[0]).toHaveAttribute("aria-roledescription", "sortable");
    expect(cards[0].className).toContain("cursor-grab");
    expect(cards[0].className).toContain("active:cursor-grabbing");

    const actionBtn = screen.getByRole("button", { name: "Delete Deal One" });
    expect(actionBtn.closest("[role='button']")).toBeNull();
    expect(actionBtn.closest("button")).toBe(actionBtn);

    fireEvent.click(actionBtn);
    expect(onDelete).toHaveBeenCalledWith("deal-1");

    const compactBtn = screen.getByRole("button", { name: /^compact$/i });
    const standardBtn = screen.getByRole("button", { name: /^standard$/i });
    expect(standardBtn).toHaveAttribute("aria-pressed", "true");
    fireEvent.click(compactBtn);
    expect(compactBtn).toHaveAttribute("aria-pressed", "true");
    expect(standardBtn).toHaveAttribute("aria-pressed", "false");
  });

  it("renders custom emptyState and stage aria-expanded state cleanly", () => {
    const config: WorkflowKanbanConfig<TestItem> = {
      stages: mockStages,
      stageField: "stageKey",
    };

    render(
      <GenericWorkflowKanban
        config={config}
        items={[]}
        emptyState={<div data-testid="kanban-custom-empty">No matching deals</div>}
      />,
    );

    expect(screen.getByTestId("kanban-custom-empty")).toBeInTheDocument();
    const collapseCol = screen.getByRole("button", { name: "Collapse Discovery" });
    expect(collapseCol).toHaveAttribute("aria-expanded", "true");
    fireEvent.click(collapseCol);
    expect(screen.getByRole("button", { name: "Expand Discovery" })).toHaveAttribute(
      "aria-expanded",
      "false",
    );
  });

  it("renders custom renderCard directly without extra nested border or padding wrapper", () => {
    const config: WorkflowKanbanConfig<TestItem> = {
      stages: mockStages,
      stageField: "stageKey",
      renderCard: (item) => (
        <div data-testid={`custom-card-${item.id}`} className="custom-single-card">
          {item.title}
        </div>
      ),
    };

    render(<GenericWorkflowKanban config={config} items={mockItems} />);

    const customCard = screen.getByTestId("custom-card-deal-1");
    const sortableRoot = customCard.parentElement;
    expect(sortableRoot).toHaveAttribute("data-testid", "kanban-sortable-card");
    expect(sortableRoot?.className).toContain("cursor-grab");
    expect(sortableRoot?.className).not.toContain("border-nx-line");
    expect(sortableRoot?.className).not.toContain("p-1.5");
  });

  it("supports selection highlight, checkbox toggle, Ctrl/Cmd+click toggle, and visual GripVertical indicator", () => {
    const onToggleSelectItem = vi.fn();
    const workflowStages: WorkflowKanbanStageConfig<TestItem>[] = [
      { stageKey: "backlog", label: "Backlog", category: "todo" },
      { stageKey: "review", label: "In Review", category: "in_progress" },
    ];
    const workItems: TestItem[] = [
      { id: "item-1", title: "Capacity Audit", stageKey: "backlog", amount: 1200 },
      { id: "item-2", title: "Security Check", stageKey: "review", amount: 3400 },
    ];

    render(
      <GenericWorkflowKanban
        config={{
          stages: workflowStages,
          stageField: "stageKey",
          selectedIds: ["item-1"],
          onToggleSelectItem,
        }}
        items={workItems}
      />,
    );

    const cards = screen.getAllByTestId("kanban-sortable-card");
    expect(cards[0]).toHaveAttribute("data-selected", "true");
    expect(cards[1]).toHaveAttribute("data-selected", "false");

    const selectedCardSurface = cards[0].querySelector(".card");
    expect(selectedCardSurface?.className).toContain("border-nx-accent-fill");

    const grip = screen.getByTestId("kanban-card-grip-item-1");
    expect(grip).toHaveAttribute("aria-hidden", "true");
    expect(grip.className).toContain("opacity-100");
    expect(screen.queryByRole("button", { name: /^drag /i })).toBeNull();

    const checkbox = screen.getByTestId("kanban-card-select-item-1");
    fireEvent.click(checkbox);
    expect(onToggleSelectItem).toHaveBeenCalledWith("item-1", false);

    fireEvent.click(cards[1], { ctrlKey: true });
    expect(onToggleSelectItem).toHaveBeenCalledWith("item-2", true);
  });

  it("renders accessible stage-move dropdown menu honoring 3-state transition validation and enableKeyboardMove", async () => {
    const onMoveItem = vi.fn();
    const workflowStages: WorkflowKanbanStageConfig<TestItem>[] = [
      { stageKey: "backlog", label: "Backlog", category: "todo" },
      { stageKey: "review", label: "In Review", category: "in_progress" },
      { stageKey: "approval", label: "Approval", category: "done" },
    ];
    const workItems: TestItem[] = [
      { id: "item-1", title: "Schema Migration", stageKey: "backlog" },
    ];

    const evaluateDropTarget = vi.fn((_item: TestItem, targetStageKey: string) => {
      if (targetStageKey === "review") {
        return {
          state: "allowed_screen_required" as const,
          actionLabel: "Review Form",
        };
      }
      if (targetStageKey === "approval") {
        return {
          state: "blocked" as const,
          reason: "Needs review first",
        };
      }
      return { state: "allowed_instant" as const };
    });

    const { rerender } = render(
      <GenericWorkflowKanban
        config={{
          stages: workflowStages,
          stageField: "stageKey",
          evaluateDropTarget,
          onMoveItem,
          enableKeyboardMove: true,
        }}
        items={workItems}
      />,
    );

    const moveTrigger = screen.getByTestId("kanban-card-move-trigger-item-1");
    expect(moveTrigger).toHaveAttribute("aria-label", "Move Schema Migration to stage");
    fireEvent.pointerDown(moveTrigger);
    fireEvent.click(moveTrigger);

    const reviewOption = await screen.findByTestId("kanban-move-option-item-1-review");
    const blockedOption = await screen.findByTestId("kanban-move-option-item-1-approval");

    expect(reviewOption).toHaveTextContent("In Review");
    expect(reviewOption).toHaveTextContent("Review Form");
    expect(blockedOption).toHaveAttribute("aria-disabled", "true");
    expect(blockedOption).toHaveTextContent("Needs review first");

    fireEvent.click(blockedOption);
    expect(onMoveItem).not.toHaveBeenCalled();

    fireEvent.click(reviewOption);
    expect(onMoveItem).toHaveBeenCalledWith(
      workItems[0],
      "review",
      expect.objectContaining({ state: "allowed_screen_required", actionLabel: "Review Form" }),
    );

    rerender(
      <GenericWorkflowKanban
        config={{
          stages: workflowStages,
          stageField: "stageKey",
          evaluateDropTarget,
          onMoveItem,
          enableKeyboardMove: false,
        }}
        items={workItems}
      />,
    );

    expect(screen.queryByTestId("kanban-card-move-trigger-item-1")).toBeNull();
  });

  it("shows pending transition lock state when pendingMoveIds includes card id", () => {
    const workflowStages: WorkflowKanbanStageConfig<TestItem>[] = [
      { stageKey: "backlog", label: "Backlog", category: "todo" },
      { stageKey: "review", label: "In Review", category: "in_progress" },
    ];
    const workItems: TestItem[] = [
      { id: "item-pending", title: "In-Flight Record", stageKey: "backlog" },
    ];

    render(
      <GenericWorkflowKanban
        config={{
          stages: workflowStages,
          stageField: "stageKey",
          pendingMoveIds: ["item-pending"],
          onToggleSelectItem: vi.fn(),
        }}
        items={workItems}
      />,
    );

    const card = screen.getByTestId("kanban-sortable-card");
    expect(card).toHaveAttribute("data-pending-move", "true");
    expect(card).toHaveAttribute("aria-busy", "true");
    expect(card.className).toContain("cursor-wait");
    expect(screen.getByTestId("kanban-card-pending-item-pending")).toBeInTheDocument();
    expect(screen.getByTestId("kanban-card-select-item-pending")).toBeDisabled();
    expect(screen.queryByTestId("kanban-card-move-trigger-item-pending")).toBeNull();
  });

  it("honors hideToolbar while preserving rejected-transition error alert recovery and clean single emptyState", async () => {
    const onMoveItem = vi.fn(() => Promise.reject(new Error("Workflow gate rejected move")));
    const workflowStages: WorkflowKanbanStageConfig<TestItem>[] = [
      { stageKey: "backlog", label: "Backlog", category: "todo" },
      { stageKey: "review", label: "In Review", category: "in_progress" },
    ];
    const workItems: TestItem[] = [
      { id: "item-err", title: "Guarded Record", stageKey: "backlog" },
    ];

    const { rerender } = render(
      <GenericWorkflowKanban
        config={{
          stages: workflowStages,
          stageField: "stageKey",
          hideToolbar: true,
          onMoveItem,
        }}
        items={workItems}
      />,
    );

    expect(screen.queryByTestId("kanban-toolbar")).toBeNull();

    const moveTrigger = screen.getByTestId("kanban-card-move-trigger-item-err");
    fireEvent.pointerDown(moveTrigger);
    fireEvent.click(moveTrigger);

    const reviewOption = await screen.findByTestId("kanban-move-option-item-err-review");
    fireEvent.click(reviewOption);

    await waitFor(() => {
      expect(screen.getByTestId("kanban-error-alert")).toHaveTextContent(
        "Workflow gate rejected move",
      );
    });

    fireEvent.click(screen.getByRole("button", { name: /dismiss error/i }));
    expect(screen.queryByTestId("kanban-error-alert")).toBeNull();

    rerender(
      <GenericWorkflowKanban
        config={{
          stages: [],
          stageField: "stageKey",
          hideToolbar: true,
        }}
        items={[]}
        emptyState={<div data-testid="single-empty-panel">No workflow stages</div>}
      />,
    );

    expect(screen.getAllByTestId("single-empty-panel")).toHaveLength(1);
  });

  it("wires config.onAddItemToStage, addItemLabel, and renderStageActions through GenericWorkflowKanban", () => {
    const onAddItemToStage = vi.fn();
    const workflowStages: WorkflowKanbanStageConfig<TestItem>[] = [
      { stageKey: "backlog", label: "Backlog", category: "todo" },
      { stageKey: "done", label: "Done", category: "done" },
    ];

    render(
      <GenericWorkflowKanban
        config={{
          stages: workflowStages,
          stageField: "stageKey",
          onAddItemToStage,
          addItemLabel: "Create item",
          renderStageActions: (stage) => (
            <button type="button" data-testid={`header-extra-action-${stage.stageKey}`}>
              Options
            </button>
          ),
        }}
        items={[]}
      />,
    );

    expect(screen.getByTestId("header-extra-action-backlog")).toBeInTheDocument();
    fireEvent.click(screen.getByTestId("kanban-stage-quick-add-backlog"));
    expect(onAddItemToStage).toHaveBeenCalledWith("backlog");

    const footerBtn = screen.getByTestId("kanban-stage-add-btn-done");
    expect(footerBtn).toHaveTextContent("Create item");
    fireEvent.click(footerBtn);
    expect(onAddItemToStage).toHaveBeenCalledWith("done");
  });

  it("supports custom renderCard selection border, accessible move menu, and hides mutations when isReadOnly=true", async () => {
    const onMoveItem = vi.fn();
    const workflowStages: WorkflowKanbanStageConfig<TestItem>[] = [
      { stageKey: "backlog", label: "Backlog", category: "todo" },
      { stageKey: "done", label: "Done", category: "done" },
    ];
    const workItems: TestItem[] = [{ id: "rec-1", title: "Inspection Check", stageKey: "backlog" }];

    const { rerender } = render(
      <GenericWorkflowKanban
        config={{
          stages: workflowStages,
          stageField: "stageKey",
          selectedIds: ["rec-1"],
          onToggleSelectItem: vi.fn(),
          onMoveItem,
          onAddItemToStage: vi.fn(),
          renderCard: (item) => <div data-testid={`custom-work-card-${item.id}`}>{item.title}</div>,
        }}
        items={workItems}
      />,
    );

    const customEl = screen.getByTestId("custom-work-card-rec-1");
    const sortableRoot = customEl.parentElement;
    expect(sortableRoot).toHaveAttribute("data-selected", "true");
    expect(sortableRoot?.className).toContain("border-nx-accent-fill");

    const moveTrigger = screen.getByTestId("kanban-card-move-trigger-rec-1");
    fireEvent.pointerDown(moveTrigger);
    fireEvent.click(moveTrigger);

    const doneOption = await screen.findByTestId("kanban-move-option-rec-1-done");
    fireEvent.click(doneOption);
    expect(onMoveItem).toHaveBeenCalledWith(
      workItems[0],
      "done",
      expect.objectContaining({ state: "allowed_instant" }),
    );

    rerender(
      <GenericWorkflowKanban
        config={{
          stages: workflowStages,
          stageField: "stageKey",
          isReadOnly: true,
          onMoveItem,
          onAddItemToStage: vi.fn(),
          renderCard: (item) => <div data-testid={`custom-work-card-${item.id}`}>{item.title}</div>,
        }}
        items={workItems}
      />,
    );

    expect(screen.queryByTestId("kanban-card-move-trigger-rec-1")).toBeNull();
    expect(screen.queryByTestId("kanban-stage-quick-add-backlog")).toBeNull();
    expect(screen.queryByTestId("kanban-stage-add-btn-backlog")).toBeNull();
  });

  it("renders unassigned bucket column for unknown stage keys, blocks moving into it, and announces WIP limit warnings politely", async () => {
    const onMoveItem = vi.fn();
    const onAddItemToStage = vi.fn();
    const workflowStages: WorkflowKanbanStageConfig<TestItem>[] = [
      { stageKey: "todo", label: "To Do", category: "todo" },
      { stageKey: "doing", label: "Doing", category: "in_progress", wipLimit: 1 },
    ];
    const itemsWithUnknown: TestItem[] = [
      { id: "wip-1", title: "Active Card", stageKey: "doing" },
      { id: "orphan-1", title: "Legacy Status Card", stageKey: "legacy_unknown" },
    ];

    render(
      <GenericWorkflowKanban
        config={{
          stages: workflowStages,
          stageField: "stageKey",
          onMoveItem,
          onAddItemToStage,
        }}
        items={itemsWithUnknown}
      />,
    );

    // Unknown stage card stays visible in appended Unassigned column without Add button
    const unassignedCol = screen.getByTestId("kanban-column-__scripe_unassigned__");
    expect(unassignedCol).toBeInTheDocument();
    expect(unassignedCol).toHaveTextContent("Legacy Status Card");
    expect(screen.queryByTestId("kanban-stage-add-btn-__scripe_unassigned__")).toBeNull();
    expect(screen.getByText("3 Stages")).toBeInTheDocument();
    expect(screen.getByText("2 Cards")).toBeInTheDocument();

    // Moving INTO Unassigned is blocked from another stage
    const activeMoveTrigger = screen.getByTestId("kanban-card-move-trigger-wip-1");
    fireEvent.pointerDown(activeMoveTrigger);
    fireEvent.click(activeMoveTrigger);
    const blockedUnassigned = await screen.findByTestId(
      "kanban-move-option-wip-1-__scripe_unassigned__",
    );
    expect(blockedUnassigned).toHaveAttribute("aria-disabled", "true");
    fireEvent.click(blockedUnassigned);
    expect(onMoveItem).not.toHaveBeenCalled();

    // Close menu and move orphan card OUT of Unassigned into WIP-full "doing"
    fireEvent.keyDown(blockedUnassigned, { key: "Escape" });
    const orphanMoveTrigger = screen.getByTestId("kanban-card-move-trigger-orphan-1");
    fireEvent.pointerDown(orphanMoveTrigger);
    fireEvent.click(orphanMoveTrigger);
    const doingOption = await screen.findByTestId("kanban-move-option-orphan-1-doing");
    fireEvent.click(doingOption);

    expect(onMoveItem).toHaveBeenCalledWith(
      itemsWithUnknown[1],
      "doing",
      expect.objectContaining({ state: "allowed_instant" }),
    );
    const liveRegion = screen.getByTestId("kanban-wip-announcement");
    expect(liveRegion).toHaveAttribute("role", "status");
    expect(liveRegion).toHaveAttribute("aria-live", "polite");
    expect(liveRegion).toHaveAttribute("aria-atomic", "true");
    expect(liveRegion).toHaveTextContent(/2 \/ 1/);
  });
});
