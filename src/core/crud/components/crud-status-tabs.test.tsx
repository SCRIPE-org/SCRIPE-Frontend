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
    expect(activeCountBadge.className).toContain("bg-black/10");
    expect(activeCountBadge.className).toContain("text-nx-on-fill");
    expect(activeCountBadge.className).not.toContain("bg-nx-surface");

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
});
