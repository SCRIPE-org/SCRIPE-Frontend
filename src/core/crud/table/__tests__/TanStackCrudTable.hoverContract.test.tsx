import React from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, within } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";

const mockSettings = {
  hoverEffectType: "none" as "none" | "slide",
  hoverEffectIntensity: "medium" as "none" | "medium",
  spacingSize: "default",
  tableStyle: "default",
};

vi.mock("@core/providers/settings-provider", () => ({
  useSettings: () => mockSettings,
}));

import { TanStackCrudTable } from "../TanStackCrudTable";

describe("TanStackCrudTable row hover contract", () => {
  beforeEach(() => {
    mockSettings.hoverEffectType = "none";
    mockSettings.hoverEffectIntensity = "medium";
  });

  it("suppresses hover background and border brightening when hoverEffectType is none", () => {
    render(
      <TanStackCrudTable
        data={[{ id: "row-1", name: "Alpha" }]}
        columns={[{ key: "name", label: "Name" }]}
      />,
    );

    const table = screen.getByRole("table");
    const bodyRow = within(table).getAllByRole("row")[1];
    expect(bodyRow.className).toContain("hover:bg-transparent");
    expect(bodyRow.className).not.toContain("hover:bg-nx-hover");
    expect(bodyRow.className).not.toContain("hover:border-nx-line-hi");
  });

  it("suppresses hover background and border brightening when hoverEffectIntensity is none", () => {
    mockSettings.hoverEffectType = "slide";
    mockSettings.hoverEffectIntensity = "none";

    render(
      <TanStackCrudTable
        data={[{ id: "row-1", name: "Alpha" }]}
        columns={[{ key: "name", label: "Name" }]}
      />,
    );

    const table = screen.getByRole("table");
    const bodyRow = within(table).getAllByRole("row")[1];
    expect(bodyRow.className).toContain("hover:bg-transparent");
    expect(bodyRow.className).not.toContain("hover:bg-nx-hover");
    expect(bodyRow.className).not.toContain("hover:border-nx-line-hi");
  });

  it("enables hover background and border brightening when hover effects are enabled", () => {
    mockSettings.hoverEffectType = "slide";
    mockSettings.hoverEffectIntensity = "medium";

    render(
      <TanStackCrudTable
        data={[{ id: "row-1", name: "Alpha" }]}
        columns={[{ key: "name", label: "Name" }]}
      />,
    );

    const table = screen.getByRole("table");
    const bodyRow = within(table).getAllByRole("row")[1];
    expect(bodyRow.className).toContain("hover:bg-nx-hover");
    expect(bodyRow.className).toContain("hover:border-nx-line-hi");
  });

  it("keeps loading skeleton rows non-hoverable and non-transitioning", () => {
    mockSettings.hoverEffectType = "slide";
    mockSettings.hoverEffectIntensity = "medium";

    render(<TanStackCrudTable data={[]} columns={[{ key: "name", label: "Name" }]} loading />);

    const table = screen.getByRole("table");
    const skeletonRows = within(table).getAllByRole("row").slice(1);
    expect(skeletonRows.length).toBeGreaterThan(0);
    for (const row of skeletonRows) {
      expect(row.className).toContain("transition-none");
      expect(row.className).toContain("hover:bg-transparent");
      expect(row.className).not.toContain("hover:bg-nx-hover");
    }
  });
});
