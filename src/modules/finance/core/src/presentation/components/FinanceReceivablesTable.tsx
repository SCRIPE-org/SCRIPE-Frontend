"use client";

import { Eye } from "lucide-react";
import { Badge } from "@core/ui/badge";
import { Button } from "@core/ui/button";
import { Card, CardContent } from "@core/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@core/ui/table";
import { useI18n } from "@core/providers/i18n-provider";
import type { FinanceInvoiceListItem } from "../../domain/entities/Finance";
import {
  buildFinanceScopeBadges,
  formatFinanceMoney,
  getFinanceInvoiceTone,
  type FinanceScopeLabelMaps,
} from "../utils/formatFinance";

/** Props for {@link FinanceReceivablesTable}. */
export interface FinanceReceivablesTableProps {
  invoices: FinanceInvoiceListItem[];
  scopeMaps: FinanceScopeLabelMaps;
  onInspect: (invoiceId: string) => void;
}

/**
 * Paginated receivables table rendered inside `FinanceReceivablesView`.
 */
export function FinanceReceivablesTable({
  invoices,
  scopeMaps,
  onInspect,
}: FinanceReceivablesTableProps) {
  const { t, language } = useI18n();

  return (
    <Card>
      <CardContent className="p-0">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{t("finance.receivables.columns.invoiceNumber")}</TableHead>
              <TableHead>{t("finance.receivables.columns.status")}</TableHead>
              <TableHead>{t("finance.receivables.columns.payer")}</TableHead>
              <TableHead>{t("finance.receivables.columns.scope")}</TableHead>
              <TableHead className="text-end">
                {t("finance.receivables.columns.effectiveTotal")}
              </TableHead>
              <TableHead className="text-end">
                {t("finance.receivables.columns.outstanding")}
              </TableHead>
              <TableHead className="text-end">{t("finance.receivables.columns.actions")}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {invoices.map((invoice) => {
              const tone = getFinanceInvoiceTone(invoice.status, invoice.outstandingAmount);
              const badgeVariant =
                tone === "success" ? "active" : tone === "danger" ? "destructive" : "warning";
              return (
                <TableRow key={invoice.id} data-testid={`finance-invoice-row-${invoice.id}`}>
                  <TableCell className="font-mono font-semibold text-nx-ink" dir="ltr">
                    {invoice.invoiceNumber}
                  </TableCell>
                  <TableCell>
                    <Badge variant={badgeVariant}>
                      {t(`finance.receivables.statuses.${invoice.status}`, {
                        defaultValue: invoice.status,
                      })}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    {invoice.payerDisplayName || t("finance.common.payerUnavailable")}
                  </TableCell>
                  <TableCell>
                    <div className="flex flex-wrap gap-1">
                      {buildFinanceScopeBadges(invoice, scopeMaps).map((badge) => (
                        <Badge key={badge} variant="outline" className="text-xs">
                          {badge}
                        </Badge>
                      ))}
                    </div>
                  </TableCell>
                  <TableCell className="text-end font-mono font-medium" dir="ltr">
                    {formatFinanceMoney(
                      invoice.effectiveTotalAmount,
                      invoice.currencyCode,
                      language,
                    )}
                  </TableCell>
                  <TableCell className="text-end font-mono font-semibold" dir="ltr">
                    {formatFinanceMoney(invoice.outstandingAmount, invoice.currencyCode, language)}
                  </TableCell>
                  <TableCell className="text-end">
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      onClick={() => onInspect(invoice.id)}
                    >
                      <Eye className="size-4" aria-hidden="true" />
                      <span>{t("finance.receivables.detail.title")}</span>
                    </Button>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}
