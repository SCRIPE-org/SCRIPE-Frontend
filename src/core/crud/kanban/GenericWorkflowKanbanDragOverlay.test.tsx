import React from "react";
import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";

const dragOverlaySpy = vi.fn();

vi.mock("@dnd-kit/core", () => ({
  DragOverlay: ({
    zIndex,
    children,
  }: {
    zIndex?: number;
    children?: React.ReactNode;
  }) => {
    dragOverlaySpy({ zIndex });
    return (
      <div data-testid="mock-dnd-drag-overlay" data-z-index={zIndex}>
        {children}
      </div>
    );
  },
}));

import { GenericWorkflowKanbanDragOverlay } from "./GenericWorkflowKanbanDragOverlay";

describe("GenericWorkflowKanbanDragOverlay", () => {
  it("uses popover zIndex 1060 and Nexus accent ring tokens instead of zIndex 9999 or ring-primary/*", () => {
    const activeItem = { id: "item-42", title: "Audit Milestone", metric: 500 };

    const { rerender } = render(
      <GenericWorkflowKanbanDragOverlay
        activeItem={activeItem}
        columns={[{ key: "metric", label: "Estimate" }]}
      />
    );

    const overlayWrapper = screen.getByTestId("mock-dnd-drag-overlay");
    expect(overlayWrapper).toHaveAttribute("data-z-index", "1060");
    expect(dragOverlaySpy).toHaveBeenCalledWith({ zIndex: 1060 });

    const overlayCard = screen.getByTestId("kanban-drag-overlay");
    expect(overlayCard.className).toContain("ring-nx-accent");
    expect(overlayCard.innerHTML).toContain("ring-nx-accent");
    expect(overlayCard.innerHTML).not.toContain("ring-primary/");
    expect(overlayCard.innerHTML).not.toContain("9999");

    rerender(
      <GenericWorkflowKanbanDragOverlay
        activeItem={activeItem}
        renderCard={(item) => <div data-testid="overlay-custom-card">{item.title}</div>}
      />
    );

    const customWrap = screen.getByTestId("overlay-custom-card").parentElement;
    expect(customWrap?.className).toContain("ring-nx-accent");
    expect(customWrap?.className).not.toContain("ring-primary/");
  });
});
