import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { mockGetAuditTrail, mockDownloadBlobFile, mockBuildCsvBlobWithBom } = vi.hoisted(() => ({
  mockGetAuditTrail: vi.fn(),
  mockDownloadBlobFile: vi.fn(),
  mockBuildCsvBlobWithBom: vi.fn(
    (headers: readonly unknown[], rows: readonly (readonly unknown[])[]) =>
      new Blob([JSON.stringify({ headers, rows })], { type: "text/csv;charset=utf-8;" }),
  ),
}));

vi.mock("@tanstack/react-query", () => ({
  useQuery: () => ({
    data: [
      {
        id: "aud-1",
        timestamp: new Date("2026-12-01T10:00:00Z"),
        eventType: "Login",
        isSuccess: true,
        ipAddress: "127.0.0.1",
        userAgent: "Edge",
        details: "=SUM(1,2)",
        impersonatedBy: null,
      },
    ],
    isLoading: false,
    error: null,
    refetch: vi.fn(),
  }),
}));

vi.mock("@core/hooks/use-active-tenant-scope", () => ({
  useActiveTenantScopeKey: () => "tenant-1",
}));

vi.mock("@modules/profile/di", () => ({
  container: {
    securityRepository: {
      getAuditTrail: mockGetAuditTrail,
    },
  },
}));

vi.mock("@core/common/file-download", () => ({
  buildCsvBlobWithBom: mockBuildCsvBlobWithBom,
  downloadBlobFile: mockDownloadBlobFile,
}));

import { useComplianceAuditViewModel } from "../viewmodels/useComplianceAuditViewModel";

describe("useComplianceAuditViewModel", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("exports filtered audit entries via canonical buildCsvBlobWithBom and downloadBlobFile", () => {
    const { result } = renderHook(() => useComplianceAuditViewModel());

    act(() => {
      result.current.exportCsv();
    });

    expect(mockBuildCsvBlobWithBom).toHaveBeenCalledTimes(1);
    expect(mockDownloadBlobFile).toHaveBeenCalledWith(
      expect.any(Blob),
      expect.stringMatching(/^scripe_audit_log_\d{4}-\d{2}-\d{2}\.csv$/),
    );
  });
});
