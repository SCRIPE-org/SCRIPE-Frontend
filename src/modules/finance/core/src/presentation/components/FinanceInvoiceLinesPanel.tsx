"use client";

import { Lock } from "lucide-react";
import { Alert, AlertDescription } from "@core/ui/alert";
import { Badge } from "@core/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@core/ui/table";
import { useI18n } from "@core/providers/i18n-provider";
import type { FinanceInvoiceDetail } from "../../domain/entities/Finance";
import {
  buildFinanceScopeBadges,
  formatFinanceMoney,
  type FinanceScopeLabelMaps,
} from "../utils/formatFinance";

/** Props for {@link FinanceInvoiceLinesPanel}. */
export interface FinanceInvoiceLinesPanelProps {
  invoice: FinanceInvoiceDetail;
  scopeMaps: FinanceScopeLabelMaps;
}

/**
 * Renders caller-authorized invoice lines plus a synthetic restricted row
 * ("Other branches (restricted)") when a Consolidated invoice has masked cross-branch lines,
 * proving visible sum + restricted sum equals invoice total without leaking foreign branch IDs.
 */
export function FinanceInvoiceLinesPanel({ invoice, scopeMaps }: FinanceInvoiceLinesPanelProps) {
  const { t, language } = useI18n();

  const visibleSum = invoice.lines
    .filter((line) => !line.isRedacted && line.id !== "redacted")
    .reduce((sum, line) => sum + line.totalAmount, 0);

  return (
    <div className="space-y-3" data-testid="finance-invoice-lines-panel">
      {(invoice.scopeLevel === "Consolidated" || invoice.hasRedactedLines) && (
        <Alert variant="info">
          <AlertDescription>{t("finance.receivables.detail.consolidatedNotice")}</AlertDescription>
        </Alert>
      )}

      {invoice.lines.length === 0 ? (
        <p className="text-sm text-nx-ink-2">{t("finance.receivables.detail.noLines")}</p>
      ) : (
        <div className="overflow-x-auto rounded-lg border border-nx-line">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{t("finance.receivables.detail.lineDescription")}</TableHead>
                <TableHead>{t("finance.receivables.detail.lineScope")}</TableHead>
                <TableHead className="text-end">
                  {t("finance.receivables.detail.lineTotal")}
                </TableHead>
                <TableHead className="text-end">
                  {t("finance.receivables.detail.lineAllocated")}
                </TableHead>
                <TableHead className="text-end">
                  {t("finance.receivables.detail.lineRefunded")}
                </TableHead>
                <TableHead className="text-end">
                  {t("finance.receivables.detail.lineOutstanding")}
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {invoice.lines.map((line) => {
                const isRestricted = line.isRedacted || line.id === "redacted";
                if (isRestricted) {
                  return (
                    <TableRow
                      key={line.id}
                      className="bg-nx-surface-subtle text-nx-ink-2"
                      data-testid="finance-redacted-line-row"
                    >
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <Lock className="size-3.5 shrink-0 text-nx-ink-3" aria-hidden="true" />
                          <span className="font-medium text-nx-ink">
                            {line.description || t("finance.scope.otherBranchesRestricted")}
                          </span>
                          {invoice.redactedLinesCount > 0 && (
                            <Badge variant="outline" className="text-xs">
                              {t("finance.receivables.detail.restrictedCountBadge", {
                                count: invoice.redactedLinesCount,
                              })}
                            </Badge>
                          )}
                        </div>
                        <p className="mt-0.5 text-xs text-nx-ink-3">
                          {t("finance.receivables.detail.restrictedTooltip")}
                        </p>
                      </TableCell>
                      <TableCell>
                        <Badge variant="secondary">{t("finance.scope.levels.Consolidated")}</Badge>
                      </TableCell>
                      <TableCell className="text-end font-mono font-medium" dir="ltr">
                        {formatFinanceMoney(line.totalAmount, invoice.currencyCode, language)}
                      </TableCell>
                      <TableCell className="text-end font-mono" dir="ltr">
                        {formatFinanceMoney(line.allocatedAmount, invoice.currencyCode, language)}
                      </TableCell>
                      <TableCell className="text-end font-mono" dir="ltr">
                        {formatFinanceMoney(line.refundedAmount, invoice.currencyCode, language)}
                      </TableCell>
                      <TableCell className="text-end font-mono font-medium" dir="ltr">
                        {formatFinanceMoney(line.outstandingAmount, invoice.currencyCode, language)}
                      </TableCell>
                    </TableRow>
                  );
                }

                const badges = buildFinanceScopeBadges(line, scopeMaps);
                return (
                  <TableRow key={line.id} data-testid={`finance-line-row-${line.id}`}>
                    <TableCell>
                      <p className="font-medium text-nx-ink">{line.description}</p>
                      <p className="text-xs text-nx-ink-2">
                        {line.lineType} · {line.quantity} ×{" "}
                        <span dir="ltr">
                          {formatFinanceMoney(line.unitAmount, invoice.currencyCode, language)}
                        </span>
                      </p>
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-wrap gap-1">
                        {badges.map((badge) => (
                          <Badge key={badge} variant="outline" className="text-xs">
                            {badge}
                          </Badge>
                        ))}
                      </div>
                    </TableCell>
                    <TableCell className="text-end font-mono font-medium text-nx-ink" dir="ltr">
                      {formatFinanceMoney(line.totalAmount, invoice.currencyCode, language)}
                    </TableCell>
                    <TableCell className="text-end font-mono text-success" dir="ltr">
                      {formatFinanceMoney(line.allocatedAmount, invoice.currencyCode, language)}
                    </TableCell>
                    <TableCell className="text-end font-mono text-nx-ink-2" dir="ltr">
                      {formatFinanceMoney(line.refundedAmount, invoice.currencyCode, language)}
                    </TableCell>
                    <TableCell className="text-end font-mono font-semibold text-nx-ink" dir="ltr">
                      {formatFinanceMoney(line.outstandingAmount, invoice.currencyCode, language)}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      )}

      {invoice.hasRedactedLines && (
        <p className="text-xs text-nx-ink-2" data-testid="finance-redacted-reconciliation">
          {t("finance.receivables.detail.reconciliationSummary", {
            visible: formatFinanceMoney(visibleSum, invoice.currencyCode, language),
            restricted: formatFinanceMoney(
              invoice.redactedLinesAmount,
              invoice.currencyCode,
              language,
            ),
            total: formatFinanceMoney(invoice.totalAmount, invoice.currencyCode, language),
          })}
        </p>
      )}
    </div>
  );
}
