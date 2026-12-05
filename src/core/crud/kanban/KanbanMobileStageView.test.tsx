import React from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { GenericWorkflowKanban } from "./GenericWorkflowKanban";
import type { WorkflowKanbanConfig, WorkflowKanbanStageConfig } from "./types";

interface DealItem {
  id: string;
  title: string;
  stageKey: string;
  amount?: number;
}

const stages: WorkflowKanbanStageConfig<DealItem>[] = [
  {
    stageKey: "qualified",
    label: "Qualified",
    category: "todo",
    headerSummary: (list) => (
      <span>SAR {list.reduce((sum, x) => sum + (x.amount ?? 0), 0).toLocaleString()}</span>
    ),
  },
  {
    stageKey: "proposal",
    label: "Proposal",
    category: "in_progress",
    headerSummary: (list) => (
      <span>SAR {list.reduce((sum, x) => sum + (x.amount ?? 0), 0).toLocaleString()}</span>
    ),
  },
  {
    stageKey: "negotiation",
    label: "Negotiation",
    category: "in_progress",
  },
  {
    stageKey: "won",
    label: "Won",
    category: "done",
  },
];

const items: DealItem[] = [
  { id: "d1", title: "Academy Expansion", stageKey: "qualified", amount: 450000 },
  { id: "d2", title: "Venue Booking Platform", stageKey: "proposal", amount: 1200000 },
  { id: "d3", title: "Facility Management", stageKey: "proposal", amount: 850000 },
  { id: "d4", title: "Multi-Sport Academy", stageKey: "won", amount: 2750000 },
];

function installMatchMediaMock(initialMobile: boolean) {
  let mobile = initialMobile;
  const listeners = new Set<(e: MediaQueryListEvent) => void>();

  window.matchMedia = vi.fn().mockImplementation((query: string) => ({
    get matches() {
      return query.includes("767px") ? mobile : false;
    },
    media: query,
    onchange: null,
    addEventListener: (_ev: string, fn: (e: MediaQueryListEvent) => void) => listeners.add(fn),
    removeEventListener: (_ev: string, fn: (e: MediaQueryListEvent) => void) =>
      listeners.delete(fn),
    addListener: (fn: (e: MediaQueryListEvent) => void) => listeners.add(fn),
    removeListener: (fn: (e: MediaQueryListEvent) => void) => listeners.delete(fn),
    dispatchEvent: vi.fn(),
  }));

  return {
    setMobile(next: boolean) {
      mobile = next;
      const evt = { matches: next, media: "(max-width: 767px)" } as MediaQueryListEvent;
      for (const fn of listeners) fn(evt);
    },
  };
}

describe("GenericWorkflowKanban Desktop Status Bar & Mobile Single-Stage Navigator", () => {
  const originalMatchMedia = window.matchMedia;

  beforeEach(() => {
    installMatchMediaMock(true);
  });

  afterEach(() => {
    window.matchMedia = originalMatchMedia;
  });

  it("renders desktop bottom status bar and dashed stage add button without nx-*/alpha", () => {
    installMatchMediaMock(false);

    const { container } = render(
      <GenericWorkflowKanban
        config={{
          stages,
          stageField: "stageKey",
          hideToolbar: true,
          onAddItemToStage: vi.fn(),
          addItemLabel: "Add opportunity",
          itemLabel: { singular: "opportunity", plural: "opportunities" },
        }}
        items={items}
      />,
    );

    expect(screen.getByTestId("kanban-desktop-board").className).toContain("items-stretch");
    const statusBar = screen.getByTestId("kanban-status-bar");
    expect(statusBar).toHaveTextContent("4 opportunities · 4 stages");
    expect(statusBar).toHaveTextContent("Grouped by stage");

    const addBtn = screen.getByTestId("kanban-stage-add-btn-qualified");
    expect(addBtn.className).toContain("border-dashed");
    expect(addBtn.className).toContain("var(--nx-line)");
    expect(container.innerHTML).not.toContain("border-nx-line/");
  });

  it("renders ONE active stage on < md with prev/next steppers, stage picker bottom sheet, and quick-add", async () => {
    const onAddItemToStage = vi.fn();

    render(
      <GenericWorkflowKanban
        config={{
          stages,
          stageField: "stageKey",
          hideToolbar: true,
          onAddItemToStage,
          addItemLabel: "Add opportunity",
          itemLabel: { singular: "opportunity", plural: "opportunities" },
        }}
        items={items}
      />,
    );

    const mobileView = screen.getByTestId("kanban-mobile-stage-view");
    expect(mobileView).toHaveAttribute("data-active-stage", "qualified");
    expect(screen.queryByTestId("kanban-column-qualified")).toBeNull();

    expect(screen.getByText("Academy Expansion")).toBeInTheDocument();
    expect(screen.queryByText("Venue Booking Platform")).toBeNull();
    expect(screen.getByTestId("kanban-mobile-stage-header")).toHaveTextContent("Stage 1 of 4");
    expect(screen.getByTestId("kanban-mobile-stage-prev")).toBeDisabled();

    const statusBar = screen.getByTestId("kanban-status-bar");
    expect(statusBar).toHaveTextContent("4 opportunities · 4 stages");
    expect(statusBar).toHaveTextContent("Select a stage to browse");

    fireEvent.click(screen.getByTestId("kanban-mobile-stage-next"));
    expect(mobileView).toHaveAttribute("data-active-stage", "proposal");
    expect(screen.getByTestId("kanban-mobile-stage-header")).toHaveTextContent("SAR 2,050,000");
    expect(screen.getByTestId("kanban-mobile-stage-header")).toHaveTextContent("Stage 2 of 4");
    expect(screen.getByText("Venue Booking Platform")).toBeInTheDocument();
    expect(screen.getByText("Facility Management")).toBeInTheDocument();

    fireEvent.click(screen.getByTestId("kanban-mobile-add-btn-proposal"));
    expect(onAddItemToStage).toHaveBeenCalledWith("proposal");

    fireEvent.click(screen.getByTestId("kanban-mobile-stage-picker-trigger"));
    const pickerSheet = await screen.findByTestId("kanban-stage-picker-sheet");
    expect(within(pickerSheet).getByText("Select stage")).toBeInTheDocument();

    const wonOption = within(pickerSheet).getByTestId("kanban-stage-picker-option-won");
    fireEvent.click(wonOption);

    await waitFor(() => {
      expect(screen.getByTestId("kanban-mobile-stage-view")).toHaveAttribute(
        "data-active-stage",
        "won",
      );
    });
    expect(screen.getByText("Multi-Sport Academy")).toBeInTheDocument();
    expect(screen.getByTestId("kanban-mobile-stage-next")).toBeDisabled();
  });

  it("opens Move-to-stage bottom sheet honoring 3-state transition validation and card click isolation", async () => {
    const onCardNavigate = vi.fn();
    const onMoveItem = vi.fn();
    const evaluateDropTarget = vi.fn((_item: DealItem, targetStageKey: string) => {
      if (targetStageKey === "negotiation") {
        return {
          state: "allowed_screen_required" as const,
          actionLabel: "\u24D8 Pricing Review",
        };
      }
      if (targetStageKey === "won") {
        return {
          state: "blocked" as const,
          reason: "Requires negotiation first",
        };
      }
      return { state: "allowed_instant" as const };
    });

    const config: WorkflowKanbanConfig<DealItem> = {
      stages,
      stageField: "stageKey",
      hideToolbar: true,
      evaluateDropTarget,
      onMoveItem,
      renderCard: (deal) => (
        <button
          type="button"
          data-testid={`mobile-deal-${deal.id}`}
          onClick={() => onCardNavigate(deal.id)}
        >
          {deal.title}
        </button>
      ),
    };

    render(
      <GenericWorkflowKanban
        config={config}
        items={items}
        columns={[
          { key: "title", label: "Deal" },
          {
            key: "amount",
            label: "Value",
            numeric: true,
            render: (val) => `SAR ${Number(val).toLocaleString()}`,
          },
        ]}
      />,
    );

    const customWrap = screen.getByTestId("kanban-mobile-custom-card-wrap");
    expect(customWrap.className).toContain("[&>*>*:first-child]:pe-11");

    const moveTrigger = screen.getByTestId("kanban-mobile-move-trigger-d1");
    fireEvent.click(moveTrigger);
    expect(onCardNavigate).not.toHaveBeenCalled();

    const sheet = await screen.findByTestId("kanban-move-stage-sheet");
    expect(within(sheet).getByText("Move to stage")).toBeInTheDocument();
    expect(within(sheet).getByText("Academy Expansion")).toBeInTheDocument();
    expect(within(sheet).getByText("SAR 450,000")).toBeInTheDocument();

    const currentOpt = within(sheet).getByTestId("kanban-mobile-move-option-qualified");
    expect(currentOpt).toHaveAttribute("data-drop-state", "current");
    expect(currentOpt).toHaveTextContent("Current");
    expect(currentOpt.className).toContain("bg-nx-accent-wash");

    const blockedOpt = within(sheet).getByTestId("kanban-mobile-move-option-won");
    expect(blockedOpt).toBeDisabled();
    expect(blockedOpt).toHaveAttribute("data-drop-state", "blocked");
    expect(blockedOpt).toHaveTextContent("Requires negotiation first");
    fireEvent.click(blockedOpt);
    expect(onMoveItem).not.toHaveBeenCalled();

    const screenOpt = within(sheet).getByTestId("kanban-mobile-move-option-negotiation");
    expect(screenOpt).toHaveAttribute("data-drop-state", "allowed_screen_required");
    expect(screenOpt).toHaveTextContent("Pricing Review");
    expect(screenOpt.textContent).not.toContain("\u24D8");
    fireEvent.click(screenOpt);

    expect(onMoveItem).toHaveBeenCalledWith(
      items[0],
      "negotiation",
      expect.objectContaining({
        state: "allowed_screen_required",
        actionLabel: "\u24D8 Pricing Review",
      }),
    );
  });

  it("responds dynamically to breakpoint changes and hides mobile mutations when read-only", () => {
    const mq = installMatchMediaMock(false);

    const { rerender } = render(
      <GenericWorkflowKanban
        config={{
          stages,
          stageField: "stageKey",
          isReadOnly: false,
          onMoveItem: vi.fn(),
          onAddItemToStage: vi.fn(),
        }}
        items={items}
      />,
    );

    expect(screen.getByTestId("kanban-desktop-board")).toBeInTheDocument();
    expect(screen.queryByTestId("kanban-mobile-stage-view")).toBeNull();

    act(() => {
      mq.setMobile(true);
    });

    expect(screen.getByTestId("kanban-mobile-stage-view")).toBeInTheDocument();
    expect(screen.queryByTestId("kanban-desktop-board")).toBeNull();

    rerender(
      <GenericWorkflowKanban
        config={{
          stages,
          stageField: "stageKey",
          isReadOnly: true,
          onMoveItem: vi.fn(),
          onAddItemToStage: vi.fn(),
        }}
        items={items}
      />,
    );

    expect(screen.queryByTestId("kanban-mobile-move-trigger-d1")).toBeNull();
    expect(screen.queryByTestId("kanban-mobile-add-btn-qualified")).toBeNull();
  });
});
