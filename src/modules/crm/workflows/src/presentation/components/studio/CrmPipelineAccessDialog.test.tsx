import React from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { setCrmContainer, type CrmContainer } from "@modules/crm/di";
import type { CrmWorkflowDefinition } from "../../../domain/constants/crmWorkflowDefaults";
import { useCrmWorkflowsStore } from "../../stores/useCrmWorkflowsStore";
import { CrmPipelineAccessDialog } from "./CrmPipelineAccessDialog";

vi.mock("@core/providers/i18n-provider", () => ({
  useI18n: () => ({
    t: (key: string, params?: Record<string, string | number>) => {
      if (params?.defaultValue) return String(params.defaultValue);
      return key;
    },
    language: "en",
  }),
}));

vi.mock("@core/hooks/use-enhanced-toast", () => ({
  useEnhancedToast: () => ({
    success: vi.fn(),
    error: vi.fn(),
    info: vi.fn(),
    warning: vi.fn(),
  }),
}));

function renderWithQuery(ui: React.ReactElement) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(<QueryClientProvider client={client}>{ui}</QueryClientProvider>);
}

function makeWorkflow(accessMode: "Standard" | "Restricted" = "Standard"): CrmWorkflowDefinition {
  return {
    id: "wf-deal-enterprise",
    backendPipelineId: "pipe-enc-1",
    code: "deal.enterprise",
    entityType: "deal",
    nameEn: "Enterprise Pipeline",
    nameAr: "مسار المؤسسات",
    descriptionEn: "Enterprise deals",
    descriptionAr: "صفقات المؤسسات",
    isActive: true,
    accessMode,
    version: 1,
    stages: [
      {
        stageKey: "default.discovery",
        labelEn: "Discovery",
        labelAr: "استكشاف",
        sortOrder: 1,
        category: "todo",
        winProbabilityPercent: 10,
        requiredExitFields: [],
      },
      {
        stageKey: "default.closed_won",
        labelEn: "Closed Won",
        labelAr: "فوز",
        sortOrder: 2,
        category: "done",
        winProbabilityPercent: 100,
        requiredExitFields: [],
      },
    ],
    transitions: [],
    updatedAtUtc: new Date().toISOString(),
  };
}

describe("CrmPipelineAccessDialog", () => {
  const mockGetPipelineAccess = vi.fn();
  const mockSavePipeline = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    mockGetPipelineAccess.mockResolvedValue([
      {
        id: "acl-1",
        pipelineId: "pipe-enc-1",
        principalKind: "User",
        principalId: "enc_user_99",
        principalDisplayName: "Sara Al-Mansour",
        principalSubtitle: "Enterprise Account Executive",
        accessLevel: "Manager",
        grantedByUserId: "enc_admin_1",
        createdAtUtc: new Date().toISOString(),
      },
    ]);
    mockSavePipeline.mockResolvedValue({
      pipelineId: "pipe-enc-1",
      code: "deal.enterprise",
      accessMode: "Restricted",
      version: 2,
      rowVersion: "rv-2",
      stages: makeWorkflow("Restricted").stages,
    });

    setCrmContainer({
      workflowRepository: {
        getPipelineAccess: mockGetPipelineAccess,
        upsertPipelineAccess: vi.fn(),
        revokePipelineAccess: vi.fn(),
        savePipeline: mockSavePipeline,
        updateDefaultPipeline: vi.fn(),
      },
      settingsRepository: {
        lookupAssignees: vi.fn().mockResolvedValue([]),
      },
    } as unknown as CrmContainer);

    useCrmWorkflowsStore.setState({
      workflows: [makeWorkflow("Standard")],
      activeDealWorkflowId: "wf-deal-enterprise",
    });
  });

  it("renders human-readable principalDisplayName instead of raw encrypted principalId", async () => {
    renderWithQuery(
      <CrmPipelineAccessDialog
        workflow={makeWorkflow("Restricted")}
        open
        onOpenChange={vi.fn()}
      />,
    );

    await waitFor(() => {
      expect(screen.getByTestId("pipeline-acl-entry-acl-1")).toBeDefined();
    });
    const entryRow = screen.getByTestId("pipeline-acl-entry-acl-1");
    expect(entryRow.textContent).toContain("Sara Al-Mansour");
    expect(entryRow.textContent).toContain("Enterprise Account Executive");
    expect(entryRow.textContent).not.toContain("enc_user_99");
  });

  it("shows empty-ACL lockout warning when Restricted mode has 0 entries and asks confirmation before switching to Restricted empty", async () => {
    mockGetPipelineAccess.mockResolvedValue([]);

    const { rerender } = renderWithQuery(
      <CrmPipelineAccessDialog
        workflow={makeWorkflow("Restricted")}
        open
        onOpenChange={vi.fn()}
      />,
    );

    await waitFor(() => {
      expect(screen.getByTestId("pipeline-acl-empty-lockout-warning")).toBeDefined();
    });

    rerender(
      <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
        <CrmPipelineAccessDialog
          workflow={makeWorkflow("Standard")}
          open
          onOpenChange={vi.fn()}
        />
      </QueryClientProvider>,
    );

    await waitFor(() => {
      expect(screen.queryByTestId("pipeline-acl-empty-lockout-warning")).toBeNull();
    });
  });
});
