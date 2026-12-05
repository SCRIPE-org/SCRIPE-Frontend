/**
 * HeroCard — Subscription Status Hero
 *
 * Large card at the top showing status, edition, date range, pricing.
 */
"use client";

import { formatDistanceToNow } from "date-fns";
import { cn, formatUtc } from "@core/common/utils";
import { Card, CardContent, CardHeader } from "@core/ui/card";
import { Badge } from "@core/ui/badge";
import {
  CalendarDays,
  Crown,
  DollarSign,
  Infinity as InfinityIcon,
  Tag,
  Timer,
} from "lucide-react";
import { STATUS_VARIANTS, TYPE_VARIANTS, TYPE_KEY_MAP, STATUS_KEY_MAP } from "../../constants";
import { STATUS_STYLES, DEFAULT_STATUS_STYLE } from "./status-styles";
import { HeroActions } from "./HeroActions";
import type { SubscriptionListItem } from "../../../domain/entities/Subscription";
import type { useSubscriptionsViewModel } from "../../viewmodels/useSubscriptionsViewModel";

interface HeroCardProps {
  sub: SubscriptionListItem;
  vm: ReturnType<typeof useSubscriptionsViewModel>;
  t: (key: string, params?: Record<string, string | number>) => string;
  isInternal?: boolean;
}

/**
 * Presentation UI component rendering the hero card.
 * Arranges layout boundaries and accessibility targets (WCAG, tab index) using the core design library (@core/ui/*). Coordinates text fields, submit indicators, and validation warning messages.
 */
export function HeroCard({ sub, vm, t, isInternal }: HeroCardProps) {
  const resolvedInternal = isInternal ?? Boolean(vm.isInternalTenant);
  const style = STATUS_STYLES[sub.status] ?? DEFAULT_STATUS_STYLE;

  const totalAmount = sub.totalAmount;
  const currency = sub.currency;
  const formattedAmount =
    totalAmount && currency
      ? new Intl.NumberFormat("en-US", {
          style: "currency",
          currency: currency,
          minimumFractionDigits: 2,
        }).format(totalAmount)
      : null;

  const subType = sub.type;
  const typeKey = TYPE_KEY_MAP[subType] ?? subType;
  const billingCycle = t(`entSubscriptions.${typeKey}`) || subType;

  return (
    <Card>
      <CardHeader className="pb-2">
        <div className="flex items-start justify-between gap-4">
          {/* Status + Edition */}
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <div className="flex items-center gap-2">
                <span
                  className={cn("h-2.5 w-2.5 rounded-full", style.dotColor)}
                  aria-hidden="true"
                />
                {style.icon}
              </div>
              <Badge
                variant={STATUS_VARIANTS[sub.status] ?? "outline"}
                className="text-xs font-semibold uppercase tracking-wider"
              >
                {t(`entSubscriptions.${STATUS_KEY_MAP[sub.status] ?? sub.status}`) || sub.status}
              </Badge>
              <Badge
                variant={
                  (TYPE_VARIANTS as Record<string, "default" | "secondary" | "outline">)[
                    sub.type
                  ] ?? "outline"
                }
                className="text-xs"
              >
                {billingCycle}
              </Badge>
              {resolvedInternal && (
                <Badge variant="info" className="text-xs">
                  {t("entSubscriptions.internalSovereignBadge")}
                </Badge>
              )}
            </div>

            <div className="flex items-center gap-2.5">
              <Crown className="h-6 w-6 shrink-0 text-nx-accent" aria-hidden="true" />
              <h2 className="text-2xl font-bold tracking-tight text-nx-ink">{sub.editionName}</h2>
            </div>
          </div>

          {/* Actions */}
          <div className="flex shrink-0 items-center gap-2">
            <HeroActions sub={sub} vm={vm} t={t} isInternal={resolvedInternal} />
          </div>
        </div>
      </CardHeader>

      <CardContent>
        <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
          {/* Date Range */}
          <div className="flex items-center gap-2 text-sm text-nx-ink-2">
            <CalendarDays className="h-4 w-4" aria-hidden="true" />
            <span>
              {sub.startDate ? formatUtc(sub.startDate, "MMM d, yyyy") : "—"}
              {" → "}
              {sub.endDate ? (
                formatUtc(sub.endDate, "MMM d, yyyy")
              ) : (
                <span className="inline-flex items-center gap-1">
                  <InfinityIcon className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{t("entSubscriptions.lifetime")}</span>
                </span>
              )}
            </span>
          </div>

          {/* Time remaining */}
          {sub.endDate && new Date(sub.endDate) > new Date() && (
            <div className="flex items-center gap-2 text-sm text-nx-ink-2">
              <Timer className="h-4 w-4" aria-hidden="true" />
              <span>
                {t("entSubscriptions.timeRemaining", {
                  time: formatDistanceToNow(new Date(sub.endDate)),
                })}
              </span>
            </div>
          )}

          {/* Amount */}
          {formattedAmount && (
            <div className="flex items-center gap-2">
              <DollarSign className="h-4 w-4 text-nx-ink-2" aria-hidden="true" />
              <span className="text-lg font-semibold tabular-nums text-nx-ink">
                {formattedAmount}
              </span>
              <span className="text-xs text-nx-ink-2">/ {billingCycle.toLowerCase()}</span>
            </div>
          )}

          {/* Promo */}
          {sub.appliedPromoCode && (
            <Badge
              variant="outline"
              className="border-[color:color-mix(in_srgb,var(--nx-accent)_30%,transparent)] text-xs text-nx-accent"
            >
              <Tag className="me-1 h-3 w-3" aria-hidden="true" />
              {sub.appliedPromoCode}
              {sub.promotionDiscount != null && sub.promotionDiscount > 0 && (
                <span className="ms-1 text-success">-{sub.promotionDiscount}%</span>
              )}
            </Badge>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
