import type { SubscriptionType } from "../../../../domain/types/SubscriptionTypes";
import type { SubscriptionViewModel } from "./subscriptionTypes";

type Promotion = SubscriptionViewModel["changePlanPromotionsRaw"][number];
export function eligiblePlanPromotions(
  promotions: readonly Promotion[],
  cycle: SubscriptionType,
  now: Date,
) {
  return promotions.filter((p) => {
    if (!p.isActive) return false;
    if (p.validUntil && new Date(p.validUntil) < now) return false;
    if (p.validFrom && new Date(p.validFrom) > now) return false;
    if (p.maxRedemptions != null && p.currentRedemptions >= p.maxRedemptions) return false;
    if (!p.applicableCycle) return true;
    return (
      (cycle === "Monthly" || cycle === "Yearly" || cycle === "Lifetime") &&
      p.applicableCycle === cycle
    );
  });
}
