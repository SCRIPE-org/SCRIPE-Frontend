import { formatDateUtc } from "@core/common/utils";
import type { GenericSelectOption } from "@core/crud/components/generic-select";
import type { EditionThinModel } from "../../../../domain/types/SubscriptionTypes";

export function getTypeLabel(
  type: string,
  t: (key: string) => string,
  isFreePlan?: boolean,
  isInternal?: boolean,
): string {
  if (isInternal && type === "Free") {
    return t("tenant.internalSovereignBadge");
  }
  if (!isInternal && (isFreePlan || type === "Free")) {
    return t("tenant.typeLabel.free");
  }
  const map: Record<string, string> = {
    Lifetime: t("tenant.typeLabel.lifetime"),
    Monthly: t("tenant.typeLabel.monthly"),
    Yearly: t("tenant.typeLabel.yearly"),
    Trial: t("tenant.typeLabel.trial"),
    AddOn: t("tenant.typeLabel.addon"),
    Free: t("tenant.typeLabel.free"),
  };
  return map[type] || type;
}

export function getStatusLabel(status: string, t: (key: string) => string): string {
  const map: Record<string, string> = {
    Active: t("tenant.statusLabel.active"),
    PendingPayment: t("tenant.statusLabel.pendingPayment"),
    Trialing: t("tenant.statusLabel.trialing"),
    Suspended: t("tenant.statusLabel.suspended"),
    Canceled: t("tenant.statusLabel.canceled"),
    Expired: t("tenant.statusLabel.expired"),
    PastDue: t("tenant.statusLabel.pastdue"),
  };
  return map[status] || status;
}

export function formatDate(dateStr?: string, locale = "en") {
  if (!dateStr) return "—";
  return formatDateUtc(dateStr, locale);
}
export function getBillingCycleOptions(
  t: (key: string) => string,
  edition?: EditionThinModel | null,
): GenericSelectOption[] {
  if (edition?.isFree) {
    return [{ value: "Free", label: t("tenant.typeLabel.free") }];
  }
  const opts: GenericSelectOption[] = [];
  if (!edition || edition.allowMonthly !== false)
    opts.push({ value: "Monthly", label: t("tenant.typeLabel.monthly") });
  if (!edition || edition.allowYearly !== false)
    opts.push({ value: "Yearly", label: t("tenant.typeLabel.yearly") });
  if (!edition || edition.allowLifetime !== false)
    opts.push({ value: "Lifetime", label: t("tenant.typeLabel.lifetime") });
  if (!edition || edition.allowTrial !== false)
    opts.push({ value: "Trial", label: t("tenant.typeLabel.trial") });
  return opts;
}

export function getRenewOptions(
  t: (key: string) => string,
  edition?: EditionThinModel | null,
): GenericSelectOption[] {
  if (edition?.isFree) return [];
  const opts: GenericSelectOption[] = [];
  if (!edition || edition.allowMonthly !== false)
    opts.push({ value: "Monthly", label: t("tenant.renewLabel.oneMonth") });
  if (!edition || edition.allowYearly !== false)
    opts.push({ value: "Yearly", label: t("tenant.renewLabel.oneYear") });
  if (!edition || edition.allowLifetime !== false)
    opts.push({
      value: "Lifetime",
      label: t("tenant.renewLabel.lifetime"),
    });
  return opts;
}

export function getConvertOptions(
  t: (key: string) => string,
  edition?: EditionThinModel | null,
): GenericSelectOption[] {
  if (edition?.isFree) return [];
  const opts: GenericSelectOption[] = [];
  if (!edition || edition.allowMonthly !== false)
    opts.push({ value: "Monthly", label: t("tenant.typeLabel.monthly") });
  if (!edition || edition.allowYearly !== false)
    opts.push({ value: "Yearly", label: t("tenant.typeLabel.yearly") });
  if (!edition || edition.allowLifetime !== false)
    opts.push({ value: "Lifetime", label: t("tenant.typeLabel.lifetime") });
  return opts;
}
