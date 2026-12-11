import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { renderHook, act } from "@testing-library/react";
import type { CrmOpportunity } from "../../domain/entities/OpportunityEntity";

vi.mock("@core/hooks/use-enhanced-toast", () => ({
  useEnhancedToast: () => ({
    success: vi.fn(),
    error: vi.fn(),
  }),
}));

vi.mock("@modules/crm/di", () => ({
  getCrmContainer: () => ({
    opportunityRepository: {},
  }),
}));

import { useOpportunitiesBulkAndFilterState } from "./useOpportunitiesBulkAndFilterState";

function makeOpportunity(overrides: Partial<CrmOpportunity>): CrmOpportunity {
  return {
    id: "opp-1",
    title: "Default Deal",
    pipelineId: "pipe-1",
    stageId: "stage-1",
    stageKey: "proposal",
    stageLabelEnSnapshot: "Proposal",
    pipelineVersionSnapshot: 1,
    status: "Open",
    estimatedAmount: 50000,
    currencyCode: "EGP",
    dealKind: "NewBusiness",
    ...overrides,
  } as CrmOpportunity;
}

describe("useOpportunitiesBulkAndFilterState CSV export", () => {
  const originalCreateObjectURL = URL.createObjectURL;
  const originalRevokeObjectURL = URL.revokeObjectURL;

  beforeEach(() => {
    vi.useFakeTimers();
    URL.revokeObjectURL = vi.fn();
    vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});
  });

  afterEach(() => {
    vi.useRealTimers();
    URL.createObjectURL = originalCreateObjectURL;
    URL.revokeObjectURL = originalRevokeObjectURL;
    vi.restoreAllMocks();
  });

  it("exports selected opportunities with UTF-8 BOM and OWASP CWE-1236 formula neutralization", async () => {
    let capturedBlob: Blob | null = null;
    URL.createObjectURL = vi.fn((blob: Blob | MediaSource) => {
      capturedBlob = blob as Blob;
      return "blob:https://app.scripe.test/crm-csv";
    });

    const items = [
      makeOpportunity({
        id: "opp-1",
        title: "=CMD|' /C calc'!A0",
        ownerDisplayName: "\uFEFF\u202E+Admin",
        directCreateSource: "\tInboundWeb",
      }),
      makeOpportunity({
        id: "opp-2",
        title: "شراكة نادي الأهلي",
        estimatedAmount: 120000,
      }),
    ];

    const { result } = renderHook(() =>
      useOpportunitiesBulkAndFilterState({
        items,
        totalCount: items.length,
        stageFilter: undefined,
        statusFilter: undefined,
        onStageFilterChange: vi.fn(),
        onStatusFilterChange: vi.fn(),
        setSelectedItems: vi.fn(),
        refresh: vi.fn(async () => {}),
        t: (key) => key,
      }),
    );

    await act(async () => {
      await result.current.handleExportSelected(["opp-1", "opp-2"]);
    });

    expect(capturedBlob).not.toBeNull();
    const bytes = new Uint8Array(await capturedBlob!.arrayBuffer());
    expect(Array.from(bytes.slice(0, 3))).toEqual([0xef, 0xbb, 0xbf]);

    const csvText = new TextDecoder("utf-8", { ignoreBOM: true }).decode(bytes);
    expect(csvText).toContain("\"'=CMD|' /C calc'!A0\"");
    expect(csvText).toContain('"\'\uFEFF\u202E+Admin"');
    expect(csvText).toContain('"\'\tInboundWeb"');
    expect(csvText).toContain('"شراكة نادي الأهلي"');

    vi.advanceTimersByTime(1000);
    expect(URL.revokeObjectURL).toHaveBeenCalledWith("blob:https://app.scripe.test/crm-csv");
  });
});
