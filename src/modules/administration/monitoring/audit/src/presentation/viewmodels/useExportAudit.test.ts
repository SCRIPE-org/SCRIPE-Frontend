import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { AuditFilterState } from "./useAuditViewModel";

const { mockExportLogs, mockDownloadBlobFile } = vi.hoisted(() => ({
  mockExportLogs: vi.fn(),
  mockDownloadBlobFile: vi.fn(),
}));

vi.mock("@modules/monitoring/di", () => ({
  monitoringContainer: {
    auditRepository: {
      exportLogs: mockExportLogs,
    },
  },
}));

vi.mock("@core/common/file-download", () => ({
  downloadBlobFile: mockDownloadBlobFile,
}));

import { useExportAudit } from "./useExportAudit";

describe("useExportAudit", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("exports audit logs through canonical downloadBlobFile", async () => {
    const xlsxBlob = new Blob(["xlsx"], {
      type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    });
    mockExportLogs.mockResolvedValueOnce(xlsxBlob);

    const { result } = renderHook(() => useExportAudit());

    await act(async () => {
      await result.current.exportAudit({
        format: "excel",
        filters: {
          eventType: "",
          username: "",
          entityType: "",
          search: "",
          correlationId: "",
          dateFrom: "",
          dateTo: "",
        } as AuditFilterState,
      });
    });

    expect(mockExportLogs).toHaveBeenCalledWith("excel", expect.any(Object));
    expect(mockDownloadBlobFile).toHaveBeenCalledWith(xlsxBlob, "audit-export.xlsx");
  });
});
