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

/** Props for {@link FinancePaymentAllocateCard}. */
export interface FinancePaymentAllocateCardProps {
  model: ReturnType<typeof useFinancePaymentsViewModel>;
  scopeMaps: FinanceScopeLabelMaps;
}

/**
 * Payment allocation workflow supporting both header-level allocation and explicit
 * per-line `LineAllocations` targeting authorized non-redacted invoice lines.
 */
export function FinancePaymentAllocateCard({ model, scopeMaps }: FinancePaymentAllocateCardProps) {
  const { t, language } = useI18n();
  if (!model.allocatingPayment) return null;

  const payment = model.allocatingPayment;
  const lineState = model.allocLineSettlement;
  const selectableInvoices = model.invoices.filter(
    (inv) => inv.currencyCode === payment.currencyCode && inv.outstandingAmount > 0,
  );

  return (
    <Card data-testid="finance-payment-allocate-card">
      <CardHeader>
        <CardTitle>
          {t("finance.payments.allocate.title", { payment: payment.paymentNumber })}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label>{t("finance.payments.allocate.selectInvoice")}</Label>
            <Select value={model.allocationInvoiceId} onValueChange={model.setAllocationInvoiceId}>
              <SelectTrigger aria-label={t("finance.payments.allocate.selectInvoice")}>
                <SelectValue placeholder={t("finance.payments.selectInvoice")} />
              </SelectTrigger>
              <SelectContent>
                {selectableInvoices.map((inv) => (
                  <SelectItem key={inv.id} value={inv.id}>
                    {inv.invoiceNumber} — {inv.currencyCode} {inv.outstandingAmount}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="finance-alloc-amount">{t("finance.payments.amount")}</Label>
            <Input
              id="finance-alloc-amount"
              type="number"
              min={0.01}
              step="0.01"
              dir="ltr"
              value={
                lineState.useLineAttribution
                  ? String(lineState.lineTotalAmount)
                  : model.allocationAmount
              }
              disabled={model.allocating || lineState.useLineAttribution}
              onChange={(e) => model.setAllocationAmount(e.target.value)}
            />
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Checkbox
            id="finance-alloc-line-toggle"
            checked={lineState.useLineAttribution}
            onCheckedChange={(checked) => lineState.setUseLineAttribution(Boolean(checked))}
          />
          <Label htmlFor="finance-alloc-line-toggle">
            {t("finance.payments.allocate.lineAttributionToggle")}
          </Label>
        </div>

        {lineState.useLineAttribution && (
          <div className="space-y-3 rounded-lg border border-nx-line bg-nx-raised p-3">
            {lineState.hasRedactedLines && (
              <Alert variant="info">
                <AlertDescription>
                  {t("finance.payments.allocate.restrictedLinesHidden")}
                </AlertDescription>
              </Alert>
            )}
            {lineState.loading ? (
              <LoadingRegion loading={true}>
                <TableSkeleton rows={3} columns={2} />
              </LoadingRegion>
            ) : lineState.eligibleLines.length === 0 ? (
              <p className="text-sm text-nx-ink-2">
                {t("finance.payments.allocate.noAllocatableLines")}
              </p>
            ) : (
              <div className="space-y-2">
                {lineState.eligibleLines.map((line) => (
                  <div
                    key={line.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-nx-line bg-nx-surface p-2.5"
                    data-testid={`finance-alloc-line-${line.id}`}
                  >
                    <div className="min-w-0 space-y-1">
                      <p className="truncate text-sm font-medium text-nx-ink">{line.description}</p>
                      <div className="flex flex-wrap items-center gap-1.5 text-xs text-nx-ink-2">
                        {line.branchId && (
                          <Badge variant="outline">
                            {scopeMaps.branchNameById.get(line.branchId) ?? line.branchId}
                          </Badge>
                        )}
                        <span dir="ltr">
                          {t("finance.payments.allocate.lineOutstanding", {
                            amount: formatFinanceMoney(
                              line.outstandingAmount,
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
                        max={line.outstandingAmount}
                        step="0.01"
                        dir="ltr"
                        aria-label={`${t("finance.payments.allocate.lineInputLabel")} ${line.description}`}
                        value={lineState.lineAmounts[line.id] ?? ""}
                        disabled={model.allocating}
                        onChange={(e) => lineState.setLineAmount(line.id, e.target.value)}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            disabled={model.allocating || !model.allocationInvoiceId}
            onClick={() => void model.submitAllocation()}
          >
            {model.allocating
              ? t("finance.payments.allocate.saving")
              : t("finance.payments.allocate.submit")}
          </Button>
          <Button type="button" variant="outline" onClick={model.cancelAllocate}>
            {t("finance.common.cancel")}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
