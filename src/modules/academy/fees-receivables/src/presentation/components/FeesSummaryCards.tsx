"use client";

import React, { useMemo } from "react";
import { AlertCircle, CheckCircle2, Clock, DollarSign, Layers } from "lucide-react";
import { useI18n } from "@core/providers/i18n-provider";
import { StatGrid, type StatGridItem } from "@core/ui/stat-card";
import type {
  AcademyFeeReceivableItem,
  AcademyFeesSummaryByCurrency,
} from "../../domain/entities/AcademyReceivable";

interface FeesSummaryCardsProps {
  summaries: AcademyFeesSummaryByCurrency[];
  items: AcademyFeeReceivableItem[];
  loading: boolean;
}

export function FeesSummaryCards({ summaries, items, loading }: FeesSummaryCardsProps) {
  const { t, language } = useI18n();
  const locale = language === "ar" ? "ar-EG-u-nu-latn" : "en-US";

  const rawPrimaryCurrency = (summaries[0]?.currencyCode || items[0]?.priceCurrency || "")
    .trim()
    .toUpperCase();
  const primaryCurrency =
    rawPrimaryCurrency && /^[A-Z]{3}$/.test(rawPrimaryCurrency) ? rawPrimaryCurrency : "";

  const totals = useMemo(() => {
    if (summaries.length > 0) {
      return summaries.reduce(
        (acc, s) => ({
          invoiced: acc.invoiced + (s.totalInvoiced || 0),
          paid: acc.paid + (s.totalPaid || 0),
          outstanding: acc.outstanding + (s.totalOutstanding || 0),
          overdue: acc.overdue + (s.totalOverdue || 0),
          overdueCount: acc.overdueCount + (s.overdueCount || 0),
          invoicedCount: acc.invoicedCount + (s.invoicedCount || 0),
          paidCount: acc.paidCount + (s.paidCount || 0),
        }),
        {
          invoiced: 0,
          paid: 0,
          outstanding: 0,
          overdue: 0,
          overdueCount: 0,
          invoicedCount: 0,
          paidCount: 0,
        },
      );
    }

    return items.reduce(
      (acc, it) => ({
        invoiced: acc.invoiced + (it.totalInvoicedAmount || 0),
        paid: acc.paid + (it.paidAmount || 0),
        outstanding: acc.outstanding + (it.outstandingAmount || 0),
        overdue: acc.overdue + (it.isOverdue ? it.outstandingAmount : 0),
        overdueCount: acc.overdueCount + (it.isOverdue ? 1 : 0),
        invoicedCount: acc.invoicedCount + (it.totalInvoicedAmount > 0 ? 1 : 0),
        paidCount: acc.paidCount + (it.paidAmount > 0 ? 1 : 0),
      }),
      {
        invoiced: 0,
        paid: 0,
        outstanding: 0,
        overdue: 0,
        overdueCount: 0,
        invoicedCount: 0,
        paidCount: 0,
      },
    );
  }, [items, summaries]);

  const renderAmount = (val: number) => (
    <span dir="ltr" className="inline-flex items-baseline gap-1 text-2xl">
      <span>
        {val.toLocaleString(locale, { minimumFractionDigits: 0, maximumFractionDigits: 2 })}
      </span>
      {primaryCurrency && (
        <span className="text-sm font-medium text-nx-ink-3">{primaryCurrency}</span>
      )}
    </span>
  );

  const collectionRate =
    totals.invoiced > 0 ? Math.round((totals.paid / totals.invoiced) * 100) : 0;

  const statItems: StatGridItem[] = [
    {
      label: t("academy.feesReceivables.summary.totalInvoiced"),
      value: loading ? "—" : renderAmount(totals.invoiced),
      icon: Layers,
      subtitle: `${totals.invoicedCount}`,
      featured: true,
    },
    {
      label: t("academy.feesReceivables.summary.totalPaid"),
      value: loading ? "—" : renderAmount(totals.paid),
      icon: CheckCircle2,
      subtitle: `${collectionRate}%`,
    },
    {
      label: t("academy.feesReceivables.summary.outstandingBalance"),
      value: loading ? "—" : renderAmount(totals.outstanding),
      icon: Clock,
      subtitle: `${items.filter((i) => i.outstandingAmount > 0).length}`,
    },
    {
      label: t("academy.feesReceivables.summary.totalOverdue"),
      value: loading ? "—" : renderAmount(totals.overdue),
      icon: AlertCircle,
      subtitle: `${totals.overdueCount}`,
    },
    {
      label: t("academy.feesReceivables.summary.collectionRate"),
      value: loading ? "—" : `${collectionRate}%`,
      icon: DollarSign,
      subtitle: `${totals.paidCount}`,
    },
  ];

  return <StatGrid items={statItems} columns={5} />;
}
