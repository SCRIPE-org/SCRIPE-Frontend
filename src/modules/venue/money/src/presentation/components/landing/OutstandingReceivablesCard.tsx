"use client";

import Link from "@core/routing/link";
import { ArrowRight, CheckCircle2, ExternalLink, ReceiptText } from "lucide-react";
import { resolveIntlLocale } from "@core/common/utils";
import { CellNumeric, CellStatusDot, type CellStatusDotTone } from "@core/crud/cells";
import { Button } from "@core/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@core/ui/card";
import { LoadingRegion } from "@core/ui/loading-region";
import { TableSkeleton } from "@core/ui/skeleton-composites";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@core/ui/table";
import { useI18n } from "@core/providers/i18n-provider";
import type { MoneyInvoice } from "../../../domain/entities/Money";
import { getInvoiceStatusMeta } from "./moneyLandingFormatters";

function mapBadgeVariantToTone(
  variant: ReturnType<typeof getInvoiceStatusMeta>["variant"],
): CellStatusDotTone {
  switch (variant) {
    case "success":
      return "success";
    case "warning":
      return "warning";
    case "destructive":
      return "danger";
    case "info":
      return "info";
    default:
      return "neutral";
  }
}

interface OutstandingReceivablesCardProps {
  outstandingInvoices: MoneyInvoice[];
  loading: boolean;
  error: string | null;
  canRecordPayment: boolean;
}

/**
 * Top 5 outstanding receivables preview table card for MoneyLandingView.
 */
export function OutstandingReceivablesCard({
  outstandingInvoices,
  loading,
  error,
  canRecordPayment,
}: OutstandingReceivablesCardProps) {
  const { t, language } = useI18n();
  const intlLocale = resolveIntlLocale(language);

  return (
    <Card className="flex flex-col justify-between">
      <div>
        <CardHeader className="flex flex-row items-center justify-between border-b border-nx-line px-4 py-3">
          <div>
            <CardTitle className="flex items-center gap-1.5 text-xs font-bold text-nx-ink">
              <ReceiptText className="size-3.5 text-nx-accent" aria-hidden="true" />
              <span>{t("money.landing.tables.outstandingTitle")}</span>
            </CardTitle>
            <CardDescription className="mt-0.5 text-[11px] text-nx-ink-3">
              {t("money.landing.tables.outstandingCountSubtitle", {
                count: outstandingInvoices.length,
              })}
            </CardDescription>
          </div>
          <Button asChild variant="ghost" size="sm" className="h-7 gap-1 text-xs text-nx-accent">
            <Link href="/venue/money/receivables">
              <span>{t("money.landing.tables.viewAllReceivables")}</span>
              <ArrowRight className="size-3 rtl:rotate-180" aria-hidden="true" />
            </Link>
          </Button>
        </CardHeader>
        <CardContent className="p-0">
          {loading ? (
            <LoadingRegion loading={true} className="p-4">
              <TableSkeleton rows={3} columns={3} />
            </LoadingRegion>
          ) : error ? (
            <div className="p-6 text-center text-xs text-nx-ink-3">{error}</div>
          ) : outstandingInvoices.length === 0 ? (
            <div className="p-6 text-center text-xs text-nx-ink-3">
              <CheckCircle2 className="mx-auto mb-1.5 size-6 text-success" aria-hidden="true" />
              <span>{t("money.landing.tables.noOutstanding")}</span>
            </div>
          ) : (
            <Table>
              <TableHeader sticky>
                <TableRow className="hover:bg-transparent">
                  <TableHead className="h-9 px-3 text-xs">
                    {t("money.landing.tables.invoice")}
                  </TableHead>
                  <TableHead className="h-9 px-3 text-xs">
                    {t("money.landing.tables.status")}
                  </TableHead>
                  <TableHead variant="numeric" className="h-9 px-3 text-xs">
                    {t("money.landing.tables.total")}
                  </TableHead>
                  <TableHead variant="numeric" className="h-9 px-3 text-xs">
                    {t("money.landing.tables.balance")}
                  </TableHead>
                  {canRecordPayment && (
                    <TableHead className="h-9 px-3 text-end text-xs">
                      {t("money.landing.tables.actions")}
                    </TableHead>
                  )}
                </TableRow>
              </TableHeader>
              <TableBody>
                {outstandingInvoices.slice(0, 5).map((inv) => {
                  const statusMeta = getInvoiceStatusMeta(inv.status);
                  const statusLabel = statusMeta.localeKey ? t(statusMeta.localeKey) : inv.status;
                  return (
                    <TableRow key={inv.id} className="text-xs">
                      <TableCell className="px-3 py-2.5">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="font-mono font-semibold text-nx-ink" dir="ltr">
                            {inv.invoiceNumber}
                          </span>
                          {inv.reservationId && (
                            <Link
                              href={`/venue/bookings/${encodeURIComponent(inv.reservationId)}`}
                              className="inline-flex items-center gap-1 text-[11px] font-medium text-nx-accent hover:underline"
                              data-testid={`receivable-booking-link-${inv.id}`}
                            >
                              <span>{t("money.landing.tables.openBooking")}</span>
                              <ExternalLink className="size-2.5" aria-hidden="true" />
                            </Link>
                          )}
                        </div>
                        {inv.payerDisplayName?.trim() && (
                          <p className="mt-0.5 truncate text-[11px] text-nx-ink-3">
                            {inv.payerDisplayName.trim()}
                          </p>
                        )}
                      </TableCell>
                      <TableCell className="px-3 py-2.5">
                        <CellStatusDot
                          label={statusLabel}
                          tone={mapBadgeVariantToTone(statusMeta.variant)}
                        />
                      </TableCell>
                      <TableCell variant="numeric" className="px-3 py-2.5 text-nx-ink-2">
                        <CellNumeric
                          value={inv.effectiveTotalAmount}
                          format="currency"
                          currency={inv.currencyCode || undefined}
                          locale={intlLocale}
                          tone="muted"
                        />
                        <div className="mt-0.5 flex items-center justify-end gap-1 text-[11px] text-nx-ink-3">
                          <span>{t("money.landing.tables.paid")}:</span>
                          <CellNumeric
                            value={inv.paidAmount}
                            format="currency"
                            currency={inv.currencyCode || undefined}
                            locale={intlLocale}
                            tone="muted"
                            className="text-[11px]"
                          />
                        </div>
                      </TableCell>
                      <TableCell variant="numeric" className="px-3 py-2.5">
                        <CellNumeric
                          value={inv.outstandingAmount}
                          format="currency"
                          currency={inv.currencyCode || undefined}
                          locale={intlLocale}
                          tone={inv.outstandingAmount > 0 ? "negative" : "default"}
                          emphasize
                        />
                      </TableCell>
                      {canRecordPayment && (
                        <TableCell className="px-3 py-2.5 text-end">
                          <Button
                            asChild
                            variant="outline"
                            size="sm"
                            className="h-7 px-2.5 text-xs"
                          >
                            <Link href="/venue/money/payments">
                              <span>{t("money.landing.tables.recordPaymentAction")}</span>
                            </Link>
                          </Button>
                        </TableCell>
                      )}
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </div>
    </Card>
  );
}
