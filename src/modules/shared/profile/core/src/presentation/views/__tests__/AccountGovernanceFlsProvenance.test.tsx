import { render, screen, fireEvent } from "@testing-library/react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { useAppStore } from "@core/store/useAppStore";
import { mapGovernanceSlice } from "../../../data/mappers/SovereignAccountGovernanceMapper";
import { resolvePermissionRestrictedFields } from "../../utils/permission-provenance.utils";
import { AccountGovernanceView } from "../AccountGovernanceView";

const mockGovernanceState = {
  isSuperAdmin: false,
  isProtected: false,
  activeTenantName: "Al-Ahly Sports Club",
  activeBranchName: "Cairo HQ",
  isDelegationFeatureEnabled: false,
  allowedBranches: ["Cairo HQ"],
  assignedRoles: [{ id: "r-1", name: "Sales Representative", isSystemRole: false }],
  effectivePermissions: [
    {
      permission: "crm.opportunities.read",
      domain: "CRM",
      sourceEdition: "Sports Enterprise",
      sourceBranch: "Cairo HQ",
      sourceRole: "Sales Representative",
      isFieldRestricted: false,
      restrictedFields: [] as string[],
    },
    {
      permission: "crm.leads.read",
      domain: "CRM",
      sourceEdition: "Sports Enterprise",
      sourceBranch: "Cairo HQ",
      sourceRole: "Sales Representative",
      isFieldRestricted: false,
      restrictedFields: [] as string[],
    },
    {
      permission: "hrms.payroll.view",
      domain: "HR",
      sourceEdition: "Sports Enterprise",
      sourceBranch: "Cairo HQ",
      sourceRole: "HR Analyst",
      isFieldRestricted: true,
      restrictedFields: ["baseSalary"],
    },
  ],
  delegations: [],
};

vi.mock("@core/providers/i18n-provider", () => ({
  useI18n: () => ({
    t: (key: string, params?: Record<string, string | number>) =>
      params?.count !== undefined ? `${key}:${params.count}` : key,
    language: "en",
  }),
}));

vi.mock("../../viewmodels/useSovereignAccountSlicesViewModel", () => ({
  useAccountContextSliceViewModel: () => ({
    principalContext: {
      principalKind: "TenantUser",
      isSuperAdmin: false,
      controlPlaneLabel: "",
      activeTenantName: "Al-Ahly Sports Club",
      activeBranchName: "Cairo HQ",
      isSolePrimaryOwner: false,
      hasStandingRootAuthority: false,
      availableBranches: [],
    },
    featureFlags: {
      vacationDelegationEnabled: false,
    },
  }),
  useAccountGovernanceSliceViewModel: () => ({
    governance: mockGovernanceState,
    isLoadingGovernance: false,
    isGovernanceError: false,
    governanceError: null,
    refetchGovernance: vi.fn(),
    createDelegation: vi.fn(),
    isCreatingDelegation: false,
    requestBreakGlass: vi.fn(),
    isRequestingBreakGlass: false,
    revokeDelegation: vi.fn(),
    isRevokingDelegation: false,
  }),
  useColleaguesSearchViewModel: () => ({
    colleagues: [],
    isSearchingColleagues: false,
  }),
}));

describe("AccountGovernanceView field-level security provenance", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    useAppStore.setState({
      restrictedFields: {},
    });
  });

  it("derives real isFieldRestricted and restrictedFields in mapGovernanceSlice without hardcoding false", () => {
    const fromEffective = mapGovernanceSlice({
      activeTenantName: "Al-Ahly SC",
      effectivePermissions: [
        {
          code: "crm.opportunities.read",
          module: "CRM",
          isFieldRestricted: false,
          restrictedFields: ["estimatedAmount", "discountPercent"],
        },
        {
          code: "crm.leads.read",
          module: "CRM",
          isFieldRestricted: false,
        },
      ],
    });

    expect(fromEffective.provenanceGraph[0].isFieldRestricted).toBe(true);
    expect(fromEffective.provenanceGraph[0].restrictedFields).toEqual([
      "estimatedAmount",
      "discountPercent",
    ]);
    expect(fromEffective.provenanceGraph[1].isFieldRestricted).toBe(false);
    expect(fromEffective.provenanceGraph[1].restrictedFields).toEqual([]);
  });

  it("resolves restricted fields across exact permission codes and canonical dotted resources", () => {
    const resolved = resolvePermissionRestrictedFields(
      "crm.opportunities.stage.override",
      {
        "crm.opportunities": ["estimatedAmount", "marginPercent"],
        "crm.opportunities.stage.override": ["EstimatedAmount", "approvalNotes"],
      },
      ["commissionRate"],
    );

    expect(resolved).toEqual([
      "commissionRate",
      "estimatedAmount",
      "marginPercent",
      "approvalNotes",
    ]);
  });

  it("surfaces FLS badges and provenance details from session restrictedFields and backend flags", () => {
    useAppStore.setState({
      restrictedFields: {
        "crm.opportunities": ["estimatedAmount", "discountPercent"],
      },
    });

    render(<AccountGovernanceView />);

    // Session FLS on canonical resource `crm.opportunities` marks `crm.opportunities.read` as field-restricted
    expect(screen.getByTestId("pbac-fls-badge-crm.opportunities.read")).toBeTruthy();
    expect(screen.getByTestId("pbac-fls-badge-crm.opportunities.read").textContent).toContain(
      "profile.governance.fieldRestrictedCountBadge:2",
    );

    // Unrestricted capability does NOT render an FLS badge
    expect(screen.queryByTestId("pbac-fls-badge-crm.leads.read")).toBeNull();

    // Inspecting the restricted capability renders the FLS details panel with exact field keys
    fireEvent.click(screen.getByTestId("why-granted-btn-crm.opportunities.read"));
    const flsPanel = screen.getByTestId("access-provenance-fls-panel");
    expect(flsPanel.textContent).toContain("estimatedAmount");
    expect(flsPanel.textContent).toContain("discountPercent");

    // Switching inspection to an unrestricted capability hides the FLS panel
    fireEvent.click(screen.getByTestId("why-granted-btn-crm.leads.read"));
    expect(screen.queryByTestId("access-provenance-fls-panel")).toBeNull();
  });
});
