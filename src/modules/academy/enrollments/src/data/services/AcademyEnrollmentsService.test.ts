import { describe, it, expect, vi, beforeEach } from "vitest";
import { AcademyEnrollmentsService } from "./AcademyEnrollmentsService";
import type { IApiService } from "@core/interfaces/api.interface";
import type {
  CreateEnrollmentPayload,
  FinanceHandoffPayload,
} from "../../domain/entities/AcademyEnrollment";

describe("AcademyEnrollmentsService", () => {
  let service: AcademyEnrollmentsService;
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
    service = new AcademyEnrollmentsService(mockApi as unknown as IApiService);
  });

  it("fetches enrollments with optional status and billing filters", async () => {
    const mockEnrollments = [
      {
        id: "en1",
        athleteId: "ath1",
        offeringId: "off1",
        status: "Active",
        billingStatus: "Unbilled",
      },
    ];
    mockApi.get.mockResolvedValue(mockEnrollments);

    const res = await service.getEnrollments("off1", "ath1", "Active", "Unbilled", "br-1");

    expect(mockApi.get).toHaveBeenCalledWith(
      expect.stringContaining(
        "/academy/enrollments?offeringId=off1&athleteId=ath1&branchId=br-1&status=Active&billingStatus=Unbilled",
      ),
    );
    expect(res).toEqual(mockEnrollments);
  });

  it("creates an enrollment via POST /academy/enrollments with Idempotency-Key", async () => {
    const payload: CreateEnrollmentPayload = {
      athleteId: "ath1",
      offeringId: "off1",
      priceAmount: 1250,
      priceCurrency: "SAR",
      catalogPriceId: "price-quote-123",
    };
    const created = { id: "en-new", ...payload, status: "Active", billingStatus: "Unbilled" };
    mockApi.post.mockResolvedValue(created);

    const res = await service.createEnrollment(payload, "idem-create-1");

    expect(mockApi.post).toHaveBeenCalledWith(
      expect.stringContaining("/academy/enrollments"),
      payload,
      undefined,
      { idempotencyKey: "idem-create-1" },
    );
    expect(res.id).toBe("en-new");
    expect(res.priceAmount).toBe(1250);
  });

  it("hands off enrollment to finance via POST :id/finance-handoff", async () => {
    const payload: FinanceHandoffPayload = { notes: "Issue monthly invoice" };
    const invoiced = {
      id: "en1",
      billingStatus: "Invoiced",
      financeInvoiceReference: "INV-20261027-EN1",
    };
    mockApi.post.mockResolvedValue(invoiced);

    const res = await service.handoffToFinance("en1", payload, "idem-handoff-1");

    expect(mockApi.post).toHaveBeenCalledWith(
      expect.stringContaining("/academy/enrollments/en1/finance-handoff"),
      payload,
      undefined,
      { idempotencyKey: "idem-handoff-1" },
    );
    expect(res.billingStatus).toBe("Invoiced");
    expect(res.financeInvoiceReference).toBe("INV-20261027-EN1");
  });

  it("activates enrollment with commercial override fields and withdraws via POST :id/withdraw", async () => {
    const activated = { id: "en1", status: "Active" };
    mockApi.post.mockResolvedValueOnce(activated);
    await service.activateEnrollment(
      "en/1",
      {
        commercialExceptionReason: "Scholarship",
        commercialExceptionJustification: "Approved by director",
      },
      "idem-act-1",
    );
    expect(mockApi.post).toHaveBeenCalledWith(
      expect.stringContaining("/academy/enrollments/en%2F1/activate"),
      {
        commercialExceptionReason: "Scholarship",
        commercialExceptionJustification: "Approved by director",
      },
      undefined,
      { idempotencyKey: "idem-act-1" },
    );

    const withdrawn = { id: "en1", status: "Withdrawn" };
    mockApi.post.mockResolvedValueOnce(withdrawn);
    const res = await service.withdrawEnrollment("en/1", { reason: "Relocated" }, "idem-wd-1");
    expect(mockApi.post).toHaveBeenCalledWith(
      expect.stringContaining("/academy/enrollments/en%2F1/withdraw"),
      { reason: "Relocated" },
      undefined,
      { idempotencyKey: "idem-wd-1" },
    );
    expect(res.status).toBe("Withdrawn");
  });

  it("forwards settlementMode and confirms external settlement via POST :id/confirm-external-settlement", async () => {
    const extPayload: CreateEnrollmentPayload = {
      athleteId: "ath1",
      offeringId: "off1",
      priceAmount: 900,
      priceCurrency: "SAR",
      settlementMode: "ExternalSettlement",
      externalSettlementReference: "EXT-001",
    };
    mockApi.post.mockResolvedValueOnce({ id: "en-ext", ...extPayload });

    await service.createEnrollment(extPayload, "idem-ext-create");
    expect(mockApi.post).toHaveBeenCalledWith(
      expect.stringContaining("/academy/enrollments"),
      extPayload,
      undefined,
      { idempotencyKey: "idem-ext-create" },
    );

    mockApi.post.mockResolvedValueOnce({
      id: "en-ext",
      settlementMode: "ExternalSettlement",
      externalSettlementStatus: "ExternallyConfirmed",
      externalSettlementReference: "EXT-CONFIRMED-9",
    });

    const settled = await service.confirmExternalSettlement(
      "en-ext",
      { externalSettlementReference: "EXT-CONFIRMED-9", notes: "Verified receipt" },
      "idem-confirm-ext",
    );

    expect(mockApi.post).toHaveBeenCalledWith(
      expect.stringContaining("/academy/enrollments/en-ext/confirm-external-settlement"),
      { externalSettlementReference: "EXT-CONFIRMED-9", notes: "Verified receipt" },
      undefined,
      { idempotencyKey: "idem-confirm-ext" },
    );
    expect(settled.externalSettlementStatus).toBe("ExternallyConfirmed");
  });
});
