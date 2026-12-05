import { render, screen, fireEvent } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ACADEMY_PERMISSIONS } from "@modules/academy/shared";
import { en } from "../../../locales/academy-overview.en";
import { AcademyOverviewView } from "./AcademyOverviewView";

const mockUsePermission = vi.fn();
const mockHasPermission = vi.fn();
const mockUseAcademyOverviewViewModel = vi.fn();

vi.mock("@core/providers/i18n-provider", () => ({
  useI18n: () => ({
    t: (key: string) => {
      const parts = key.split(".");
      let val: any = en;
      for (const p of parts) {
        val = val?.[p];
      }
      return typeof val === "string" ? val : key;
    },
    language: "en",
    direction: "ltr",
  }),
}));

vi.mock("@core/hooks/use-permission", () => ({
  usePermission: (perm: string) => mockUsePermission(perm),
  usePermissions: () => ({
    has: (perm: string) => mockHasPermission(perm),
  }),
}));

vi.mock("@modules/academy/di", () => ({
  useAcademyServiceLocator: () => ({
    overviewRepository: {},
  }),
}));

vi.mock("../viewmodels/useAcademyOverviewViewModel", () => ({
  useAcademyOverviewViewModel: () => mockUseAcademyOverviewViewModel(),
}));

describe("AcademyOverviewView", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockHasPermission.mockReturnValue(true);
    mockUseAcademyOverviewViewModel.mockReturnValue({
      state: { stage: "loading" },
      refreshing: false,
      refresh: vi.fn(),
    });
  });

  it("renders unauthorized state when user lacks academy-overview.view permission", () => {
    mockUsePermission.mockReturnValue(false);

    render(<AcademyOverviewView />);

    expect(screen.getByText("Access Restricted")).toBeInTheDocument();
  });

  it("renders loading spinner while overview is loading", () => {
    mockUsePermission.mockReturnValue(true);
    mockUseAcademyOverviewViewModel.mockReturnValue({
      state: { stage: "loading" },
      refreshing: false,
      refresh: vi.fn(),
    });

    render(<AcademyOverviewView />);

    expect(screen.getByRole("status")).toBeInTheDocument();
  });

  it("renders ready state with KPI cards and clickable workflow links", () => {
    mockUsePermission.mockReturnValue(true);
    mockUseAcademyOverviewViewModel.mockReturnValue({
      state: {
        stage: "ready",
        isEnabled: true,
        tenantId: "tenant-123",
        maxAthletes: -1,
        maxPrograms: -1,
        maxTrainingGroups: -1,
        activeProgramsCount: 0,
        activeOfferingsCount: 0,
        activeEnrollmentsCount: 0,
        pendingTrialsCount: 0,
        configuredFeatures: ["Programs", "Attendance"],
        statusMessage: "Foundation active",
        error: null,
      },
      refreshing: false,
      refresh: vi.fn(),
    });

    render(<AcademyOverviewView />);

    expect(screen.getByText("Academy Operations Command Center")).toBeInTheDocument();

    // Open visible Multi-Sport Operations menu (Radix DropdownMenu opens on pointerDown/keyboard)
    const menuButton = screen.getByRole("button", { name: /Multi-Sport Operations/i });
    fireEvent.pointerDown(menuButton, { button: 0, ctrlKey: false });

    expect(screen.getAllByText("Programs & Offerings").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Athletes & Families").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Trials & Evaluations").length).toBeGreaterThan(0);

    // Verify workflows are wrapped in clickable Next.js links with correct hrefs
    const programLink = screen.getByRole("menuitem", { name: /Programs & Offerings/i });
    expect(programLink).toHaveAttribute("href", "/academy/programs");

    const athleteLink = screen.getByRole("menuitem", { name: /Athletes & Families/i });
    expect(athleteLink).toHaveAttribute("href", "/academy/athletes");
  });

  it("filters workflows based on user PBAC permissions", () => {
    mockUsePermission.mockReturnValue(true);
    mockHasPermission.mockImplementation((perm: string) => {
      // User has groups and trials view, but denied programs and athletes view
      return (
        perm === ACADEMY_PERMISSIONS.ACADEMY_GROUPS_VIEW ||
        perm === ACADEMY_PERMISSIONS.ACADEMY_TRIALS_VIEW
      );
    });

    mockUseAcademyOverviewViewModel.mockReturnValue({
      state: {
        stage: "ready",
        isEnabled: true,
        tenantId: "tenant-123",
        maxAthletes: -1,
        maxPrograms: -1,
        maxTrainingGroups: -1,
        activeProgramsCount: 0,
        activeOfferingsCount: 0,
        activeEnrollmentsCount: 0,
        pendingTrialsCount: 0,
        configuredFeatures: [],
        statusMessage: "Active",
        error: null,
      },
      refreshing: false,
      refresh: vi.fn(),
    });

    render(<AcademyOverviewView />);

    // Open visible Multi-Sport Operations menu (Radix DropdownMenu opens on pointerDown/keyboard)
    const menuButton = screen.getByRole("button", { name: /Multi-Sport Operations/i });
    fireEvent.pointerDown(menuButton, { button: 0, ctrlKey: false });

    // Groups and Trials should be visible
    expect(screen.getAllByText("Training Groups & Rosters").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Trials & Evaluations").length).toBeGreaterThan(0);

    // Programs and Athletes should be hidden
    expect(screen.queryByText("Programs & Offerings")).not.toBeInTheDocument();
    expect(screen.queryByText("Athlete Enrollments")).not.toBeInTheDocument();
  });

  it("renders error state with retry button when error occurs", () => {
    mockUsePermission.mockReturnValue(true);
    mockUseAcademyOverviewViewModel.mockReturnValue({
      state: {
        stage: "failed",
        error: "Failed to connect to gateway",
      },
      refreshing: false,
      refresh: vi.fn(),
    });

    render(<AcademyOverviewView />);

    expect(screen.getByText("Failed to load Academy overview")).toBeInTheDocument();
    expect(screen.getByText("Retry Connection")).toBeInTheDocument();
  });
});
