import React from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { CrudStatusTabs } from "./crud-status-tabs";

let mockDirection: "ltr" | "rtl" = "ltr";

vi.mock("../hooks/useCrudI18n", () => ({
  useCrudI18n: () => ({
    t: (key: string, params?: Record<string, any>) => params?.defaultValue ?? key,
    direction: mockDirection,
  }),
}));

describe("CrudStatusTabs", () => {
  const tabs = [
    { key: "all", label: "All", count: 42 },
    { key: "paid", label: "Paid", count: 30, tone: "success" as const },
    { key: "overdue", label: "Overdue", count: 12, tone: "danger" as const },
  ];

  beforeEach(() => {
    mockDirection = "ltr";
  });

  it("renders counted tabs with active state and switches on click", () => {
    const onChange = vi.fn();
    render(<CrudStatusTabs tabs={tabs} activeKey="all" onChange={onChange} />);

    const tablist = screen.getByRole("tablist");
    expect(tablist).toHaveAttribute("dir", "ltr");

    const allTab = screen.getByRole("tab", { name: /All/i });
    const paidTab = screen.getByRole("tab", { name: /Paid/i });
    expect(allTab).toHaveAttribute("aria-selected", "true");
    expect(paidTab).toHaveAttribute("aria-selected", "false");
    const activeCountBadge = screen.getByText("42");
    expect(activeCountBadge).toBeInTheDocument();
    // Active tab uses a neutral raised pill with a restrained accent underline
    // (DESIGN §2.2: Lime is reserved for the primary CTA, not the active filter
    // tab). The count badge on the active tab therefore carries a neutral
    // raised-2 wash, never a lime block.
    expect(activeCountBadge.className).toContain("bg-nx-raised-2");
    expect(activeCountBadge.className).toContain("text-nx-ink-2");
    expect(activeCountBadge.className).not.toContain("bg-nx-accent-fill");

    fireEvent.click(paidTab);
    expect(onChange).toHaveBeenCalledWith("paid");
  });

  it("supports ArrowRight, ArrowLeft, Home, and End keyboard navigation in LTR", () => {
    const onChange = vi.fn();
    render(<CrudStatusTabs tabs={tabs} activeKey="all" onChange={onChange} />);

    const allTab = screen.getByRole("tab", { name: /All/i });
    fireEvent.keyDown(allTab, { key: "ArrowRight" });
    expect(onChange).toHaveBeenCalledWith("paid");

    fireEvent.keyDown(allTab, { key: "End" });
    expect(onChange).toHaveBeenCalledWith("overdue");

    fireEvent.keyDown(allTab, { key: "ArrowLeft" });
    expect(onChange).toHaveBeenCalledWith("overdue");
  });

  it("mirrors ArrowLeft and ArrowRight keyboard navigation when direction is rtl", () => {
    mockDirection = "rtl";
    const onChange = vi.fn();
    render(<CrudStatusTabs tabs={tabs} activeKey="all" onChange={onChange} />);

    const tablist = screen.getByRole("tablist");
    expect(tablist).toHaveAttribute("dir", "rtl");

    const allTab = screen.getByRole("tab", { name: /All/i });
    // In RTL, ArrowLeft advances forward (0 -> 1 = "paid") and ArrowRight moves backward (0 -> 2 = "overdue")
    fireEvent.keyDown(allTab, { key: "ArrowLeft" });
    expect(onChange).toHaveBeenCalledWith("paid");

    fireEvent.keyDown(allTab, { key: "ArrowRight" });
    expect(onChange).toHaveBeenCalledWith("overdue");
  });

  it("renders underline variant with Signal Lime bottom rule, neutral count badge, ReactNode label, and trailingAction", () => {
    const onChange = vi.fn();
    const onCreateView = vi.fn();
    render(
      <CrudStatusTabs
        variant="underline"
        tabs={[
          { key: "all", label: <span>All opportunities</span>, count: 128 },
          { key: "mine", label: "My pipeline", count: 24 },
          { key: "closing", label: "Closing this month", count: 12 },
        ]}
        activeKey="all"
        onChange={onChange}
        trailingAction={
          <button type="button" onClick={onCreateView} aria-label="Save view">
            +
          </button>
        }
      />,
    );

    const tablist = screen.getByRole("tablist");
    expect(tablist.parentElement).toHaveAttribute("data-variant", "underline");
    expect(tablist.parentElement?.className).toContain("border-b");
    expect(tablist.parentElement?.className).toContain("border-nx-line");
    expect(tablist.className).toContain("flex-nowrap");
    expect(tablist.className).toContain("overflow-x-auto");
    expect(tablist.className).toContain("[scrollbar-width:none]");
    expect(tablist.className).toContain("[&::-webkit-scrollbar]:hidden");

    const allTab = screen.getByRole("tab", { name: /All opportunities/i });
    expect(allTab).toHaveAttribute("aria-selected", "true");
    expect(allTab.className).toContain("after:bg-nx-accent-fill");
    expect(allTab.className).toContain("text-nx-ink");
    expect(allTab.className).not.toContain("text-white");

    const countBadge = screen.getByText("128");
    expect(countBadge.className).toContain("bg-nx-raised-2");
    expect(countBadge.className).toContain("text-nx-ink-2");
    expect(countBadge.className).not.toContain("bg-nx-accent-fill");

    const saveBtn = screen.getByRole("button", { name: "Save view" });
    expect(tablist.contains(saveBtn)).toBe(false);
    fireEvent.click(saveBtn);
    expect(onCreateView).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole("tab", { name: /My pipeline/i }));
    expect(onChange).toHaveBeenCalledWith("mine");
  });

  it("skips disabled tabs on click and keyboard navigation", () => {
    const onChange = vi.fn();
    render(
      <CrudStatusTabs
        variant="underline"
        tabs={[
          { key: "first", label: "First" },
          { key: "middle", label: "Middle", disabled: true },
          { key: "last", label: "Last" },
        ]}
        activeKey="first"
        onChange={onChange}
      />,
    );

    const middleTab = screen.getByRole("tab", { name: "Middle" });
    expect(middleTab).toBeDisabled();
    fireEvent.click(middleTab);
    expect(onChange).not.toHaveBeenCalled();

    const firstTab = screen.getByRole("tab", { name: "First" });
    fireEvent.keyDown(firstTab, { key: "ArrowRight" });
    expect(onChange).toHaveBeenCalledWith("last");
  });
});
