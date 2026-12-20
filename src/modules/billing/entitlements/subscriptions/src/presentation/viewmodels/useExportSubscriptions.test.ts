import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { mockExportSubscriptions, mockDownloadBlobFile } = vi.hoisted(() => ({
  mockExportSubscriptions: vi.fn(),
  mockDownloadBlobFile: vi.fn(),
}));

vi.mock("@modules/entitlements/di", () => ({
  entitlementsContainer: {
    subscriptionRepository: {
      exportSubscriptions: mockExportSubscriptions,
    },
  },
}));

vi.mock("@core/common/file-download", () => ({
  downloadBlobFile: mockDownloadBlobFile,
}));

import { useExportSubscriptions } from "./useExportSubscriptions";

describe("useExportSubscriptions", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("downloads exported subscriptions via canonical downloadBlobFile", async () => {
    const csvBlob = new Blob(["a,b"], { type: "text/csv" });
    mockExportSubscriptions.mockResolvedValueOnce({
      blob: csvBlob,
      filename: "subscriptions-export.csv",
    });

    const { result } = renderHook(() => useExportSubscriptions());

    await act(async () => {
      await result.current.exportSubscriptions({ format: "csv" });
    });

    expect(mockExportSubscriptions).toHaveBeenCalledWith(
      expect.objectContaining({ format: "csv" }),
    );
    expect(mockDownloadBlobFile).toHaveBeenCalledWith(csvBlob, "subscriptions-export.csv");
  });
});
