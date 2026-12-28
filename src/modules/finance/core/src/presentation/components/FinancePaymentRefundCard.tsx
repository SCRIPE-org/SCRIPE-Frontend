"use client";

import { Alert, AlertDescription } from "@core/ui/alert";
import { Badge } from "@core/ui/badge";
import { Button } from "@core/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@core/ui/card";
import { Checkbox } from "@core/ui/checkbox";
import { Input } from "@core/ui/input";
import { Label } from "@core/ui/label";
import { LoadingRegion } from "@core/ui/loading-region";
import { TableSkeleton } from "@core/ui/skeleton-composites";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@core/ui/select";
import { useI18n } from "@core/providers/i18n-provider";
import { formatFinanceMoney, type FinanceScopeLabelMaps } from "../utils/formatFinance";
import type { useFinancePaymentsViewModel } from "../viewmodels/useFinancePaymentsViewModel";

/** Props for {@link FinancePaymentRefundCard}. */
export interface FinancePaymentRefundCardProps {
  model: ReturnType<typeof useFinancePaymentsViewModel>;
  scopeMaps: FinanceScopeLabelMaps;
}

/**
 * Payment refund workflow supporting header-level refunds and explicit per-line `LineRefunds`
 * targeting authorized non-redacted lines with refundable allocations.
 */
export function FinancePaymentRefundCard({ model, scopeMaps }: FinancePaymentRefundCardProps) {
  const { t, language } = useI18n();
  if (!model.refundPayment) return null;

  const payment = model.refundPayment;
  const lineState = model.refundLineSettlement;
  const selectableInvoices = model.invoices.filter(
    (inv) => inv.currencyCode === payment.currencyCode,
  );

  return (
    <Card data-testid="finance-payment-refund-card">
      <CardHeader>
        <CardTitle>
          {t("finance.payments.refund.title", { payment: payment.paymentNumber })}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label>{t("finance.payments.refund.selectInvoice")}</Label>
            <Select value={model.refundInvoiceId} onValueChange={model.setRefundInvoiceId}>
              <SelectTrigger aria-label={t("finance.payments.refund.selectInvoice")}>
                <SelectValue placeholder={t("finance.payments.selectInvoice")} />
              </SelectTrigger>
              <SelectContent>
                {selectableInvoices.map((inv) => (
                  <SelectItem key={inv.id} value={inv.id}>
                    {inv.invoiceNumber} — {inv.currencyCode} {inv.effectiveTotalAmount}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="finance-refund-amount">{t("finance.payments.amount")}</Label>
            <Input
              id="finance-refund-amount"
              type="number"
              min={0.01}
              step="0.01"
              dir="ltr"
              value={
                lineState.useLineAttribution
                  ? String(lineState.lineTotalAmount)
                  : model.refundAmount
              }
              disabled={model.refunding || lineState.useLineAttribution}
              onChange={(e) => model.setRefundAmount(e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="finance-refund-reference">{t("finance.payments.reference")}</Label>
            <Input
              id="finance-refund-reference"
              value={model.refundReference}
              disabled={model.refunding}
              onChange={(e) => model.setRefundReference(e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="finance-refund-reason">{t("finance.payments.reason")}</Label>
            <Input
              id="finance-refund-reason"
              value={model.refundReason}
              disabled={model.refunding}
              onChange={(e) => model.setRefundReason(e.target.value)}
            />
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Checkbox
            id="finance-refund-line-toggle"
            checked={lineState.useLineAttribution}
            onCheckedChange={(checked) => lineState.setUseLineAttribution(Boolean(checked))}
          />
          <Label htmlFor="finance-refund-line-toggle">
            {t("finance.payments.refund.lineAttributionToggle")}
          </Label>
        </div>

        {lineState.useLineAttribution && (
          <div className="space-y-3 rounded-lg border border-nx-line bg-nx-raised p-3">
            {lineState.hasRedactedLines && (
              <Alert variant="info">
                <AlertDescription>
                  {t("finance.payments.refund.restrictedLinesHidden")}
                </AlertDescription>
              </Alert>
            )}
            {lineState.loading ? (
              <LoadingRegion loading={true}>
                <TableSkeleton rows={3} columns={2} />
              </LoadingRegion>
            ) : lineState.eligibleLines.length === 0 ? (
              <p className="text-sm text-nx-ink-2">
                {t("finance.payments.refund.noRefundableLines")}
              </p>
            ) : (
              <div className="space-y-2">
                {lineState.eligibleLines.map((line) => {
                  const maxRefundable = Math.max(0, line.allocatedAmount - line.refundedAmount);
                  return (
                    <div
                      key={line.id}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-nx-line bg-nx-surface p-2.5"
                      data-testid={`finance-refund-line-${line.id}`}
                    >
                      <div className="min-w-0 space-y-1">
                        <p className="truncate text-sm font-medium text-nx-ink">
                          {line.description}
                        </p>
                        <div className="flex flex-wrap items-center gap-1.5 text-xs text-nx-ink-2">
                          {line.branchId && (
                            <Badge variant="outline">
                              {scopeMaps.branchNameById.get(line.branchId) ?? line.branchId}
                            </Badge>
                          )}
                          <span dir="ltr">
                            {t("finance.payments.refund.lineAllocated", {
                              allocated: formatFinanceMoney(
                                line.allocatedAmount,
                                payment.currencyCode,
                                language,
                              ),
                              refunded: formatFinanceMoney(
                                line.refundedAmount,
                                payment.currencyCode,
                                language,
                              ),
                            })}
                          </span>
                        </div>
                      </div>
                      <div className="w-32">
                        <Input
                          type="number"
                          min={0}
                          max={maxRefundable}
                          step="0.01"
                          dir="ltr"
                          aria-label={`${t("finance.payments.refund.lineInputLabel")} ${line.description}`}
                          value={lineState.lineAmounts[line.id] ?? ""}
                          disabled={model.refunding}
                          onChange={(e) => lineState.setLineAmount(line.id, e.target.value)}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            disabled={model.refunding || !model.refundInvoiceId}
            onClick={() => void model.submitRefund()}
          >
            {model.refunding
              ? t("finance.payments.refund.saving")
              : t("finance.payments.refund.submit")}
          </Button>
          <Button type="button" variant="outline" onClick={model.cancelRefund}>
            {t("finance.common.cancel")}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
