import React from "react";
import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { CrudCardGridSection } from "./CrudCardGridSection";
import { CrudSplitPaneSection } from "./CrudSplitPaneSection";

vi.mock("@core/providers/i18n-provider", () => ({
  useI18n: () => ({
    t: (key: string, params?: Record<string, any>) => params?.defaultValue ?? key,
    language: "en",
    direction: "ltr",
  }),
}));

describe("CrudCardGridSection & CrudSplitPaneSection visual consistency", () => {
  it("applies tabular-nums and logical alignment to numeric columns in CrudCardGridSection", () => {
    render(
      <CrudCardGridSection
        items={[{ id: "1", title: "Facility A", revenue: "12,400", capacity: 32 }]}
        columns={[
          { key: "title", label: "Facility" },
          { key: "revenue", label: "Revenue", numeric: true, align: "end" },
          { key: "capacity", label: "Capacity" },
        ]}
      />,
    );

    const revenueNode = screen.getByText("12,400");
    expect(revenueNode.className).toContain("tabular-nums");
    expect(revenueNode.className).toContain("text-end");

    const capacityNode = screen.getByText("32");
    expect(capacityNode.className).toContain("tabular-nums");
  });

  it("renders calm active accent rail and tabular-nums in CrudSplitPaneSection", () => {
    const onSelectId = vi.fn();
    render(
      <CrudSplitPaneSection
        items={[
          { id: "1", title: "Record One", total: "450.00" },
          { id: "2", title: "Record Two", total: "920.00" },
        ]}
        columns={[
          { key: "title", label: "Title" },
          { key: "total", label: "Total", numeric: true, align: "end" },
        ]}
        selectedId="1"
        onSelectId={onSelectId}
      />,
    );

    const firstRowButton = screen.getByRole("button", { name: "Record One" });
    expect(firstRowButton).toHaveAttribute("aria-pressed", "true");
    expect(firstRowButton.className).toContain("border-nx-accent");
    expect(firstRowButton.className).toContain("bg-nx-accent-wash");
    expect(firstRowButton.className).toContain("before:bg-nx-accent");

    fireEvent.click(screen.getByRole("button", { name: "Record Two" }));
    expect(onSelectId).toHaveBeenCalledWith("2");

    const totalDetails = screen.getAllByText("450.00");
    expect(totalDetails.some((el) => el.className.includes("tabular-nums"))).toBe(true);
  });

  it("shows explicit missing-selection detail instead of silently falling back to items[0]", () => {
    const onSelectId = vi.fn();
    render(
      <CrudSplitPaneSection
        items={[
          { id: "1", title: "Record One" },
          { id: "2", title: "Record Two" },
        ]}
        columns={[{ key: "title", label: "Title" }]}
        selectedId="deleted-id"
        onSelectId={onSelectId}
      />,
    );

    expect(screen.getByText("Selected item is not in the current view")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "View first item" }));
    expect(onSelectId).toHaveBeenCalledWith("1");
  });

  it("keeps row selection button as a sibling when primary column renders interactive links/buttons", () => {
    const onInnerClick = vi.fn();
    const { container } = render(
      <CrudSplitPaneSection
        items={[{ id: "lead-1", title: "Ada Lovelace" }]}
        columns={[
          {
            key: "title",
            label: "Lead",
            render: (val) => (
              <button type="button" onClick={onInnerClick}>
                {String(val)}
              </button>
            ),
          },
        ]}
        selectedId="lead-1"
        onSelectId={vi.fn()}
      />,
    );

    expect(container.querySelector("button button")).toBeNull();
    expect(container.querySelector("button a")).toBeNull();
  });
});
