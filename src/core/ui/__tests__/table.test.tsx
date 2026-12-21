import React from "react";
import fs from "node:fs";
import path from "node:path";
import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { Table, TableHeader, TableBody, TableHead, TableRow, TableCell } from "../table";

let mockDirection: "ltr" | "rtl" = "ltr";
let mockSpacingSize = "default";

vi.mock("@core/providers/i18n-provider", () => ({
  useI18n: () => ({
    language: mockDirection === "rtl" ? "ar" : "en",
    direction: mockDirection,
    t: (key: string, params?: Record<string, string | number>) =>
      (params?.defaultValue as string | undefined) ?? key,
  }),
}));

vi.mock("@core/providers/settings-provider", () => ({
  useSettings: () => ({
    spacingSize: mockSpacingSize,
  }),
}));

describe("Table primitives", () => {
  it("always applies the 2px --nx-accent inline-start selection rail even when TableRow receives custom className", () => {
    mockDirection = "ltr";
    mockSpacingSize = "default";

    render(
      <Table>
        <TableHeader>
          <TableRow className="border-b border-nx-line-hi bg-nx-raised hover:bg-nx-raised">
            <TableHead>Opportunity</TableHead>
            <TableHead variant="numeric" sortable sortDirection="asc">
              Value
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          <TableRow selected className="custom-row-hover hover:bg-nx-raised">
            <TableCell>Al Ahly Sporting Club</TableCell>
            <TableCell variant="numeric">1,200,000</TableCell>
          </TableRow>
          <TableRow data-state="selected" className="relative custom-row">
            <TableCell>Zamalek SC</TableCell>
            <TableCell variant="numeric">600,000</TableCell>
          </TableRow>
          <TableRow>
            <TableCell>Default Row</TableCell>
            <TableCell variant="numeric">450,000</TableCell>
          </TableRow>
        </TableBody>
      </Table>,
    );

    const rows = screen.getAllByRole("row");
    const selectedWithProp = rows[1];
    const selectedWithAttr = rows[2];
    const unselectedDefault = rows[3];

    for (const row of [selectedWithProp, selectedWithAttr]) {
      expect(row).toHaveAttribute("data-state", "selected");
      expect(row.className).toContain("data-[state=selected]:bg-nx-accent-wash");
      expect(row.className).toContain(
        "ltr:[&[data-state=selected]>td:first-child]:shadow-[inset_2px_0_0_var(--nx-accent)]",
      );
      expect(row.className).toContain(
        "rtl:[&[data-state=selected]>td:first-child]:shadow-[inset_-2px_0_0_var(--nx-accent)]",
      );
    }

    // Explicit consumer hover:bg-* overrides default hover:bg-nx-hover via customTwMerge;
    // custom className without hover:bg-* retains default hover and transition tokens.
    expect(selectedWithProp.className).toContain("custom-row-hover");
    expect(selectedWithProp.className).toContain("hover:bg-nx-raised");
    expect(selectedWithProp.className).not.toContain("hover:bg-nx-hover");
    expect(selectedWithAttr.className).toContain("hover:bg-nx-hover");
    expect(selectedWithAttr.className).toContain("transition-colors");

    // Default row without className keeps the calm background-only hover
    expect(unselectedDefault.className).toContain("hover:bg-nx-hover");
    expect(unselectedDefault.className).toContain(
      "ltr:[&[data-state=selected]>td:first-child]:shadow-[inset_2px_0_0_var(--nx-accent)]",
    );
  });

  it("styles disabled TableRow with raised token surface instead of opacity-50", () => {
    render(
      <Table>
        <TableBody>
          <TableRow disabled>
            <TableCell>Disabled row</TableCell>
          </TableRow>
        </TableBody>
      </Table>,
    );

    const disabledRow = screen.getByRole("row");
    expect(disabledRow).toHaveAttribute("aria-disabled", "true");
    expect(disabledRow.className).toContain("pointer-events-none");
    expect(disabledRow.className).toContain("bg-nx-raised");
    expect(disabledRow.className).toContain("text-nx-ink-3");
    expect(disabledRow.className).not.toContain("opacity-50");
  });

  it("renders TableHead sentence-case styling, sort state, numeric tabular alignment, and density spacing", () => {
    mockDirection = "rtl";
    mockSpacingSize = "compact";

    const { container } = render(
      <Table>
        <TableHeader sticky>
          <TableRow>
            <TableHead sortable>Name</TableHead>
            <TableHead variant="numeric" sortable sortDirection="desc">
              Amount
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          <TableRow clickable striped>
            <TableCell>Account A</TableCell>
            <TableCell variant="numeric">42,500</TableCell>
          </TableRow>
        </TableBody>
      </Table>,
    );

    const wrapper = container.firstElementChild as HTMLElement;
    expect(wrapper).toHaveAttribute("dir", "rtl");

    const nameHeader = screen.getByRole("columnheader", { name: "Name" });
    expect(nameHeader).toHaveAttribute("aria-sort", "none");
    expect(nameHeader.className).toContain("text-[13px]");
    expect(nameHeader.className).toContain("text-nx-ink-2");
    expect(nameHeader.className).toContain("h-[var(--nx-th-h,2.75rem)]");
    expect(nameHeader.className).not.toContain("uppercase");

    const amountHeader = screen.getByRole("columnheader", { name: "Amount" });
    expect(amountHeader).toHaveAttribute("aria-sort", "descending");
    expect(amountHeader.className).toContain("text-end");
    expect(amountHeader.className).toContain("tabular-nums");
    expect(amountHeader.querySelector("svg")?.getAttribute("class")).toContain("rotate-180");

    const numericCell = screen.getByText("42,500").closest("td");
    expect(numericCell?.className).toContain("text-end");
    expect(numericCell?.className).toContain("tabular-nums");
    expect(numericCell?.className).toContain("py-[var(--nx-td-py,0.75rem)]");
  });

  it("keeps globals.css table styles scoped to [data-scripe-grid-surface] table/cells without stripping toolbar or footer borders", () => {
    const globalsPath = path.resolve(process.cwd(), "src/shell/globals.css");
    const css = fs.readFileSync(globalsPath, "utf-8");
    const tableCss = css.slice(css.indexOf("TABLE STYLES"));
    const normalizedTableCss = tableCss.replace(/\s+/g, " ");

    // Must not use broad `[data-table-style="minimal"] > div {` border-stripping rule
    expect(tableCss).not.toMatch(/\[data-table-style="minimal"\]\s*>\s*div\s*\{/);
    // Must clear table thead & th backgrounds for minimal style
    expect(normalizedTableCss).toContain(
      ':where(:not(html))[data-table-style="minimal"] [data-scripe-grid-surface] table thead th',
    );
    // Must scope compact table style onto [data-scripe-grid-surface] table cells
    expect(normalizedTableCss).toContain(
      ':where(:not(html))[data-table-style="compact"] [data-scripe-grid-surface]:where(:not([data-density="comfortable"])) table td',
    );
    // Root :where(html[data-spacing]) defaults stay zero-specificity so table-level [data-density] wins
    expect(css).toContain(':where(html[data-spacing="compact"])');
    expect(css).toContain("--nx-th-h: 2.25rem;");
    expect(css).toContain("--nx-td-py: 0.5rem;");
    // Must support table-level density override without being outranked by :not(html)
    expect(normalizedTableCss).toContain('[data-scripe-grid-surface][data-density="compact"]');
    expect(normalizedTableCss).toContain('[data-scripe-grid-surface][data-density="comfortable"]');
    expect(normalizedTableCss).toContain(
      '[data-scripe-grid-surface][data-density="comfortable"] table tbody tr',
    );
    expect(tableCss).not.toMatch(/:not\(html\)[^)]/);
    expect(normalizedTableCss).toContain(':where(:not(html))[data-table-style="compact"]');
    expect(normalizedTableCss).toContain(':where(:not([data-density="comfortable"]))');
    // Must not re-introduce glowing tr:hover box-shadow
    expect(css).not.toMatch(/table\s+tbody\s+tr:hover\s*\{[^}]*box-shadow/);
  });
});
