import { describe, expect, it } from "vitest";
import type { AcademyEnrollment } from "../../domain/entities/AcademyEnrollment";
import {
  canConfirmEnrollmentExternalSettlement,
  canShowEnrollmentFinanceHandoff,
  isEnrollmentSettledForActivation,
  resolveEnrollmentBillingDisplay,
} from "./academy-enrollment-settlement.utils";

function makeEnrollment(overrides: Partial<AcademyEnrollment> = {}): AcademyEnrollment {
  return {
    id: "enr-1",
    athleteId: "ath-1",
    offeringId: "off-1",
    enrollmentDate: "2026-09-01",
    status: "Review",
    priceAmount: 500,
    priceCurrency: "SAR",
    billingStatus: "Unbilled",
    settlementMode: "NativeFinance",
    ...overrides,
  };
}

describe("academy-enrollment-settlement utils", () => {
  it("never resolves Paid for FinanceUnavailable, ExternalSettlement, or FreeNonCommercial", () => {
    expect(
      resolveEnrollmentBillingDisplay(makeEnrollment({ billingStatus: "FinanceUnavailable" }))
        .labelKey,
    ).toBe("academyEnrollments.billingFinanceUnavailable");

    expect(
      resolveEnrollmentBillingDisplay(
        makeEnrollment({
          settlementMode: "ExternalSettlement",
          externalSettlementStatus: "PendingExternalReference",
        }),
      ).labelKey,
    ).toBe("academyEnrollments.billingPendingExternal");

    expect(
      resolveEnrollmentBillingDisplay(
        makeEnrollment({
          settlementMode: "ExternalSettlement",
          externalSettlementStatus: "ExternallyConfirmed",
        }),
      ).labelKey,
    ).toBe("academyEnrollments.billingExternallyConfirmed");

    expect(
      resolveEnrollmentBillingDisplay(
        makeEnrollment({
          settlementMode: "FreeNonCommercial",
          priceAmount: 0,
          billingStatus: "Waived",
        }),
      ).labelKey,
    ).toBe("academyEnrollments.billingFreeNonCommercial");
  });

  it("hides Finance handoff when Finance is disabled or enrollment is non-native", () => {
    const native = makeEnrollment({ status: "Review", billingStatus: "Unbilled" });
    expect(canShowEnrollmentFinanceHandoff(native, true, true)).toBe(true);
    expect(canShowEnrollmentFinanceHandoff(native, true, false)).toBe(false);
    expect(
      canShowEnrollmentFinanceHandoff(
        makeEnrollment({ settlementMode: "ExternalSettlement" }),
        true,
        true,
      ),
    ).toBe(false);
  });

  it("supports external confirmation and settlement activation checks without Finance", () => {
    const extPending = makeEnrollment({
      settlementMode: "ExternalSettlement",
      externalSettlementStatus: "PendingExternalReference",
    });
    expect(canConfirmEnrollmentExternalSettlement(extPending, true)).toBe(true);
    expect(isEnrollmentSettledForActivation(extPending)).toBe(false);

    const extConfirmed = makeEnrollment({
      settlementMode: "ExternalSettlement",
      externalSettlementStatus: "ExternallyConfirmed",
    });
    expect(canConfirmEnrollmentExternalSettlement(extConfirmed, true)).toBe(false);
    expect(isEnrollmentSettledForActivation(extConfirmed)).toBe(true);

    const free = makeEnrollment({ settlementMode: "FreeNonCommercial", priceAmount: 0 });
    expect(isEnrollmentSettledForActivation(free)).toBe(true);
  });
});
