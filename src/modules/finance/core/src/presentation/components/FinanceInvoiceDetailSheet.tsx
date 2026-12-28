"use client";

import Link from "@core/routing/link";
import { CreditCard, ExternalLink } from "lucide-react";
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
import type { FinanceInvoiceDetail } from "../../domain/entities/Finance";
import {
  buildFinanceScopeBadges,
  formatFinanceDate,
  formatFinanceMoney,
  type FinanceScopeLabelMaps,
} from "../utils/formatFinance";
import { FinanceInvoiceLinesPanel } from "./FinanceInvoiceLinesPanel";

/** Props for {@link FinanceInvoiceDetailSheet}. */
export interface FinanceInvoiceDetailSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  invoice: FinanceInvoiceDetail | null;
  loading: boolean;
  venueEnabled: boolean;
  canRecordPayment: boolean;
  scopeMaps: FinanceScopeLabelMaps;
}

/**
 * Inspector drawer showing full authoritative Finance invoice totals, scope/source provenance,
 * and authorized + redacted cross-branch lines.
 */
export function FinanceInvoiceDetailSheet({
  open,
  onOpenChange,
  invoice,
  loading,
  venueEnabled,
  canRecordPayment,
  scopeMaps,
}: FinanceInvoiceDetailSheetProps) {
  const { t, language } = useI18n();
  const hasBalance = Boolean(invoice && invoice.outstandingAmount > 0);

  return (
    <DetailSheet
      open={open}
      onOpenChange={onOpenChange}
      title={t("finance.receivables.detail.title")}
      width="lg"
    >
      <DetailSheetHeader>
        <div className="space-y-1" data-testid="finance-invoice-detail-sheet">
          <h2 className="text-lg font-semibold text-nx-ink">
            {invoice?.invoiceNumber ?? t("finance.receivables.detail.title")}
          </h2>
          {invoice && (
            <p className="text-sm text-nx-ink-2">
              {invoice.payerDisplayName || t("finance.common.payerUnavailable")} ·{" "}
              {formatFinanceDate(invoice.issuedAtUtc, language)}
            </p>
          )}
        </div>
      </DetailSheetHeader>
      <DetailSheetBody className="space-y-5 p-6">
        {loading ? (
          <LoadingRegion loading={true}>
            <div className="space-y-4">
              <KpiRowSkeleton count={4} />
              <TableSkeleton rows={4} columns={3} />
            </div>
          </LoadingRegion>
        ) : (
          invoice && (
            <>
              <div className="flex flex-wrap items-center gap-2">
                {buildFinanceScopeBadges(invoice, scopeMaps).map((badge) => (
                  <Badge key={badge} variant="outline">
                    {badge}
                  </Badge>
                ))}
                {invoice.sourceEntityTypeKey && (
                  <Badge variant="secondary">
                    {t("finance.scope.sourceEntity")}: {invoice.sourceEntityTypeKey}
                  </Badge>
                )}
              </div>

              <dl className="grid grid-cols-2 gap-3 rounded-lg border border-nx-line bg-nx-raised p-4 text-sm sm:grid-cols-4">
                <div>
                  <dt className="text-nx-ink-2">
                    {t("finance.receivables.columns.effectiveTotal")}
                  </dt>
                  <dd className="font-mono font-semibold text-nx-ink" dir="ltr">
                    {formatFinanceMoney(
                      invoice.effectiveTotalAmount,
                      invoice.currencyCode,
                      language,
                    )}
                  </dd>
                </div>
                <div>
                  <dt className="text-nx-ink-2">{t("finance.receivables.columns.paid")}</dt>
                  <dd className="font-mono font-semibold text-success" dir="ltr">
                    {formatFinanceMoney(invoice.paidAmount, invoice.currencyCode, language)}
                  </dd>
                </div>
                <div>
                  <dt className="text-nx-ink-2">{t("finance.receivables.columns.outstanding")}</dt>
                  <dd className="font-mono font-semibold text-warning" dir="ltr">
                    {formatFinanceMoney(invoice.outstandingAmount, invoice.currencyCode, language)}
                  </dd>
                </div>
                <div>
                  <dt className="text-nx-ink-2">{t("finance.receivables.detail.dueAt")}</dt>
                  <dd className="font-mono text-nx-ink">
                    {formatFinanceDate(invoice.dueAtUtc, language, "short")}
                  </dd>
                </div>
              </dl>

              <div className="space-y-2">
                <h3 className="text-sm font-semibold text-nx-ink">
                  {t("finance.receivables.detail.linesTitle")}
                </h3>
                <FinanceInvoiceLinesPanel invoice={invoice} scopeMaps={scopeMaps} />
              </div>
            </>
          )
        )}
      </DetailSheetBody>
      <DetailSheetFooter>
        <div className="flex flex-wrap items-center justify-end gap-2">
          {venueEnabled && invoice?.reservationId && (
            <Button variant="outline" size="sm" asChild>
              <Link href={`/venue/bookings/${encodeURIComponent(invoice.reservationId)}`}>
                <span>{t("finance.receivables.detail.viewBooking")}</span>
                <ExternalLink className="size-3.5" aria-hidden="true" />
              </Link>
            </Button>
          )}
          {canRecordPayment && hasBalance && invoice && (
            <Button size="sm" asChild>
              <Link href={`/finance/payments?invoiceId=${encodeURIComponent(invoice.id)}`}>
                <CreditCard className="size-4" aria-hidden="true" />
                <span>{t("finance.receivables.detail.recordPayment")}</span>
              </Link>
            </Button>
          )}
        </div>
      </DetailSheetFooter>
    </DetailSheet>
  );
}
