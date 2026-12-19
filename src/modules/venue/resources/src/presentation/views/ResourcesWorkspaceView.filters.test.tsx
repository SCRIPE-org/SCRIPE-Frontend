import React from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { ResourcesWorkspaceView } from "./ResourcesWorkspaceView";
import { useResourcesWorkspaceViewModel } from "../viewmodels/useResourcesWorkspaceViewModel";

vi.mock("@core/routing/navigation", () => ({
  useSearchParams: () => new URLSearchParams(),
  usePathname: () => "/venue/resources",
}));

vi.mock("@core/hooks/use-module-locales", () => ({
  useModuleLocales: vi.fn(),
}));

vi.mock("@core/providers/i18n-provider", () => ({
  useI18n: () => ({
    t: (key: string, opts?: { defaultValue?: string }) => opts?.defaultValue ?? key,
    language: "en",
    direction: "ltr",
  }),
}));

vi.mock("@core/crud/components/generic-select", () => ({
  GenericSelect: ({
    value,
    options,
    onValueChange,
    ...rest
  }: {
    value: string;
    options: Array<{ value: string; label: string }>;
    onValueChange: (val: string) => void;
    "aria-label"?: string;
  }) => (
    <select
      aria-label={rest["aria-label"]}
      value={value}
      onChange={(e) => onValueChange(e.target.value)}
    >
      {options.map((opt) => (
        <option key={opt.value} value={opt.value}>
          {opt.label}
        </option>
      ))}
    </select>
  ),
}));

vi.mock("../viewmodels/useResourcesWorkspaceViewModel", () => ({
  useResourcesWorkspaceViewModel: vi.fn(),
}));

describe("ResourcesWorkspaceView filters Reset All and card wrapping", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("resets category filter to __all_categories__ on Reset All and keeps add card text wrappable", () => {
    const items = [
      {
        id: "res-1",
        name: "Padel Court 1",
        sportType: "Padel",
        profileId: "prof-1",
        facilityId: "fac-1",
        facilityName: "Main Club",
        capacity: 4,
        workingHoursSummary: "08:00 - 22:00",
        isOpen247: false,
        slotDurationMinutes: 60,
        startIncrementMinutes: 60,
        pricePerSlot: 500,
        currencyCode: "EGP",
        isPublished: true,
        timeZoneId: "Africa/Cairo",
      },
      {
        id: "res-2",
        name: "Football Pitch A",
        sportType: "Football",
        profileId: "prof-2",
        facilityId: "fac-1",
        facilityName: "Main Club",
        capacity: 14,
        workingHoursSummary: "08:00 - 22:00",
        isOpen247: false,
        slotDurationMinutes: 60,
        startIncrementMinutes: 60,
        pricePerSlot: 1200,
        currencyCode: "EGP",
        isPublished: true,
        timeZoneId: "Africa/Cairo",
      },
    ];

    vi.mocked(useResourcesWorkspaceViewModel).mockReturnValue({
      loading: false,
      error: null,
      items,
      allItems: items,
      facilities: [],
      selectedFacilityId: "",
      setSelectedFacilityId: vi.fn(),
      searchQuery: "",
      setSearchQuery: vi.fn(),
      wizardOpen: false,
      setWizardOpen: vi.fn(),
      wizardSubmitting: false,
      lastSetupResults: [],
      metrics: {
        totalSpaces: 2,
        activeSpaces: 2,
        readySpaces: 2,
        activatingSpaces: 0,
        setupRequired: 0,
        branchCount: 1,
      },
      executeFirstTimeSetup: vi.fn(),
      deleteResource: vi.fn(),
      refresh: vi.fn(),
    });

    render(<ResourcesWorkspaceView />);

    expect(screen.getByText("Padel Court 1")).toBeInTheDocument();
    expect(screen.getByText("Football Pitch A")).toBeInTheDocument();

    const categorySelect = screen.getByLabelText("Space / Category");
    fireEvent.change(categorySelect, { target: { value: "Padel" } });

    expect(screen.getByText("Padel Court 1")).toBeInTheDocument();
    expect(screen.queryByText("Football Pitch A")).toBeNull();

    const resetBtn = screen.getByRole("button", { name: "Reset All" });
    fireEvent.click(resetBtn);

    expect(screen.getByText("Padel Court 1")).toBeInTheDocument();
    expect(screen.getByText("Football Pitch A")).toBeInTheDocument();

    const addEmptyCardButton = screen
      .getByText("Padel Court, Football Field, Pool, Studio, or any other space")
      .closest("button");
    expect(addEmptyCardButton?.className).toContain("whitespace-normal");
  });
});
