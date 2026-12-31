import React from "react";
import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { StatCard, StatGrid } from "../stat-card";

vi.mock("@core/providers/settings-provider", () => ({
  useSettings: () => ({
    cardStyle: "default",
    hoverEffectType: "none",
    hoverEffectIntensity: "none",
  }),
}));

describe("StatCard and StatGrid", () => {
  it("applies flat-matte featured wash and active aria-pressed state", () => {
    const onClick = vi.fn();
    const { container } = render(
      <StatCard
        label="Collected Revenue"
        value="45,000"
        suffix="SAR"
        featured
        active
        onClick={onClick}
      />,
    );

    const cardEl = container.firstElementChild as HTMLElement;
    expect(cardEl.className).toContain("bg-nx-accent-wash");
    const button = screen.getByRole("button", { name: "Collected Revenue" });
    expect(button).toHaveAttribute("aria-pressed", "true");

    fireEvent.click(button);
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it("renders uniform-height grid items across configured columns", () => {
    const { container } = render(
      <StatGrid
        columns={5}
        items={[
          { id: "1", label: "Total", value: 100, featured: true },
          { id: "2", label: "Active", value: 80, tone: "success" },
          { id: "3", label: "Pending", value: 15, tone: "warning" },
          { id: "4", label: "Overdue", value: 5, tone: "danger" },
          { id: "5", label: "Rate", value: "80%", tone: "info" },
        ]}
      />,
    );

    const grid = container.firstElementChild as HTMLElement;
    expect(grid.className).toContain("grid-cols-1");
    expect(grid.className).toContain("lg:grid-cols-5");
    expect(screen.getByText("Total")).toBeInTheDocument();
    expect(screen.getByText("Rate")).toBeInTheDocument();
  });

  it("renders a sanitized interactive Link overlay for safe relative href and blocks unsafe schemes", () => {
    render(
      <div>
        <StatCard label="Employees" value={42} href="/hrms/employees" />
        <StatCard label="Blocked" value={0} href="javascript:alert(1)" />
      </div>,
    );

    const safeLink = screen.getByRole("link", { name: "Employees" });
    expect(safeLink).toHaveAttribute("href", "/hrms/employees");
    expect(screen.queryByRole("link", { name: "Blocked" })).not.toBeInTheDocument();
  });

  it("wraps signed trend percentage in LTR bdi and keeps Arabic descender clearance on figures", () => {
    render(<StatCard label="إجمالي الطلبات" value="4.9 مليون" trend={{ value: 12.1 }} />);
    const valueEl = screen.getByText("4.9 مليون");
    expect(valueEl.className).toContain("py-0.5");
    expect(valueEl.parentElement?.className).toContain("leading-tight");
    const deltaEl = screen.getByText("+12.1%");
    expect(deltaEl.tagName).toBe("BDI");
    expect(deltaEl).toHaveAttribute("dir", "ltr");
  });
});
