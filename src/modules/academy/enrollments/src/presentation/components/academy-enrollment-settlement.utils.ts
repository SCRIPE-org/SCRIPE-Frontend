import type { CellStatusDotTone } from "@core/crud";
import type {
  AcademyEnrollment,
  BillingStatus,
  EnrollmentSettlementMode,
} from "../../domain/entities/AcademyEnrollment";

export interface EnrollmentBillingDisplay {
  labelKey: string;
  tone: CellStatusDotTone;
}

const STANDARD_BILLING_TONES: Record<BillingStatus, CellStatusDotTone> = {
  Paid: "success",
  Invoiced: "info",
  Unbilled: "neutral",
  Overdue: "danger",
  Waived: "neutral",
  FinanceUnavailable: "warning",
  PendingExternalReference: "warning",
  ExternallyConfirmed: "info",
  FreeNonCommercial: "neutral",
};

const STANDARD_BILLING_KEYS: Record<BillingStatus, string> = {
  Paid: "academyEnrollments.billingPaid",
  Invoiced: "academyEnrollments.billingInvoiced",
  Waived: "academyEnrollments.billingWaived",
  Overdue: "academyEnrollments.billingOverdue",
  Unbilled: "academyEnrollments.billingUnbilled",
  FinanceUnavailable: "academyEnrollments.billingFinanceUnavailable",
  PendingExternalReference: "academyEnrollments.billingPendingExternal",
  ExternallyConfirmed: "academyEnrollments.billingExternallyConfirmed",
  FreeNonCommercial: "academyEnrollments.billingFreeNonCommercial",
};

/**
 * Resolves honest billing display metadata so unavailable Finance or external/free
 * enrollments never render a misleading "Paid" status badge.
 */
export function resolveEnrollmentBillingDisplay(item: AcademyEnrollment): EnrollmentBillingDisplay {
  if (item.billingStatus === "FinanceUnavailable") {
    return { labelKey: "academyEnrollments.billingFinanceUnavailable", tone: "warning" };
  }
  if (item.settlementMode === "FreeNonCommercial" || item.billingStatus === "FreeNonCommercial") {
    return { labelKey: "academyEnrollments.billingFreeNonCommercial", tone: "neutral" };
  }
  if (
    item.settlementMode === "ExternalSettlement" ||
    item.billingStatus === "ExternallyConfirmed" ||
    item.billingStatus === "PendingExternalReference"
  ) {
    if (
      item.externalSettlementStatus === "ExternallyConfirmed" ||
      item.billingStatus === "ExternallyConfirmed"
    ) {
      return { labelKey: "academyEnrollments.billingExternallyConfirmed", tone: "info" };
    }
    return { labelKey: "academyEnrollments.billingPendingExternal", tone: "warning" };
  }
  return {
    labelKey: STANDARD_BILLING_KEYS[item.billingStatus] ?? "academyEnrollments.billingUnbilled",
    tone: STANDARD_BILLING_TONES[item.billingStatus] ?? "neutral",
  };
}

/**
 * Resolves the settlement mode label key for tables and detail drawers.
 */
export function resolveEnrollmentSettlementLabelKey(mode?: EnrollmentSettlementMode): string {
  switch (mode) {
    case "ExternalSettlement":
      return "academyEnrollments.settlementExternal";
    case "FreeNonCommercial":
      return "academyEnrollments.settlementFree";
    case "NativeFinance":
    default:
      return "academyEnrollments.settlementNativeFinance";
  }
}

/**
 * Determines whether an enrollment is commercially settled or exempt for activation.
 */
export function isEnrollmentSettledForActivation(item: AcademyEnrollment): boolean {
  if (item.settlementMode === "FreeNonCommercial" || item.billingStatus === "FreeNonCommercial") {
    return (
      item.priceAmount <= 0 ||
      item.billingStatus === "Waived" ||
      item.billingStatus === "FreeNonCommercial"
    );
  }
  if (item.settlementMode === "ExternalSettlement") {
    return (
      item.externalSettlementStatus === "ExternallyConfirmed" ||
      item.billingStatus === "ExternallyConfirmed"
    );
  }
  return item.billingStatus === "Paid" || item.billingStatus === "Waived";
}

/**
 * Returns true when native Finance handoff may be offered for an enrollment.
 */
export function canShowEnrollmentFinanceHandoff(
  item: AcademyEnrollment,
  canUpdate: boolean,
  financeEnabled: boolean,
): boolean {
  return (
    canUpdate &&
    financeEnabled &&
    (item.settlementMode ?? "NativeFinance") === "NativeFinance" &&
    (item.status === "Draft" || item.status === "Review") &&
    item.billingStatus === "Unbilled"
  );
}

/**
 * Returns true when an external settlement reference can be confirmed on the enrollment.
 */
export function canConfirmEnrollmentExternalSettlement(
  item: AcademyEnrollment,
  canUpdate: boolean,
): boolean {
  return (
    canUpdate &&
    item.settlementMode === "ExternalSettlement" &&
    item.externalSettlementStatus !== "ExternallyConfirmed" &&
    item.status !== "Cancelled" &&
    item.status !== "Withdrawn" &&
    item.status !== "Completed"
  );
}
