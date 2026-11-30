import { describe, it, expect, vi, beforeEach } from "vitest";
import { ProgramOfferingsService } from "./ProgramOfferingsService";
import type { IApiService } from "@core/interfaces/api.interface";
import type { CreateOfferingPayload } from "../../domain/entities/ProgramOffering";

describe("ProgramOfferingsService", () => {
  let service: ProgramOfferingsService;
  let mockApi: {
    get: ReturnType<typeof vi.fn>;
    post: ReturnType<typeof vi.fn>;
    put: ReturnType<typeof vi.fn>;
    delete: ReturnType<typeof vi.fn>;
    patch: ReturnType<typeof vi.fn>;
  };

  beforeEach(() => {
    mockApi = {
      get: vi.fn(),
      post: vi.fn(),
      put: vi.fn(),
      delete: vi.fn(),
      patch: vi.fn(),
    };
    service = new ProgramOfferingsService(mockApi as unknown as IApiService);
  });

  it("fetches offerings with branch filter", async () => {
    const mockOfferings = [
      { id: "o1", nameEn: "Term 1 Offering", branchId: "b1", maxCapacity: 25 },
    ];
    mockApi.get.mockResolvedValue(mockOfferings);

    const res = await service.getOfferings("b1");

    expect(mockApi.get).toHaveBeenCalledWith(
      expect.stringContaining("/academy/offerings?branchId=b1")
    );
    expect(res).toEqual(mockOfferings);
  });

  it("creates an offering with complete payload", async () => {
    const payload: CreateOfferingPayload = {
      programId: "p1",
      branchId: "b1",
      seasonId: "s1",
      nameEn: "Term 1 Evening",
      nameAr: "الفصل الأول المسائي",
      startDate: "2026-09-01",
      endDate: "2026-12-15",
      maxCapacity: 20,
      minCapacity: 5,
    };
    const created = { id: "o-new", ...payload, enrolledCount: 0, status: "Draft" };
    mockApi.post.mockResolvedValue(created);

    const res = await service.createOffering(payload);

    expect(mockApi.post).toHaveBeenCalledWith(
      expect.stringContaining("/academy/offerings"),
      payload
    );
    expect(res).toEqual(created);
  });

  it("fetches operational branches via injected organization API client", async () => {
    const mockOrgApi = {
      get: vi.fn().mockResolvedValue({
        items: [{ id: "branch-1", nameEn: "Riyadh Main", nameAr: "فرع الرياض" }],
      }),
    };
    const serviceWithOrg = new ProgramOfferingsService(
      mockApi as unknown as IApiService,
      mockOrgApi as unknown as IApiService
    );

    const branches = await serviceWithOrg.getBranches();

    expect(mockOrgApi.get).toHaveBeenCalledWith("/v1/Branches?pageSize=100");
    expect(branches).toEqual([
      { id: "branch-1", nameEn: "Riyadh Main", nameAr: "فرع الرياض" },
    ]);
  });

  it("fails closed when fetching branches without organization API client", async () => {
    await expect(service.getBranches()).rejects.toThrow(
      "Organization branch API client is not configured."
    );
  });
});
