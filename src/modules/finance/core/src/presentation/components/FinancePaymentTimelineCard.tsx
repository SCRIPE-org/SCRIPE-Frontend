"use client";

import { Badge } from "@core/ui/badge";
import { Button } from "@core/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@core/ui/card";
import { LoadingRegion } from "@core/ui/loading-region";
import { CardGridSkeleton } from "@core/ui/skeleton-composites";
import { useI18n } from "@core/providers/i18n-provider";
import type { FinancePaymentTimeline } from "../../domain/entities/Finance";
import { formatFinanceMoney, type FinanceScopeLabelMaps } from "../utils/formatFinance";

/** Props for {@link FinancePaymentTimelineCard}. */
export interface FinancePaymentTimelineCardProps {
  timeline: FinancePaymentTimeline | null;
  loading: boolean;
  onClose: () => void;
  scopeMaps: FinanceScopeLabelMaps;
}

/**
 * Append-only payment timeline showing header and per-line allocations, receipts, and refunds.
 */
export function FinancePaymentTimelineCard({
  timeline,
  loading,
  onClose,
  scopeMaps,
}: FinancePaymentTimelineCardProps) {
  const { t, language } = useI18n();

  if (!loading && !timeline) return null;

  return (
    <Card data-testid="finance-payment-timeline-card">
      <CardHeader className="flex-row items-center justify-between">
        <CardTitle>
          {timeline
            ? t("finance.payments.timeline.title", { payment: timeline.payment.paymentNumber })
            : t("finance.common.loading")}
        </CardTitle>
        <Button type="button" size="sm" variant="outline" onClick={onClose}>
          {t("finance.payments.timeline.close")}
        </Button>
      </CardHeader>
      <CardContent>
        {loading || !timeline ? (
          <LoadingRegion loading={true}>
            <CardGridSkeleton count={3} />
          </LoadingRegion>
        ) : (
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="space-y-2">
              <p className="text-sm font-semibold text-nx-ink">
                {t("finance.payments.timeline.allocations")}
              </p>
              {timeline.allocations.length ? (
                <ul className="space-y-2 text-sm text-nx-ink-2">
                  {timeline.allocations.map((alloc) => (
                    <li key={alloc.id} className="rounded-md border border-nx-line p-2">
                      <p className="font-mono font-medium text-nx-ink" dir="ltr">
                        {formatFinanceMoney(alloc.amount, timeline.payment.currencyCode, language)}
                      </p>
                      {alloc.lineAllocations.length > 0 && (
                        <div className="mt-1 flex flex-wrap gap-1">
                          {alloc.lineAllocations.map((la) => (
                            <Badge key={`${alloc.id}-${la.invoiceLineId}`} variant="outline">
                              {la.branchId
                                ? `${scopeMaps.branchNameById.get(la.branchId) ?? la.branchId}: `
                                : ""}
                              {formatFinanceMoney(
                                la.amount,
                                timeline.payment.currencyCode,
                                language,
                              )}
                            </Badge>
                          ))}
                        </div>
                      )}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-nx-ink-2">{t("finance.payments.timeline.none")}</p>
              )}
            </div>

            <div className="space-y-2">
              <p className="text-sm font-semibold text-nx-ink">
                {t("finance.payments.timeline.receipts")}
              </p>
              {timeline.receipts.length ? (
                <ul className="space-y-2 text-sm text-nx-ink-2">
                  {timeline.receipts.map((rec) => (
                    <li
                      key={rec.id}
                      className="rounded-md border border-nx-line p-2 font-mono"
                      dir="ltr"
                    >
                      {rec.receiptNumber}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-nx-ink-2">{t("finance.payments.timeline.none")}</p>
              )}
            </div>

            <div className="space-y-2">
              <p className="text-sm font-semibold text-nx-ink">
                {t("finance.payments.timeline.refunds")}
              </p>
              {timeline.refunds.length ? (
                <ul className="space-y-2 text-sm text-nx-ink-2">
                  {timeline.refunds.map((ref) => (
                    <li key={ref.id} className="rounded-md border border-nx-line p-2">
                      <p className="font-medium text-nx-ink">
                        <span className="font-mono" dir="ltr">
                          {formatFinanceMoney(ref.amount, ref.currencyCode, language)}
                        </span>{" "}
                        — {ref.reason}
                      </p>
                      {ref.lineRefunds.length > 0 && (
                        <div className="mt-1 flex flex-wrap gap-1">
                          {ref.lineRefunds.map((lr) => (
                            <Badge key={`${ref.id}-${lr.invoiceLineId}`} variant="outline">
                              {lr.branchId
                                ? `${scopeMaps.branchNameById.get(lr.branchId) ?? lr.branchId}: `
                                : ""}
                              {formatFinanceMoney(lr.amount, ref.currencyCode, language)}
                            </Badge>
                          ))}
                        </div>
                      )}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-nx-ink-2">{t("finance.payments.timeline.none")}</p>
              )}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
