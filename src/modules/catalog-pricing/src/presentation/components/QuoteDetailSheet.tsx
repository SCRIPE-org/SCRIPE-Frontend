"use client";

import { Badge } from "@core/ui/badge";
import { Button } from "@core/ui/button";
import {
  DetailSheet,
  DetailSheetBody,
  DetailSheetFooter,
  DetailSheetHeader,
} from "@core/ui/detail-sheet";
import { LoadingRegion } from "@core/ui/loading-region";
import { KpiRowSkeleton, TableSkeleton } from "@core/ui/skeleton-composites";
import { useI18n } from "@core/providers/i18n-provider";
import type { CatalogPriceQuote } from "../../domain/entities/CatalogPricing";
import { formatMoneyAmount } from "../utils/formatCatalogScope";

/** Props for {@link QuoteDetailSheet}. */
export interface QuoteDetailSheetProps {
  open: boolean;
  loading: boolean;
  quote: CatalogPriceQuote | null;
  canOverride: boolean;
  onOverride: (quote: CatalogPriceQuote) => void;
  onClose: () => void;
}

/** Side drawer showing Price Quote line items, evaluation trace, and override action. */
export function QuoteDetailSheet({
  open,
  loading,
  quote,
  canOverride,
  onOverride,
  onClose,
}: QuoteDetailSheetProps) {
  const { t } = useI18n();

  return (
    <DetailSheet
      open={open}
      onOpenChange={(nextOpen) => {
        if (!nextOpen) onClose();
      }}
      title={t("catalogPricing.quotes.detail.title")}
      width="lg"
    >
      <DetailSheetHeader>
        <div className="flex items-center gap-2">
          <p className="font-mono text-lg font-semibold text-nx-ink" dir="ltr">
            {quote?.quoteNumber ?? t("catalogPricing.quotes.detail.title")}
          </p>
          {quote?.wasIdempotentReplay && (
            <Badge variant="outline">{t("catalogPricing.quotes.detail.replayBadge")}</Badge>
          )}
        </div>
      </DetailSheetHeader>
      <DetailSheetBody className="space-y-6 p-6">
        {loading ? (
          <LoadingRegion loading={true}>
            <div className="space-y-4">
              <KpiRowSkeleton count={4} />
              <TableSkeleton rows={4} columns={3} />
            </div>
          </LoadingRegion>
        ) : (
          quote && (
            <>
              <dl className="grid grid-cols-2 gap-3 rounded-lg border border-nx-line bg-nx-raised p-4 text-sm">
                <div>
                  <dt className="text-nx-ink-2">{t("catalogPricing.quotes.detail.subtotal")}</dt>
                  <dd className="font-medium text-nx-ink" dir="ltr">
                    {formatMoneyAmount(quote.subtotalAmount, quote.currencyCode)}
                  </dd>
                </div>
                <div>
                  <dt className="text-nx-ink-2">{t("catalogPricing.quotes.detail.discount")}</dt>
                  <dd className="font-medium text-nx-ink" dir="ltr">
                    {formatMoneyAmount(quote.discountAmount, quote.currencyCode)}
                  </dd>
                </div>
                <div>
                  <dt className="text-nx-ink-2">{t("catalogPricing.quotes.detail.tax")}</dt>
                  <dd className="font-medium text-nx-ink" dir="ltr">
                    {formatMoneyAmount(quote.taxAmount, quote.currencyCode)}
                  </dd>
                </div>
                <div>
                  <dt className="text-nx-ink-2">{t("catalogPricing.quotes.detail.grandTotal")}</dt>
                  <dd className="font-semibold text-nx-ink" dir="ltr">
                    {formatMoneyAmount(quote.grandTotal, quote.currencyCode)}
                  </dd>
                </div>
              </dl>

              {quote.lines.length > 0 && (
                <div className="space-y-2">
                  <h3 className="text-sm font-semibold text-nx-ink">
                    {t("catalogPricing.quotes.detail.linesTitle")}
                  </h3>
                  <div className="divide-y divide-nx-line rounded-lg border border-nx-line">
                    {quote.lines.map((line, index) => (
                      <div
                        key={`${line.sortOrder}-${index}`}
                        className="flex items-center justify-between gap-3 px-3 py-2 text-sm"
                      >
                        <div>
                          <p className="font-medium text-nx-ink">{line.description}</p>
                          <p className="text-xs text-nx-ink-2">{line.lineType}</p>
                        </div>
                        <span className="font-mono font-medium text-nx-ink" dir="ltr">
                          {formatMoneyAmount(line.amount, quote.currencyCode)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {quote.trace.length > 0 && (
                <div className="space-y-2">
                  <h3 className="text-sm font-semibold text-nx-ink">
                    {t("catalogPricing.quotes.detail.traceTitle")}
                  </h3>
                  <div className="divide-y divide-nx-line rounded-lg border border-nx-line">
                    {quote.trace.map((entry, idx) => (
                      <div
                        key={`${entry.tier}-${idx}`}
                        className="flex items-center justify-between gap-3 px-3 py-2 text-xs"
                      >
                        <div className="min-w-0">
                          <p className="font-medium text-nx-ink">{entry.tier}</p>
                          <p className="text-nx-ink-2">{entry.reason}</p>
                        </div>
                        <Badge variant={entry.applied ? "active" : "secondary"}>
                          {t(
                            entry.applied
                              ? "catalogPricing.quotes.detail.appliedBadge"
                              : "catalogPricing.quotes.detail.skippedBadge",
                          )}
                        </Badge>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </>
          )
        )}
      </DetailSheetBody>
      <DetailSheetFooter>
        {canOverride && quote?.status === "Active" && (
          <Button variant="outline" onClick={() => onOverride(quote)}>
            {t("catalogPricing.quotes.overrideAction")}
          </Button>
        )}
        <Button variant="outline" onClick={onClose}>
          {t("catalogPricing.common.close")}
        </Button>
      </DetailSheetFooter>
    </DetailSheet>
  );
}
