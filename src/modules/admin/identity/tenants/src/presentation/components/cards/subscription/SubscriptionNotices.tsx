import { useMemo } from "react";
import { useI18n } from "@core/providers/i18n-provider";
import { Button } from "@core/ui/button";
import {
  CreditCard,
  XCircle,
  ArrowUpCircle,
  AlertTriangle,
  Shield,
  RotateCcw,
  ArrowDownCircle,
  DollarSign,
} from "lucide-react";
import { useConvertedAmount } from "@core/hooks/useConvertedAmount";
import { formatDateUtc } from "@core/common/utils";
import type { SubscriptionView } from "./subscriptionTypes";

export function SubscriptionNotices({
  vm,
  subscription,
  isInternal,
  onRestore,
  onReassign,
}: SubscriptionView & { onRestore: () => void; onReassign: () => void }) {
  const { t, language } = useI18n();
  const { formatDisplay } = useConvertedAmount();
  // ── Find the subscription that was directly canceled as part of the current downgrade ──
  const subscriptionStartDate = vm.subscription?.startDate;
  const subscriptionId = vm.subscription?.id;
  const subscriptionHistory = vm.subscriptionHistory;
  const isDowngraded = vm.isDowngraded;
  const previousRefundedSub = useMemo(() => {
    if (!subscriptionHistory || subscriptionHistory.length < 2 || !isDowngraded) return null;
    const currentStart = subscriptionStartDate ? new Date(subscriptionStartDate).getTime() : 0;
    // Find the most recently canceled subscription that was replaced by the current downgrade
    // It must have been canceled AROUND the time the current sub started (within 1 minute)
    return (
      subscriptionHistory.find((s) => {
        if (s.status?.toLowerCase() !== "canceled" || s.id === subscriptionId) return false;
        const endTime = s.endDate ? new Date(s.endDate).getTime() : 0;
        // Must have been canceled within 1 minute of the current sub's start (same operation)
        return Math.abs(endTime - currentStart) < 60000;
      }) ?? null
    );
  }, [subscriptionHistory, isDowngraded, subscriptionStartDate, subscriptionId]);
  return (
    <>
      {/* ── Expiration Warning ── */}
      {vm.daysRemaining !== null && vm.daysRemaining > 0 && vm.daysRemaining <= 7 && (
        <div className="flex items-center gap-2 rounded-nx-md border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          <span>{t("tenant.expiringWarning", { days: vm.daysRemaining ?? 0 })}</span>
        </div>
      )}

      {/* ── Suspended Banner ── */}
      {vm.isSuspended && (
        <div className="flex items-center gap-2 rounded-nx-md border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">
          <Shield className="h-4 w-4 shrink-0" />
          <span>{t("tenant.suspendedBanner")}</span>
        </div>
      )}

      {/* ── Downgraded Banner ── */}
      {vm.isDowngraded && (
        <div className="flex items-center justify-between gap-2 rounded-nx-md border border-warning/30 bg-warning/5 p-3 text-sm text-warning">
          <div className="flex items-center gap-2">
            <ArrowDownCircle className="h-4 w-4 shrink-0" />
            <span>
              {t("tenant.downgradedBanner")} <strong>{vm.downgradedFromEditionName}</strong>
              {" ("}
              {vm.downgradedFromType}
              {")"}
              {vm.downgradedAt && <> — {formatDateUtc(vm.downgradedAt, language)}</>}
            </span>
          </div>
          {!isInternal && (
            <Button variant="outline" size="sm" onClick={onRestore}>
              <RotateCcw className="me-1.5 h-3.5 w-3.5" />
              {t("tenant.restoreOriginalPlan")}
            </Button>
          )}
        </div>
      )}

      {/* ── Refund Info Banner (from the subscription canceled in this downgrade) ── */}
      {previousRefundedSub &&
        previousRefundedSub.refundType &&
        previousRefundedSub.refundType !== "None" &&
        (previousRefundedSub.refundAmount ?? 0) > 0 && (
          <div className="space-y-1 rounded-nx-md border border-success/30 bg-success/5 p-3">
            <div className="flex items-center gap-2 text-sm font-medium text-success">
              <DollarSign className="h-4 w-4 shrink-0" />
              <span>
                {previousRefundedSub.refundType === "Full"
                  ? t("tenant.fullRefundIssued")
                  : t("tenant.partialRefundIssued")}
                {previousRefundedSub.refundAmount != null && (
                  <span className="ms-1 font-bold tabular-nums">
                    {formatDisplay(
                      previousRefundedSub.refundAmount,
                      previousRefundedSub.currency || "USD",
                    )}
                  </span>
                )}
                {previousRefundedSub.refundedAt && (
                  <span className="ms-1 text-xs text-nx-ink-2">
                    — {formatDateUtc(previousRefundedSub.refundedAt, language)}
                  </span>
                )}
              </span>
            </div>
            {previousRefundedSub.refundReason && (
              <p className="ps-6 text-xs text-nx-ink-2">
                {t("tenant.refundReason")}: {previousRefundedSub.refundReason}
              </p>
            )}
            <p className="ps-6 text-xs text-nx-ink-2">
              {t("tenant.previousPlan")}: {previousRefundedSub.editionName} (
              {previousRefundedSub.type})
              {previousRefundedSub.totalAmount != null && (
                <span className="ms-1 tabular-nums">
                  —{" "}
                  {formatDisplay(
                    previousRefundedSub.totalAmount,
                    previousRefundedSub.currency || "USD",
                  )}
                </span>
              )}
            </p>
          </div>
        )}

      {/* ── Current Subscription Refund Info ── */}
      {subscription.refundType &&
        subscription.refundType !== "None" &&
        (subscription.refundAmount ?? 0) > 0 && (
          <div className="rounded-nx-md border border-warning/30 bg-warning/5 p-3">
            <div className="flex items-center gap-2 text-sm font-medium text-warning">
              <DollarSign className="h-4 w-4 shrink-0" />
              <span>
                {subscription.refundType === "Full"
                  ? t("tenant.fullRefundApplied")
                  : t("tenant.partialRefundApplied")}
                {subscription.refundAmount != null && (
                  <span className="ms-1 font-bold tabular-nums">
                    {formatDisplay(subscription.refundAmount, subscription.currency || "USD")}
                  </span>
                )}
                {subscription.refundedAt && (
                  <span className="ms-1 text-xs text-nx-ink-2">
                    — {formatDateUtc(subscription.refundedAt, language)}
                  </span>
                )}
              </span>
            </div>
            {subscription.refundReason && (
              <p className="ps-6 text-xs text-nx-ink-2">
                {t("tenant.refundReason")}: {subscription.refundReason}
              </p>
            )}
          </div>
        )}

      {/* ── Past Due Banner ── */}
      {vm.isPastDue && (
        <div className="flex items-center gap-2 rounded-nx-md border border-warning/30 bg-warning/5 p-3 text-sm text-warning">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          <span>{t("tenant.pastDueBanner")}</span>
        </div>
      )}

      {/* ── Canceled Banner ── */}
      {vm.isCanceled && (
        <div className="flex items-center justify-between gap-2 rounded-nx-md border border-nx-line bg-nx-raised p-3 text-sm">
          <div className="flex items-center gap-2 text-nx-ink-2">
            <XCircle className="h-4 w-4 shrink-0" />
            <span>{t("tenant.canceledBanner")}</span>
          </div>
          {vm.canReassign && !isInternal && (
            <Button variant="outline" size="sm" onClick={onReassign}>
              <ArrowUpCircle className="me-1.5 h-3.5 w-3.5" />
              {t("tenant.reassignPlan")}
            </Button>
          )}
        </div>
      )}

      {/* ── Expired Banner ── */}
      {vm.isExpired && (
        <div className="flex items-center justify-between gap-2 rounded-nx-md border border-destructive/30 bg-destructive/5 p-3 text-sm">
          <div className="flex items-center gap-2 text-destructive">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span>{t("tenant.expiredBanner")}</span>
          </div>
          {vm.canReassign && !isInternal && (
            <Button variant="outline" size="sm" onClick={onReassign}>
              <ArrowUpCircle className="me-1.5 h-3.5 w-3.5" />
              {t("tenant.reassignPlan")}
            </Button>
          )}
        </div>
      )}

      {/* ── Fallback Info Badge ── */}
      {vm.hasFallback && !vm.isCanceled && !vm.isExpired && (
        <div className="flex items-center gap-2 rounded-nx-md border border-info/30 bg-info/5 p-3 text-sm text-info">
          <ArrowDownCircle className="h-4 w-4 shrink-0" />
          <span>
            {vm.subscription?.type === "Lifetime"
              ? t("tenant.fallbackOnAction")
              : t("tenant.fallbackInfo")}
            {" → "}
            <strong>{vm.fallbackEditionName}</strong>
            {vm.expiryBehavior === "Suspend" && (
              <span className="ms-1 text-xs text-nx-ink-2">({t("tenant.fullSuspendMode")})</span>
            )}
          </span>
        </div>
      )}

      {/* ── M-3: PendingPayment Warning Banner ── */}
      {vm.isPendingPayment && (
        <div className="flex items-center justify-between gap-2 rounded-nx-md border border-warning/30 bg-warning/5 p-3 text-sm text-warning">
          <div className="flex items-center gap-2">
            <CreditCard className="h-4 w-4 shrink-0" />
            <span>{t("tenant.pendingPaymentBanner")}</span>
          </div>
        </div>
      )}
    </>
  );
}
