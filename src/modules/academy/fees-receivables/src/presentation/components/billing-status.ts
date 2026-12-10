import type { ComponentProps } from "react";
import type { Badge } from "@core/ui/badge";

type BadgeVariant = ComponentProps<typeof Badge>["variant"];

const BILLING_STATUS_VARIANTS: Record<string, BadgeVariant> = {
  Paid: "success",
  CreditBalance: "success",
  PartiallyPaid: "warning",
  PendingFinanceSync: "warning",
  FinanceUnavailable: "warning",
  PendingExternalReference: "warning",
  ExternallyConfirmed: "info",
  Overdue: "destructive",
  Invoiced: "info",
  Issued: "info",
  Unbilled: "outline",
  Draft: "outline",
  Waived: "secondary",
  FreeNonCommercial: "secondary",
  Voided: "secondary",
};

const BILLING_STATUS_KEYS: Record<string, string> = {
  Unbilled: "academy.feesReceivables.status.unbilled",
  Draft: "academy.feesReceivables.status.unbilled",
  Invoiced: "academy.feesReceivables.status.invoiced",
  Issued: "academy.feesReceivables.status.invoiced",
  Paid: "academy.feesReceivables.status.paid",
  CreditBalance: "academy.feesReceivables.status.paid",
  PartiallyPaid: "academy.feesReceivables.status.partiallyPaid",
  Overdue: "academy.feesReceivables.status.overdue",
  Waived: "academy.feesReceivables.status.waived",
  PendingFinanceSync: "academy.feesReceivables.status.pendingFinanceSync",
  FinanceUnavailable: "academy.feesReceivables.status.financeUnavailable",
  FreeNonCommercial: "academy.feesReceivables.status.freeNonCommercial",
  PendingExternalReference: "academy.feesReceivables.status.pendingExternalReference",
  ExternallyConfirmed: "academy.feesReceivables.status.externallyConfirmed",
  Voided: "academy.feesReceivables.status.voided",
};

/**
 * Resolves the Nexus semantic badge variant for a canonical or raw billing status.
 */
export function getBillingStatusVariant(status: string): BadgeVariant {
  return BILLING_STATUS_VARIANTS[status] ?? "outline";
}

/**
 * Translates recognized billing statuses and preserves unknown raw statuses verbatim
 * rather than misleadingly defaulting to "Unbilled".
 */
export function resolveBillingStatusLabel(status: string, t: (key: string) => string): string {
  const key = BILLING_STATUS_KEYS[status];
  return key ? t(key) : status || "—";
}
