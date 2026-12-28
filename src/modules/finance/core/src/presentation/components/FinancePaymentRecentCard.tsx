"use client";

import Link from "@core/routing/link";
import { ExternalLink, RefreshCw } from "lucide-react";
import { Badge } from "@core/ui/badge";
import { Button } from "@core/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@core/ui/card";
import { useI18n } from "@core/providers/i18n-provider";
import {
  buildFinanceScopeBadges,
  formatFinanceMoney,
  type FinanceScopeLabelMaps,
} from "../utils/formatFinance";
import type { useFinancePaymentsViewModel } from "../viewmodels/useFinancePaymentsViewModel";

/** Props for {@link FinancePaymentRecentCard}. */
export interface FinancePaymentRecentCardProps {
  model: ReturnType<typeof useFinancePaymentsViewModel>;
  scopeMaps: FinanceScopeLabelMaps;
}

/**
 * Displays recorded manual/external payments with operational scope badges and actions
 * for allocation (header/line), timeline inspection, and refund (header/line).
 */
export function FinancePaymentRecentCard({ model, scopeMaps }: FinancePaymentRecentCardProps) {
  const { t, language } = useI18n();

  return (
    <Card data-testid="finance-payment-recent-card">
      <CardHeader className="flex-row items-center justify-between">
        <CardTitle>{t("finance.payments.recentTitle")}</CardTitle>
        <Button type="button" size="sm" variant="outline" onClick={() => void model.refetch()}>
          <RefreshCw className="size-4" aria-hidden="true" />
          <span>{t("finance.common.refresh")}</span>
        </Button>
      </CardHeader>
      <CardContent>
        {model.payments.length === 0 ? (
          <p className="text-sm text-nx-ink-2">{t("finance.overview.noData")}</p>
        ) : (
          <ul className="space-y-2">
            {model.payments.map((payment) => (
              <li
                key={payment.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-nx-line p-3 transition-colors hover:bg-nx-raised"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-sm font-semibold text-nx-ink" dir="ltr">
                      {payment.paymentNumber}
                    </span>
                    <span className="font-mono text-sm text-nx-ink" dir="ltr">
                      {formatFinanceMoney(payment.amount, payment.currencyCode, language)}
                    </span>
                    <Badge variant="outline">
                      {t(`finance.payments.methods.${payment.method}`, {
                        defaultValue: payment.method,
                      })}
                    </Badge>
                    {payment.status === "Refunded" ? (
                      <Badge variant="destructive">{t("finance.payments.refundedBadge")}</Badge>
                    ) : payment.unallocatedAmount > 0 ? (
                      <Badge variant="warning">
                        {t("finance.payments.unallocatedBadge", {
                          amount: formatFinanceMoney(
                            payment.unallocatedAmount,
                            payment.currencyCode,
                            language,
                          ),
                        })}
                      </Badge>
                    ) : null}
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {buildFinanceScopeBadges(payment, scopeMaps).map((badge) => (
                      <Badge key={badge} variant="secondary" className="text-xs">
                        {badge}
                      </Badge>
                    ))}
                    {model.venueEnabled && payment.reservationId && (
                      <Link
                        href={`/venue/bookings/${encodeURIComponent(payment.reservationId)}`}
                        className="inline-flex items-center gap-1 text-xs font-medium text-nx-accent hover:underline"
                      >
                        <span>{t("finance.payments.viewBooking")}</span>
                        <ExternalLink className="size-3" aria-hidden="true" />
                      </Link>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {model.canAllocate &&
                    payment.unallocatedAmount > 0 &&
                    payment.status !== "Refunded" && (
                      <Button
                        type="button"
                        size="sm"
                        variant="default"
                        onClick={() => model.beginAllocate(payment)}
                      >
                        {t("finance.payments.allocateAction")}
                      </Button>
                    )}
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => model.openTimeline(payment.id)}
                  >
                    {t("finance.payments.timelineAction")}
                  </Button>
                  {model.canRefund && payment.status !== "Refunded" && (
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => model.beginRefund(payment)}
                    >
                      {t("finance.payments.refundAction")}
                    </Button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
