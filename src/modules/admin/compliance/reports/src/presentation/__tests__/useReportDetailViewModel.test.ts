import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { mockGetById, mockDownload, mockDownloadWithMeta, mockDownloadBlobFile, mockToast } =
  vi.hoisted(() => ({
    mockGetById: vi.fn(),
    mockDownload: vi.fn(),
    mockDownloadWithMeta: vi.fn(),
    mockDownloadBlobFile: vi.fn(),
    mockToast: vi.fn(),
  }));

vi.mock("@modules/compliance/di", () => ({
  complianceContainer: {
    reportRepository: {
      getById: mockGetById,
      download: mockDownload,
      downloadWithMeta: mockDownloadWithMeta,
    },
  },
}));

vi.mock("@core/common/file-download", () => ({
  downloadBlobFile: mockDownloadBlobFile,
}));

vi.mock("@core/providers/i18n-provider", () => ({
  useI18n: () => ({ t: (key: string) => key }),
}));

vi.mock("@core/hooks/use-enhanced-toast", () => ({
  toast: mockToast,
}));

vi.mock("@tanstack/react-query", () => ({
  useQuery: () => ({
    data: { id: "rep-1", isPending: false },
    isLoading: false,
    isError: false,
    refetch: vi.fn(),
  }),
  useMutation: (config: {
    mutationFn: (arg: "csv" | "json" | "xlsx" | "pdf") => Promise<unknown>;
    onSuccess?: (res: unknown, arg: "csv" | "json" | "xlsx" | "pdf") => void;
  }) => ({
    mutate: async (arg: "csv" | "json" | "xlsx" | "pdf") => {
      const res = await config.mutationFn(arg);
      config.onSuccess?.(res, arg);
    },
    isPending: false,
  }),
}));

import { useReportDetailViewModel } from "../viewmodels/useReportDetailViewModel";

describe("useReportDetailViewModel", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("downloads compliance report via downloadWithMeta and downloadBlobFile", async () => {
    const xlsxBlob = new Blob(["xlsx-bytes"], {
      type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    });
    mockDownloadWithMeta.mockResolvedValueOnce({
      blob: xlsxBlob,
      filename: "gdpr-q4.xlsx",
    });

    const { result } = renderHook(() => useReportDetailViewModel("rep-1"));

    await act(async () => {
      await result.current.downloadExport("xlsx");
    });

    expect(mockDownloadWithMeta).toHaveBeenCalledWith("rep-1", "xlsx");
    expect(mockDownloadBlobFile).toHaveBeenCalledWith(xlsxBlob, "gdpr-q4.xlsx");
    expect(mockToast).toHaveBeenCalledWith({ title: "common.success", variant: "default" });
  });
});
