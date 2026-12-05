import React from "react";
import { fireEvent, render, screen, within } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { describe, expect, it, vi } from "vitest";
import { FeatureOverride, ResolvedFeature } from "../../domain/entities/Override";

const mockVm = vi.hoisted(() => ({
  isLoading: false,
  error: null as Error | null,
  overrides: [] as FeatureOverride[],
  resolvedFeatures: [] as ResolvedFeature[],
  paginatedResolved: [] as ResolvedFeature[],
  paginatedOverrides: [] as FeatureOverride[],
  resolvedSearch: "",
  setResolvedSearch: vi.fn(),
  resolvedPage: 1,
  setResolvedPage: vi.fn(),
  filteredResolvedCount: 0,
  resolvedTotalPages: 1,
  overridesPage: 1,
  setOverridesPage: vi.fn(),
  overridesCount: 0,
  overridesTotalPages: 1,
  editingFeature: null,
  overrideValue: "",
  setOverrideValue: vi.fn(),
  overrideReason: "",
  setOverrideReason: vi.fn(),
  openSetOverride: vi.fn(),
  closeSetOverride: vi.fn(),
  saveOverride: vi.fn(),
  isSavingOverride: false,
  costOverrideId: null,
  costAmount: "",
  setCostAmount: vi.fn(),
  costReason: "",
  setCostReason: vi.fn(),
  openCostDialog: vi.fn(),
  closeCostDialog: vi.fn(),
  saveCost: vi.fn(),
  isSavingCost: false,
  removeOverride: vi.fn(),
  isRemoving: () => false,
}));

vi.mock("../viewmodels/useOverridesViewModel", () => ({
  useOverridesViewModel: () => mockVm,
}));

vi.mock("@core/providers/i18n-provider", () => ({
  useI18n: () => ({
    t: (key: string) => key,
    language: "en" as const,
    direction: "ltr" as const,
  }),
}));

vi.mock("@core/providers/settings-provider", () => ({
  useSettings: () => ({
    tableStyle: "default",
    spacingSize: "default",
    badgeStyle: "default",
  }),
}));

vi.mock("@core/hooks/use-module-locales", () => ({
  useModuleLocales: vi.fn(),
}));

import { OverridesView } from "./OverridesView";

describe("OverridesView tables rendering and grouping", () => {
  it("renders resolved features and current overrides tables with real row data", async () => {
    const resolved = new ResolvedFeature({
      featureId: "feat-1",
      key: "crm.max_leads",
      nameEn: "Maximum Leads",
      nameAr: "الحد الأقصى للعملاء",
      valueType: "Numeric",
      effectiveValue: "5000",
      source: "Override",
    });

    const override = new FeatureOverride({
      id: "ovr-1",
      tenantId: "tenant-1",
      featureId: "feat-1",
      featureName: "Maximum Leads",
      value: "5000",
      valueType: "Numeric",
      reason: "Enterprise expansion",
      createdAt: "2026-06-01T10:00:00Z",
      costAmountUsd: 150,
      costReason: "Additional tier seats",
    });

    mockVm.resolvedFeatures = [resolved];
    mockVm.paginatedResolved = [resolved];
    mockVm.filteredResolvedCount = 1;
    mockVm.overrides = [override];
    mockVm.paginatedOverrides = [override];
    mockVm.overridesCount = 1;

    render(<OverridesView tenantId="tenant-1" />);

    const resolvedTable = screen.getByRole("table");
    expect(within(resolvedTable).getByText("Maximum Leads")).toBeInTheDocument();
    expect(within(resolvedTable).getByText("crm.max_leads")).toBeInTheDocument();
    expect(within(resolvedTable).getByText("5000")).toBeInTheDocument();
    expect(
      within(resolvedTable).getByText("entitlements.overrides.sourceOverride"),
    ).toBeInTheDocument();

    const moreBtn = screen.getByTestId("datagrid-more-trigger");
    fireEvent.pointerDown(moreBtn);
    fireEvent.click(moreBtn);
    const groupTrigger = await screen.findByRole("menuitem", { name: /group by/i });
    fireEvent.pointerMove(groupTrigger);
    fireEvent.click(groupTrigger);
    fireEvent.click(
      await screen.findByRole("menuitemradio", { name: "entitlements.overrides.source" }),
    );
    expect(screen.getByTestId("group-divider-Override")).toBeInTheDocument();
    expect(screen.queryByTestId("group-divider-Ungrouped")).not.toBeInTheDocument();

    const overridesTab = screen.getByRole("tab", { name: /entitlements\.overrides\.title/i });
    fireEvent.mouseDown(overridesTab, { button: 0 });
    fireEvent.click(overridesTab);

    const tables = screen.getAllByRole("table");
    const overridesTable = tables[tables.length - 1];
    expect(within(overridesTable).getByText("Enterprise expansion")).toBeInTheDocument();
    expect(within(overridesTable).getByText("$150.00")).toBeInTheDocument();
    expect(overridesTable.textContent).not.toContain("NaN");
    expect(overridesTable.textContent).not.toContain("undefined");
  });
});
