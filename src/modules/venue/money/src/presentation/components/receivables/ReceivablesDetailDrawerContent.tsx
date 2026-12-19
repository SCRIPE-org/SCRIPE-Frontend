"use client";

import Link from "@core/routing/link";
import { CreditCard, ExternalLink } from "lucide-react";
import { CellStatusDot } from "@core/crud/cells";
import { Badge } from "@core/ui/badge";
import { Button } from "@core/ui/button";
import type { MoneyInvoice } from "../../../domain/entities/Money";
import {
  formatInvoiceStatusLabel,
  formatReceivableDate,
  formatReceivableMoney,
  getInvoiceStatusTone,
} from "./receivablesFormatters";

interface ReceivablesDetailDrawerContentProps {
  invoice: MoneyInvoice;
  canRecordPayment: boolean;
  language: string;
  t: (key: string, params?: Record<string, string | number>) => string;
}

/**
 * Detail inspector drawer body for Receivables matching the SCRIPE Data Workbench pattern.
 */
export function ReceivablesDetailDrawerContent({
  invoice,
  canRecordPayment,
  language,
  t,
}: ReceivablesDetailDrawerContentProps) {
  const hasBalance = invoice.outstandingAmount > 0;
  const payerName = invoice.payerDisplayName?.trim() || t("money.receivables.payerUnavailable");
  const currencyLabel = invoice.currencyCode?.trim()
    ? invoice.currencyCode.toUpperCase()
    : t("money.receivables.unspecifiedCurrency");

  return (
    <div className="space-y-5" data-testid="receivables-detail-drawer-body">
      <div className="flex flex-wrap items-center gap-2">
        <CellStatusDot
          label={formatInvoiceStatusLabel(invoice.status, t)}
          tone={getInvoiceStatusTone(invoice)}
        />
        <Badge variant="secondary" className="font-mono text-xs">
          {currencyLabel}
        </Badge>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-nx-md border border-nx-line bg-nx-raised p-3.5">
          <div className="text-xs font-medium text-nx-ink-3">{t("money.receivables.total")}</div>
          <div className="mt-1 font-mono text-lg font-bold tabular-nums text-nx-ink">
            {formatReceivableMoney(invoice.effectiveTotalAmount, invoice.currencyCode, language)}
          </div>
        </div>
        <div className="rounded-nx-md border border-nx-line bg-nx-raised p-3.5">
          <div className="text-xs font-medium text-nx-ink-3">
            {t("money.receivables.outstanding")}
          </div>
          <div
            className={`mt-1 font-mono text-lg font-bold tabular-nums ${
              hasBalance ? "text-warning" : "text-nx-ink"
            }`}
          >
            {formatReceivableMoney(invoice.outstandingAmount, invoice.currencyCode, language)}
          </div>
        </div>
      </div>

      <div className="space-y-3 border-t border-nx-line pt-4">
        <dl className="divide-y divide-nx-line text-sm">
          <div className="flex items-center justify-between gap-4 py-2.5">
            <dt className="text-nx-ink-3">{t("money.receivables.payerLabel")}</dt>
            <dd className="text-end font-medium text-nx-ink">{payerName}</dd>
          </div>
          <div className="flex items-center justify-between gap-4 py-2.5">
            <dt className="text-nx-ink-3">{t("money.receivables.paid")}</dt>
            <dd className="font-mono font-semibold tabular-nums text-success">
              {formatReceivableMoney(invoice.paidAmount, invoice.currencyCode, language)}
            </dd>
          </div>
          <div className="flex items-center justify-between gap-4 py-2.5">
            <dt className="text-nx-ink-3">{t("money.receivables.credit")}</dt>
            <dd className="font-mono font-medium tabular-nums text-info">
              {formatReceivableMoney(invoice.creditAmount, invoice.currencyCode, language)}
            </dd>
          </div>
          {invoice.adjustmentAmount !== 0 && (
            <div className="flex items-center justify-between gap-4 py-2.5">
              <dt className="text-nx-ink-3">{t("money.receivables.adjustment")}</dt>
              <dd className="font-mono font-medium tabular-nums text-nx-ink">
                {formatReceivableMoney(invoice.adjustmentAmount, invoice.currencyCode, language)}
              </dd>
            </div>
          )}
          <div className="flex items-center justify-between gap-4 py-2.5">
            <dt className="text-nx-ink-3">{t("money.receivables.splitDetail.issuedDate")}</dt>
            <dd className="font-mono text-nx-ink">
              {formatReceivableDate(invoice.issuedAtUtc, language, "medium")}
            </dd>
          </div>
          <div className="flex items-center justify-between gap-4 py-2.5">
            <dt className="text-nx-ink-3">{t("money.receivables.splitDetail.dueDate")}</dt>
            <dd className="font-mono text-nx-ink">
              {formatReceivableDate(invoice.dueAtUtc, language, "medium")}
            </dd>
          </div>
        </dl>
      </div>

      {(canRecordPayment && hasBalance) || invoice.reservationId ? (
        <div className="flex flex-wrap items-center gap-2 border-t border-nx-line pt-4">
          {canRecordPayment && hasBalance && (
            <Button asChild variant="default" size="sm" className="h-9 gap-1.5 px-4 font-semibold">
              <Link href={`/venue/money/payments?invoiceId=${encodeURIComponent(invoice.id)}`}>
                <CreditCard className="size-4" aria-hidden="true" />
                <span>{t("money.receivables.recordPayment")}</span>
              </Link>
            </Button>
          )}
          {invoice.reservationId && (
            <Button asChild variant="outline" size="sm" className="h-9 gap-1.5 px-3">
              <Link href={`/venue/bookings/${encodeURIComponent(invoice.reservationId)}`}>
                <span>{t("money.receivables.viewBooking")}</span>
                <ExternalLink className="size-3.5" aria-hidden="true" />
              </Link>
            </Button>
          )}
        </div>
      ) : null}
    </div>
  );
}
