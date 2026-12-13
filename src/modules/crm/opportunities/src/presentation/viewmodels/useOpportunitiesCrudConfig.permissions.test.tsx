import { renderHook } from "@testing-library/react";
import type { AppRouterInstance } from "next/dist/shared/lib/app-router-context.shared-runtime";
import { describe, it, expect, vi } from "vitest";
import { CRM_PERMISSIONS } from "@modules/crm/shared";
import { useOpportunitiesCrudConfig } from "./useOpportunitiesCrudConfig";

vi.mock("@modules/crm/shared", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@modules/crm/shared")>();
  return {
    ...actual,
    useCrmCurrency: () => ({
      baseCurrency: "SAR",
      convertAmount: (amount: number) => amount,
      autoConvertToBase: false,
      showOriginalCurrencyBadge: false,
    }),
    useHiddenCustomFieldColumns: () => [],
  };
});

describe("useOpportunitiesCrudConfig permission gating", () => {
  it("enforces exact CRM permissions on row actions and bulk actions", () => {
    const router = {
      push: vi.fn(),
      replace: vi.fn(),
      prefetch: vi.fn(),
      back: vi.fn(),
      forward: vi.fn(),
      refresh: vi.fn(),
    } as unknown as AppRouterInstance;

    const t = (key: string, params?: Record<string, string | number>) =>
      params?.defaultValue ? String(params.defaultValue) : key;

    const { result } = renderHook(() =>
      useOpportunitiesCrudConfig({
        router,
        t,
        language: "en",
        state: {
          stage: "success",
          items: [],
          totalCount: 0,
          page: 1,
          pageSize: 20,
          error: null,
        },
        activeDealWorkflowId: "wf-deal-default",
        setActiveWorkflow: vi.fn(),
        dealWorkflows: [],
        stageFilter: undefined,
        handleStageFilterChange: vi.fn(),
        stages: [],
        statusFilter: undefined,
        handleStatusFilterChange: vi.fn(),
        statuses: [],
        defaultDealViewMode: "Table",
        pipelineStages: [],
        boardSettings: { swimlaneMode: "none", cardDensity: "Standard", wipLimits: {} },
        handleOpportunityStageTransition: vi.fn(),
        onOpenTransitionModal: vi.fn(),
        openAssignOwnerDialog: vi.fn(),
        setIsCreateOpen: vi.fn(),
        onBulkAssign: vi.fn(),
        onBulkStage: vi.fn(),
        onBulkExport: vi.fn(),
      }),
    );

    const { crudConfig } = result.current;

    // Bulk action permission gates
    const bulkByLabel = new Map(
      (crudConfig.bulkActions ?? []).map((action) => [action.label, action.requiredPermission]),
    );
    expect(bulkByLabel.get("Assign")).toBe(CRM_PERMISSIONS.RECORDS_ASSIGN);
    expect(bulkByLabel.get("Change stage")).toBe(CRM_PERMISSIONS.OPPORTUNITIES_STAGE);
    expect(bulkByLabel.get("Export selected")).toBe(CRM_PERMISSIONS.OPPORTUNITIES_EXPORT);

    // Row action permission gates
    const rowActions = crudConfig.getActions?.({} as never, t as never, vi.fn()) ?? [];
    const rowByLabel = new Map(
      rowActions.map((action) => [action.label, action.requiredPermission]),
    );
    expect(rowByLabel.get("crmOpportunities.actions.editOpportunity")).toBe(
      CRM_PERMISSIONS.OPPORTUNITIES_UPDATE,
    );
    expect(rowByLabel.get("crmOpportunities.actions.moveStage")).toBe(
      CRM_PERMISSIONS.OPPORTUNITIES_STAGE,
    );
    expect(rowByLabel.get("crmOpportunities.actions.closeWon")).toBe(
      CRM_PERMISSIONS.OPPORTUNITIES_CLOSE,
    );
    expect(rowByLabel.get("crmOpportunities.actions.closeLost")).toBe(
      CRM_PERMISSIONS.OPPORTUNITIES_CLOSE,
    );
    expect(rowByLabel.get("crmOpportunities.actions.assignOwner")).toBe(
      CRM_PERMISSIONS.RECORDS_ASSIGN,
    );
    expect(rowByLabel.get("crmOpportunities.actions.reopen")).toBe(
      CRM_PERMISSIONS.OPPORTUNITIES_REOPEN,
    );
  });
});
