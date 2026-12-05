import { describe, it, expect, vi } from "vitest";
import { StaffDocumentRepository } from "../staff-member/src/data/repositories/StaffDocumentRepository";
import type { IStaffDocumentService } from "../staff-member/src/domain/interfaces/IStaffDocumentService";

describe("StaffDocumentRepository fail-closed security", () => {
  it("fails closed when createDownloadSession throws 403 and never falls back to /api/v1/downloads", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch");
    const svc: IStaffDocumentService = {
      getByStaffMemberId: vi.fn(),
      create: vi.fn(),
      delete: vi.fn(),
      createDownloadSession: vi.fn().mockRejectedValue(new Error("403 Forbidden")),
      downloadBlob: vi.fn(),
    };

    const repo = new StaffDocumentRepository(svc);
    await expect(repo.getDownloadUrl("enc-doc-1")).rejects.toThrow("403 Forbidden");
    expect(fetchSpy).not.toHaveBeenCalled();
    fetchSpy.mockRestore();
  });

  it("rejects unsafe javascript: or protocol-relative download URLs fail-closed", async () => {
    const svc: IStaffDocumentService = {
      getByStaffMemberId: vi.fn(),
      create: vi.fn(),
      delete: vi.fn(),
      createDownloadSession: vi
        .fn()
        .mockResolvedValueOnce({ downloadUrl: "javascript:alert(1)", expiresAt: "2026-12-03" })
        .mockResolvedValueOnce({ downloadUrl: "//evil.example/payload", expiresAt: "2026-12-03" })
        .mockResolvedValueOnce({
          downloadUrl: "/api/v1/downloads/session/ok-session",
          expiresAt: "2026-12-03",
        }),
      downloadBlob: vi.fn().mockResolvedValue(new Blob(["ok"])),
    };

    const repo = new StaffDocumentRepository(svc);
    await expect(repo.getDownloadUrl("enc-doc-1")).rejects.toThrow("unsafe");
    await expect(repo.getDownloadUrl("enc-doc-1")).rejects.toThrow("unsafe");
    await expect(repo.downloadBlob("enc-doc-1")).resolves.toBeInstanceOf(Blob);
    expect(svc.downloadBlob).toHaveBeenCalledWith(
      expect.stringContaining("/api/v1/downloads/session/ok-session"),
    );
  });
});
