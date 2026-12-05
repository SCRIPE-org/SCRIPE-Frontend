import React from "react";
import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { Building2 } from "lucide-react";
import { PageHeader, type PageHeaderMeta } from "../page-header";

vi.mock("@core/providers/i18n-provider", () => ({
  useI18n: () => ({
    language: "en",
    direction: "ltr",
    t: (key: string, params?: Record<string, string | number>) =>
      (params?.defaultValue as string | undefined) ?? key,
  }),
}));

vi.mock("@core/providers/settings-provider", () => ({
  useSettings: () => ({
    buttonStyle: "default",
    borderRadius: "default",
    animationLevel: "default",
  }),
}));

const sampleMeta: PageHeaderMeta[] = [
  { label: "Open pipeline", value: "SAR 1.84M" },
  { label: "Open deals", value: "42" },
  { label: "Weighted value", value: "SAR 860K" },
  { label: "Win rate", value: "32%" },
];

describe("PageHeader", () => {
  it("preserves default vertical rhythm and non-collapsible meta strip for backward compatibility", () => {
    const { container } = render(
      <PageHeader
        title="Opportunities"
        description="Manage your sales pipeline"
        icon={Building2}
        meta={sampleMeta}
        actions={<button type="button">New opportunity</button>}
      />,
    );

    const header = container.querySelector("header") as HTMLElement;
    expect(header.className).toContain("mb-6");
    expect(header.className).toContain("space-y-4");

    expect(screen.getByText("Open pipeline")).toBeInTheDocument();
    expect(screen.getByText("SAR 1.84M")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /collapse|expand/i })).not.toBeInTheDocument();
  });

  it("applies tighter vertical rhythm when compact is true", () => {
    const { container } = render(
      <PageHeader
        compact
        title="Opportunities"
        description="Manage your sales pipeline"
        icon={Building2}
        meta={sampleMeta}
      />,
    );

    const header = container.querySelector("header") as HTMLElement;
    expect(header.className).toContain("mb-3");
    expect(header.className).toContain("space-y-2.5");
    expect(header.className).not.toContain("mb-6");

    const heading = screen.getByRole("heading", { level: 1, name: "Opportunities" });
    expect(heading.className).toContain("break-words");
    expect(heading.className).not.toContain("truncate");

    const metaCell = screen.getByText("Open pipeline").closest("div") as HTMLElement;
    expect(metaCell.className).toContain("py-2");
  });

  it("supports uncontrolled metaCollapsible with defaultMetaCollapsed and accessible labels", () => {
    render(
      <PageHeader
        compact
        title="Opportunities"
        meta={sampleMeta}
        metaCollapsible
        defaultMetaCollapsed
        metaLabel="Pipeline metrics"
        metaExpandLabel="Show pipeline metrics"
        metaCollapseLabel="Hide pipeline metrics"
      />,
    );

    const expandBtn = screen.getByRole("button", { name: "Show pipeline metrics" });
    expect(expandBtn).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByText("Open pipeline")).not.toBeInTheDocument();

    fireEvent.click(expandBtn);
    const collapseBtn = screen.getByRole("button", { name: "Hide pipeline metrics" });
    expect(collapseBtn).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByText("Open pipeline")).toBeInTheDocument();
    expect(screen.getByText("32%")).toBeInTheDocument();

    fireEvent.click(collapseBtn);
    expect(screen.getByRole("button", { name: "Show pipeline metrics" })).toHaveAttribute(
      "aria-expanded",
      "false",
    );
    expect(screen.queryByText("Open pipeline")).not.toBeInTheDocument();
  });

  it("supports controlled metaCollapsed and onMetaCollapsedChange", () => {
    const onMetaCollapsedChange = vi.fn();
    const { rerender } = render(
      <PageHeader
        title="Opportunities"
        meta={sampleMeta}
        metaCollapsible
        metaCollapsed={false}
        onMetaCollapsedChange={onMetaCollapsedChange}
      />,
    );

    const collapseBtn = screen.getByRole("button", { name: "Collapse" });
    expect(collapseBtn).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByText("Open deals")).toBeInTheDocument();

    fireEvent.click(collapseBtn);
    expect(onMetaCollapsedChange).toHaveBeenCalledWith(true);

    rerender(
      <PageHeader
        title="Opportunities"
        meta={sampleMeta}
        metaCollapsible
        metaCollapsed={true}
        onMetaCollapsedChange={onMetaCollapsedChange}
      />,
    );

    expect(screen.getByRole("button", { name: "Expand" })).toHaveAttribute(
      "aria-expanded",
      "false",
    );
    expect(screen.queryByText("Open deals")).not.toBeInTheDocument();
  });
});
