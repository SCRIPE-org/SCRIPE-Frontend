import React from "react";
import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { I18nProvider } from "@core/providers/i18n-provider";
import { Building2 } from "lucide-react";
import { SectionState } from "../section-state";
import { TreeView } from "../tree-view";
import { PageHeader } from "../page-header";
import { DetailRow } from "../detail-row";
import { DetailSheet, DetailSheetBody, DetailSheetHeader } from "../detail-sheet";
import { CrudDetailDrawer } from "@core/crud/components/crud-detail-drawer";

vi.mock("@core/providers/settings-provider", () => ({
  useSettings: () => ({
    buttonStyle: "default",
    borderRadius: "medium",
    treeStyle: "lines",
  }),
}));

describe("Slice 4 Skeleton, SectionState, DetailRow, PageHeader, and DetailSheet contracts", () => {
  it("renders Skeleton blocks in SectionState loading modes and handles isDenied and isRefetching", () => {
    const { container, rerender } = render(
      <I18nProvider initialLanguage="en">
        <SectionState isLoading skeletonType="rows" skeletonRows={3}>
          <div>Loaded data</div>
        </SectionState>
      </I18nProvider>,
    );

    expect(container.querySelector("[aria-busy='true']")).toBeInTheDocument();
    expect(container.querySelectorAll(".bg-nx-raised-2").length).toBe(3);

    rerender(
      <I18nProvider initialLanguage="en">
        <SectionState isLoading={false} isDenied>
          <div>Secret data</div>
        </SectionState>
      </I18nProvider>,
    );

    expect(screen.queryByText("Secret data")).not.toBeInTheDocument();
    expect(screen.getByText("Access Denied")).toBeInTheDocument();

    rerender(
      <I18nProvider initialLanguage="en">
        <SectionState isLoading={false} isRefetching>
          <div>Visible data</div>
        </SectionState>
      </I18nProvider>,
    );

    expect(screen.getByText("Visible data")).toBeInTheDocument();
    expect(container.querySelector("[aria-busy='true']")).toBeInTheDocument();
  });

  it("renders LoadingRegion and Skeleton bars when TreeView is loading", () => {
    const { container } = render(
      <I18nProvider initialLanguage="en">
        <TreeView
          data={[] as { id: string; label: string; children?: never[] }[]}
          getId={(item) => item.id}
          getLabel={(item) => item.label}
          getChildren={(item) => item.children}
          loading
        />
      </I18nProvider>,
    );

    expect(container.querySelector("[aria-busy='true']")).toBeInTheDocument();
    expect(container.querySelectorAll("[aria-hidden='true'].bg-nx-raised-2").length).toBe(7);
  });

  it("renders PageHeader loading skeletons while keeping semantic busy wrapper", () => {
    const { container } = render(
      <I18nProvider initialLanguage="en">
        <PageHeader
          loading
          icon={Building2}
          title="Departments"
          description="Manage departments"
          actions={<button type="button">Create</button>}
          meta={[{ label: "Total", value: "12" }]}
        />
      </I18nProvider>,
    );

    expect(container.querySelector("[aria-busy='true']")).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Departments" })).not.toBeInTheDocument();
  });

  it("supports DetailRow loading skeleton and iconNode composition", () => {
    const { container, rerender } = render(
      <I18nProvider initialLanguage="en">
        <DetailRow label="Organization" value="Al Ahly SC" loading />
      </I18nProvider>,
    );

    expect(screen.queryByText("Al Ahly SC")).not.toBeInTheDocument();
    expect(container.querySelector("[aria-hidden='true'].bg-nx-raised-2")).toBeInTheDocument();

    rerender(
      <I18nProvider initialLanguage="en">
        <DetailRow
          label="Organization"
          value="Al Ahly SC"
          iconNode={<Building2 data-testid="custom-icon" />}
        />
      </I18nProvider>,
    );

    expect(screen.getByText("Al Ahly SC")).toBeInTheDocument();
    expect(screen.getByTestId("custom-icon")).toBeInTheDocument();
  });

  it("renders DetailSheet loading and error states with retry callback", () => {
    const onRetry = vi.fn();
    const { rerender } = render(
      <I18nProvider initialLanguage="en">
        <DetailSheet open onOpenChange={vi.fn()} title="Record Detail" loading>
          <DetailSheetHeader>Header</DetailSheetHeader>
          <DetailSheetBody>Loaded body</DetailSheetBody>
        </DetailSheet>
      </I18nProvider>,
    );

    expect(screen.queryByText("Loaded body")).not.toBeInTheDocument();
    expect(document.querySelector("[aria-busy='true']")).toBeInTheDocument();

    rerender(
      <I18nProvider initialLanguage="en">
        <DetailSheet
          open
          onOpenChange={vi.fn()}
          title="Record Detail"
          error={new Error("Request failed")}
          onRetry={onRetry}
        >
          <DetailSheetBody>Loaded body</DetailSheetBody>
        </DetailSheet>
      </I18nProvider>,
    );

    expect(screen.getByText("Request failed")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Try Again" }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it("composes DetailSheet inside CrudDetailDrawer without duplicate headings", () => {
    const onEdit = vi.fn();
    render(
      <I18nProvider initialLanguage="en">
        <CrudDetailDrawer
          open
          onOpenChange={vi.fn()}
          item={{ id: "1", name: "Cairo Branch" }}
          title="Cairo Branch"
          subtitle="Active branch"
          actions={[{ label: "Archive", onClick: vi.fn() }]}
          onEdit={onEdit}
        >
          <div>Drawer body content</div>
        </CrudDetailDrawer>
      </I18nProvider>,
    );

    expect(screen.getByTestId("crud-detail-drawer")).toBeInTheDocument();
    expect(screen.getByTestId("crud-detail-drawer-more")).toBeInTheDocument();
    expect(screen.getByTestId("crud-detail-drawer-edit")).toBeInTheDocument();
    expect(screen.getAllByRole("heading", { name: "Cairo Branch" })).toHaveLength(1);
    expect(screen.getByText("Drawer body content")).toBeInTheDocument();
  });

  it("keeps accessible DialogTitle when customHeaderAccessibility is set during loading or error", () => {
    const { rerender } = render(
      <I18nProvider initialLanguage="en">
        <DetailSheet
          open
          onOpenChange={vi.fn()}
          title="Custom Header Sheet"
          description="Sheet description"
          customHeaderAccessibility
          loading
        >
          <DetailSheetHeader>Visible custom header</DetailSheetHeader>
          <DetailSheetBody>Loaded body</DetailSheetBody>
        </DetailSheet>
      </I18nProvider>,
    );

    expect(screen.getByRole("dialog", { name: "Custom Header Sheet" })).toBeInTheDocument();

    rerender(
      <I18nProvider initialLanguage="en">
        <DetailSheet
          open
          onOpenChange={vi.fn()}
          title="Custom Header Sheet"
          description="Sheet description"
          customHeaderAccessibility
          error="Load failed"
        >
          <DetailSheetHeader>Visible custom header</DetailSheetHeader>
          <DetailSheetBody>Loaded body</DetailSheetBody>
        </DetailSheet>
      </I18nProvider>,
    );

    expect(screen.getByRole("dialog", { name: "Custom Header Sheet" })).toBeInTheDocument();
    expect(screen.getByText("Load failed")).toBeInTheDocument();
  });

  it("applies chart height to the outer SectionState LoadingRegion frame to prevent CLS", () => {
    const { container } = render(
      <I18nProvider initialLanguage="en">
        <SectionState isLoading skeletonType="chart" height={320}>
          <div>Chart content</div>
        </SectionState>
      </I18nProvider>,
    );

    const outer = container.querySelector("[aria-busy='true']") as HTMLElement;
    expect(outer).toHaveStyle({ height: "320px" });
  });
});
