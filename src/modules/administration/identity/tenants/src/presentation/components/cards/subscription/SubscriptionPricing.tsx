import { useI18n } from "@core/providers/i18n-provider";
import { Badge } from "@core/ui/badge";
import { Shield, Globe, Gift, Tag } from "lucide-react";
import { SUPPORTED_CURRENCIES } from "@core/constants/currencies";
import { useConvertedAmount } from "@core/hooks/useConvertedAmount";
import type { SubscriptionView } from "./subscriptionTypes";

export function SubscriptionPricing({
  subscription,
  isInternal,
}: Pick<SubscriptionView, "subscription" | "isInternal">) {
  const { t } = useI18n();
  const { formatDisplay } = useConvertedAmount();
  return (
    <>
      {/* ── Pricing Info / Internal Sovereign / Free Plan Banner ── */}
      {isInternal &&
      (subscription.type === "Free" ||
        (subscription.type === "Lifetime" && (subscription.totalAmount ?? 0) === 0)) ? (
        <div className="flex items-center gap-3 rounded-nx-md border border-info/25 bg-info/10 p-4 text-info">
          <Shield className="h-5 w-5 shrink-0 text-info" />
          <div>
            <p className="text-sm font-semibold">{t("tenant.internalSovereignTitle")}</p>
            <p className="mt-0.5 text-xs text-nx-ink-2">{t("tenant.internalSovereignDesc")}</p>
          </div>
        </div>
      ) : subscription.type === "Free" ||
        (subscription.type === "Lifetime" && subscription.totalAmount === 0) ? (
        <div className="flex items-center gap-3 rounded-nx-md border border-success/20 bg-success/5 p-4 text-success">
          <Gift className="h-5 w-5 shrink-0 text-success" />
          <div>
            <p className="text-sm font-semibold">{t("tenant.freePlanTitle")}</p>
            <p className="mt-0.5 text-xs text-nx-ink-2">{t("tenant.freePlanDesc")}</p>
          </div>
        </div>
      ) : (
        subscription.currency &&
        subscription.totalAmount != null && (
          <div className="space-y-3 rounded-nx-md border border-nx-line bg-nx-raised p-3">
            <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
              <div className="space-y-1">
                <p className="text-xs font-medium text-nx-ink-2">{t("tenant.billingCurrency")}</p>
                <div className="flex items-center gap-1.5">
                  {SUPPORTED_CURRENCIES.find((c) => c.code === subscription.currency)?.flag ? (
                    <span className="text-sm" aria-hidden="true">
                      {SUPPORTED_CURRENCIES.find((c) => c.code === subscription.currency)?.flag}
                    </span>
                  ) : (
                    <Globe className="h-3.5 w-3.5 text-nx-ink-2" aria-hidden="true" />
                  )}
                  <span className="text-sm font-bold tabular-nums">{subscription.currency}</span>
                </div>
              </div>
              <div className="space-y-1">
                <p className="text-xs font-medium text-nx-ink-2">{t("tenant.baseAmount")}</p>
                <p className="text-sm font-medium tabular-nums">
                  {formatDisplay(
                    subscription.baseAmount ?? subscription.totalAmount,
                    subscription.currency,
                  )}
                </p>
              </div>
              {(subscription.adjustmentAmount ?? 0) !== 0 && (
                <div className="space-y-1">
                  <p className="text-xs font-medium text-nx-ink-2">
                    {(subscription.adjustmentAmount ?? 0) < 0
                      ? t("tenant.entitlementLabels.overridesDiscount")
                      : t("tenant.entitlementLabels.overridesTotalCost")}
                  </p>
                  <p
                    className={`text-sm font-bold tabular-nums ${
                      (subscription.adjustmentAmount ?? 0) < 0 ? "text-success" : "text-warning"
                    }`}
                  >
                    {(subscription.adjustmentAmount ?? 0) > 0 ? "+" : ""}
                    {formatDisplay(subscription.adjustmentAmount!, subscription.currency)}
                  </p>
                </div>
              )}
              {subscription.currency !== "USD" && subscription.exchangeRateToUsd && (
                <div className="space-y-1">
                  <p className="text-xs font-medium text-nx-ink-2">{t("tenant.exchangeRate")}</p>
                  <p className="font-mono text-xs tabular-nums text-nx-ink-2">
                    1 {subscription.currency} = {subscription.exchangeRateToUsd.toFixed(4)} USD
                  </p>
                </div>
              )}
              {subscription.appliedPromotionName && (
                <div className="space-y-1">
                  <p className="text-xs font-medium text-nx-ink-2">
                    {t("tenant.appliedPromotion")}
                  </p>
                  <Badge variant="secondary" className="gap-1 bg-success/10 text-success">
                    <Tag className="h-3 w-3" aria-hidden="true" />
                    {subscription.appliedPromotionName}
                    {subscription.promotionDiscount != null &&
                      subscription.promotionDiscount > 0 && (
                        <span className="ms-1 tabular-nums">
                          (–
                          {formatDisplay(subscription.promotionDiscount, subscription.currency)})
                        </span>
                      )}
                  </Badge>
                </div>
              )}
            </div>

            {/* Grand Total Bar — only when there are adjustments */}
            {(subscription.adjustmentAmount ?? 0) !== 0 && (
              <div className="flex items-center justify-between rounded-nx-md border border-[color:color-mix(in_srgb,var(--nx-accent)_20%,transparent)] bg-nx-accent-wash px-3 py-2">
                <span className="text-xs font-medium text-nx-ink-2">{t("tenant.grandTotal")}</span>
                <span className="text-sm font-bold tabular-nums text-nx-accent">
                  {formatDisplay(subscription.totalAmount, subscription.currency)}
                </span>
              </div>
            )}
          </div>
        )
      )}
    </>
  );
}
