"use client";

import React from "react";
import { Badge } from "@core/ui/badge";
import { Card, CardContent } from "@core/ui/card";
import type { CurrencyReceivableSummary } from "../../domain/entities/AcademyAnalytics";

interface ReceivablesSnapshotCardProps {
  financialReceivables?: {
    currencySummaries: CurrencyReceivableSummary[];
    asOfUtc: string;
  };
  t: (key: string, options?: Record<string, string | number>) => string;
}

export function ReceivablesSnapshotCard({ financialReceivables, t }: ReceivablesSnapshotCardProps) {
  const summaries = financialReceivables?.currencySummaries ?? [];

  return (
    <Card className="flex flex-col justify-between border-nx-line bg-nx-surface p-4">
      <CardContent className="flex h-full flex-col justify-between p-0">
        <div>
          <div className="flex items-center justify-between border-b border-nx-line pb-3">
            <div>
              <h2 className="text-sm font-semibold text-nx-ink">
                {t("academy.reports.finance.title")}
              </h2>
              <Badge variant="success" className="mt-1">
                {t("academy.reports.finance.sourceBadge")}
              </Badge>
            </div>
            {financialReceivables?.asOfUtc && (
              <span className="font-mono text-xs text-nx-ink-3 tabular-nums">
                {new Date(financialReceivables.asOfUtc).toLocaleDateString()}
              </span>
            )}
          </div>

          <div className="mt-4 space-y-4">
            {summaries.length === 0 ? (
              <p className="py-4 text-center text-xs text-nx-ink-3">
                {t("academy.reports.finance.noData")}
              </p>
            ) : (
              summaries.map((s) => (
                <div
                  key={s.currencyCode}
                  className="space-y-2 rounded-nx-md border border-nx-line bg-nx-raised p-3"
                >
                  <div className="flex items-center justify-between border-b border-nx-line pb-1.5">
                    <span className="font-mono text-xs font-bold text-nx-ink">
                      {s.currencyCode}
                    </span>
                    <span className="text-xs text-nx-ink-3 tabular-nums">
                      {t("academy.reports.finance.recordsCount", {
                        count: s.invoicedCount + s.unbilledCount,
                      })}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <div>
                      <span className="block text-xs text-nx-ink-3">
                        {t("academy.reports.finance.invoiced")}
                      </span>
                      <span dir="ltr" className="font-mono font-semibold text-nx-ink tabular-nums">
                        {s.totalInvoiced.toLocaleString(undefined, {
                          minimumFractionDigits: 2,
                        })}
                      </span>
                    </div>
                    <div>
                      <span className="block text-xs text-nx-ink-3">
                        {t("academy.reports.finance.paid")}
                      </span>
                      <span dir="ltr" className="font-mono font-semibold text-success tabular-nums">
                        {s.totalPaid.toLocaleString(undefined, {
                          minimumFractionDigits: 2,
                        })}
                      </span>
                    </div>
                    <div>
                      <span className="block text-xs text-nx-ink-3">
                        {t("academy.reports.finance.outstanding")}
                      </span>
                      <span
                        dir="ltr"
                        className="font-mono font-semibold text-nx-accent tabular-nums"
                      >
                        {s.totalOutstanding.toLocaleString(undefined, {
                          minimumFractionDigits: 2,
                        })}
                      </span>
                    </div>
                    <div>
                      <span className="block text-xs text-nx-ink-3">
                        {t("academy.reports.finance.overdue")}
                      </span>
                      <span
                        dir="ltr"
                        className={`font-mono font-semibold tabular-nums ${
                          s.totalOverdue > 0 ? "text-destructive" : "text-nx-ink-3"
                        }`}
                      >
                        {s.totalOverdue.toLocaleString(undefined, {
                          minimumFractionDigits: 2,
                        })}
                      </span>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        <p className="mt-4 border-t border-nx-line pt-2 text-xs text-nx-ink-3">
          {t("academy.reports.finance.governanceNote")}
        </p>
      </CardContent>
    </Card>
  );
}
