import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { en as athletesEn } from "../../../locales/athletes.en";
import { AcademyAthletesView } from "./AcademyAthletesView";

function resolveKey(key: string): string {
  const parts = key.split(".");
  let current: unknown = athletesEn;
  for (const part of parts) {
    if (current && typeof current === "object" && part in current) {
      current = (current as Record<string, unknown>)[part];
    } else {
      return key;
    }
  }
  return typeof current === "string" ? current : key;
}

const mockFetchAthletes = vi.fn().mockResolvedValue(undefined);

const vmState = vi.hoisted(() => ({
  canView: true,
  canCreate: true,
  canUpdate: true,
  canViewSafeguarding: true,
  tenantId: "tenant-1",
  language: "en" as const,
  athletes: [] as Array<Record<string, unknown>>,
  sports: [] as Array<Record<string, unknown>>,
  guardians: [] as Array<Record<string, unknown>>,
  selectedAthlete: null as null | { id: string; firstNameEn: string },
  loading: false,
  error: null as string | null,
  selectedSportId: "",
  searchQuery: "",
  setSelectedSportId: vi.fn(),
  setSearchQuery: vi.fn(),
  fetchAthletes: vi.fn().mockResolvedValue(undefined),
  searchGuardians: vi.fn(),
  selectAthlete: vi.fn(),
  clearSelectedAthlete: vi.fn(),
  registerChild: vi.fn(),
  registerAdult: vi.fn(),
  linkSibling: vi.fn(),
  addSportParticipation: vi.fn(),
  getAthleteQr: vi.fn().mockResolvedValue(null),
  rotateAthleteQr: vi.fn(),
  getAthleteCard: vi.fn(),
}));

vi.mock("@core/providers/i18n-provider", () => ({
  useI18n: () => ({ language: "en", direction: "ltr", t: resolveKey }),
}));

vi.mock("@core/hooks/use-module-locales", () => ({
  useModuleLocales: vi.fn(),
}));

vi.mock("@core/hooks/use-restricted-fields", () => ({
  useIsFieldRestricted: () => () => false,
}));

vi.mock("@core/hooks/use-detail-sheet-url-state", () => ({
  useDetailSheetUrlState: () => ({
    selectedId: vmState.selectedAthlete?.id ?? null,
    open: vi.fn(),
    close: vi.fn(),
  }),
}));

vi.mock("@core/hooks/use-permission", () => ({
  usePermission: () => true,
  usePermissions: () => ({ has: () => true, hasPermission: () => true }),
}));

vi.mock("@core/providers/permission-provider", () => ({
  usePermissions: () => ({ hasPermission: () => true }),
}));

vi.mock("@core/data-exchange", () => ({
  DataExchangeToolbarActions: () => <div data-testid="data-exchange-stub" />,
}));

vi.mock("@modules/academy/shared", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@modules/academy/shared")>();
  return {
    ...actual,
    useAcademyScope: () => [vmState.tenantId, "user"],
    AcademyWorkspaceGate: ({ children }: { children: ReactNode }) => <>{children}</>,
  };
});

vi.mock("../viewmodels/useAcademyAthletesViewModel", () => ({
  useAcademyAthletesViewModel: () => vmState,
}));

vi.mock("../components/AthleteCard", () => ({
  AthleteCard: ({ qrData }: { qrData?: { cardToken: string } }) => <span>{qrData?.cardToken}</span>,
}));

describe("AcademyAthletesView", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vmState.canView = true;
    vmState.canCreate = true;
    vmState.tenantId = "tenant-1";
    vmState.selectedAthlete = null;
    vmState.athletes = [];
    vmState.fetchAthletes = mockFetchAthletes;
  });

  afterEach(() => {
    cleanup();
  });

  it.each(["tenant", "permission"])("discards intake when %s changes", (change) => {
    const { rerender } = render(<AcademyAthletesView />);
    fireEvent.click(screen.getAllByRole("button", { name: "New Athlete Intake" })[0]);
    expect(screen.getByText("Athlete Intake Wizard")).toBeInTheDocument();
    if (change === "tenant") vmState.tenantId = "tenant-2";
    else vmState.canCreate = false;
    rerender(<AcademyAthletesView />);
    expect(screen.queryByText("Athlete Intake Wizard")).toBeNull();
    vmState.canCreate = true;
    rerender(<AcademyAthletesView />);
    expect(screen.queryByText("Athlete Intake Wizard")).toBeNull();
  });

  it("never shows the previous pass while the next athlete loads", async () => {
    vmState.selectedAthlete = { id: "1", firstNameEn: "Ada" };
    vmState.getAthleteQr
      .mockResolvedValueOnce({ cardToken: "pass-one" })
      .mockReturnValueOnce(new Promise(() => {}));
    const { rerender } = render(<AcademyAthletesView />);
    expect(await screen.findByText("pass-one")).toBeInTheDocument();
    vmState.selectedAthlete = { id: "2", firstNameEn: "Sam" };
    rerender(<AcademyAthletesView />);
    expect(screen.queryByText("pass-one")).toBeNull();
  });

  it("places Refresh and New Athlete Intake in PageHeader and renders a create CTA in empty state", () => {
    render(<AcademyAthletesView />);

    const refreshButton = screen.getByRole("button", { name: "Refresh" });
    expect(refreshButton).toBeInTheDocument();
    fireEvent.click(refreshButton);
    expect(mockFetchAthletes).toHaveBeenCalledTimes(1);

    // One CTA in PageHeader + one CTA inside EmptyState (none inside integrated toolbar)
    const intakeButtons = screen.getAllByRole("button", { name: "New Athlete Intake" });
    expect(intakeButtons).toHaveLength(2);

    const toolbar = screen.getByTestId("crud-integrated-toolbar");
    expect(toolbar.textContent).not.toContain("New Athlete Intake");

    expect(screen.getByText("No athletes enrolled")).toBeInTheDocument();

    // Clicking empty-state CTA opens intake wizard dialog
    fireEvent.click(intakeButtons[1]);
    expect(screen.getByText("Athlete Intake Wizard")).toBeInTheDocument();
  });

  it("hides New Athlete Intake buttons in header and empty state when canCreate is false", () => {
    vmState.canCreate = false;

    render(<AcademyAthletesView />);

    expect(screen.getByRole("button", { name: "Refresh" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "New Athlete Intake" })).not.toBeInTheDocument();
    expect(screen.getByText("No athletes enrolled")).toBeInTheDocument();
  });
});
