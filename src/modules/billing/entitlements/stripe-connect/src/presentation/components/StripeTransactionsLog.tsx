"use client";

import { useMemo } from "react";
import { useI18n } from "@core/providers/i18n-provider";
import {
  TanStackCrudTable,
  CellStatusDot,
  CellNumeric,
  CellDate,
  type DataGridColumn,
  type CellStatusDotTone,
} from "@core/crud";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@core/ui/card";
import { StatCard } from "@core/ui/stat-card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@core/ui/select";
import { resolveIntlLocale } from "@core/common/utils";
import { ArrowUpRight, ArrowDownLeft, Zap, Banknote } from "lucide-react";
import type { TenantTransactionsResult } from "../../domain/entities/ConnectAccount";

const TXN_STATUS_OPTIONS = [
  "ALL",
  "Pending",
  "Collected",
  "Refunded",
  "PartiallyRefunded",
] as const;
const TXN_TYPE_OPTIONS = ["ALL", "Payment", "Refund", "PartialRefund"] as const;

const STATUS_TONE: Record<string, CellStatusDotTone> = {
  Pending: "warning",
  Collected: "success",
  Refunded: "danger",
  PartiallyRefunded: "warning",
};

interface StripeTransactionsLogProps {
  transactions: TenantTransactionsResult | null;
  isLoading: boolean;
  page: number;
  pageSize: number;
  status?: string;
  type?: string;
  sortColumn?: string;
  sortDirection?: "asc" | "desc";
  onSortChange?: (column: string, direction: "asc" | "desc") => void;
  onRefresh?: () => void;
  setPage: (p: number) => void;
  setStatus: (s: string | undefined) => void;
  setType: (t: string | undefined) => void;
}

type StripeTxnItem = NonNullable<TenantTransactionsResult["transactions"]>["items"][number];

/**
 * Presentation UI component rendering the Stripe transactions log via TanStackCrudTable.
 */
export function StripeTransactionsLog({
  transactions,
  isLoading,
  page,
  pageSize,
  status,
  type,
  sortColumn,
  sortDirection,
  onSortChange,
  onRefresh,
  setPage,
  setStatus,
  setType,
}: StripeTransactionsLogProps) {
  const { t, language } = useI18n();

  const formatCurrency = (amount: number, cur?: string) => {
    const c = (cur || "USD").toUpperCase();
    return new Intl.NumberFormat(resolveIntlLocale(language), {
      style: "currency",
      currency: c,
      minimumFractionDigits: 2,
    }).format(amount);
  };

  const statusLabel = (value: string) =>
    value === "ALL" ? t("common.all") : t(`entitlements.stripeConnect.status${value}`);
  const typeLabel = (value: string) =>
    value === "ALL" ? t("common.all") : t(`entitlements.tenantConnect.txn.type${value}`);

  const summary = transactions?.summary;
  const txnItems = transactions?.transactions?.items ?? [];
  const totalCount = transactions?.transactions?.totalCount ?? 0;

  const activeStatus = status ?? "ALL";
  const activeType = type ?? "ALL";

  const columns = useMemo<DataGridColumn<StripeTxnItem>[]>(
    () => [
      {
        key: "transactionDate",
        label: t("entitlements.tenantConnect.txn.col.date"),
        priority: "core",
        sortable: true,
        locked: true,
        minWidth: 150,
        render: (_value, txn) => (
          <CellDate value={txn.transactionDate} format="datetime" timeZone="UTC" />
        ),
      },
      {
        key: "type",
        label: t("entitlements.tenantConnect.txn.col.type"),
        priority: "core",
        sortable: true,
        groupable: true,
        minWidth: 120,
        render: (_value, txn) => (
          <CellStatusDot
            variant="inline"
            tone={txn.type === "Payment" ? "success" : "danger"}
            label={t(`entitlements.tenantConnect.txn.type${txn.type}`)}
          />
        ),
      },
      {
        key: "grossAmount",
        label: t("entitlements.tenantConnect.txn.col.gross"),
        priority: "core",
        sortable: true,
        numeric: true,
        align: "end",
        minWidth: 120,
        render: (_value, txn) => (
          <CellNumeric
            value={txn.grossAmount}
            format="currency"
            currency={txn.currency}
            minimumFractionDigits={2}
            maximumFractionDigits={2}
            emphasize
          />
        ),
      },
      {
        key: "platformFee",
        label: t("entitlements.tenantConnect.txn.col.fee"),
        priority: "secondary",
        sortable: true,
        numeric: true,
        align: "end",
        minWidth: 120,
        render: (_value, txn) => (
          <CellNumeric
            value={-txn.platformFee}
            format="currency"
            currency={txn.currency}
            minimumFractionDigits={2}
            maximumFractionDigits={2}
            tone="muted"
          />
        ),
      },
      {
        key: "netAmount",
        label: t("entitlements.tenantConnect.txn.col.net"),
        priority: "core",
        sortable: true,
        numeric: true,
        align: "end",
        minWidth: 120,
        render: (_value, txn) => (
          <CellNumeric
            value={txn.netAmount}
            format="currency"
            currency={txn.currency}
            minimumFractionDigits={2}
            maximumFractionDigits={2}
            emphasize
          />
        ),
      },
      {
        key: "status",
        label: t("entitlements.tenantConnect.txn.col.status"),
        priority: "core",
        sortable: true,
        groupable: true,
        minWidth: 120,
        render: (_value, txn) => (
          <CellStatusDot
            tone={STATUS_TONE[txn.status] ?? "neutral"}
            label={t(`entitlements.stripeConnect.status${txn.status}`)}
          />
        ),
      },
      {
        key: "refundedAmount",
        label: t("entitlements.tenantConnect.txn.col.refund"),
        priority: "secondary",
        sortable: true,
        numeric: true,
        align: "end",
        minWidth: 120,
        render: (_value, txn) =>
          txn.refundedAmount != null && txn.refundedAmount > 0 ? (
            <CellNumeric
              value={-txn.refundedAmount}
              format="currency"
              currency={txn.currency}
              minimumFractionDigits={2}
              maximumFractionDigits={2}
              tone="negative"
              emphasize
            />
          ) : (
            <CellNumeric value={null} />
          ),
      },
    ],
    [t],
  );

  const activeFilterCount = (status ? 1 : 0) + (type ? 1 : 0);

  const toolbarFilters = (
    <div className="flex flex-wrap items-center gap-2">
      <div className="w-[140px]">
        <Select
          value={activeStatus}
          onValueChange={(val) => {
            setStatus(val === "ALL" ? undefined : val);
            setPage(1);
          }}
        >
          <SelectTrigger className="h-8 text-xs font-medium" aria-label={t("common.status")}>
            <SelectValue placeholder={t("common.status")} />
          </SelectTrigger>
          <SelectContent>
            {TXN_STATUS_OPTIONS.map((opt) => (
              <SelectItem key={opt} value={opt} className="text-xs">
                {statusLabel(opt)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="w-[140px]">
        <Select
          value={activeType}
          onValueChange={(val) => {
            setType(val === "ALL" ? undefined : val);
            setPage(1);
          }}
        >
          <SelectTrigger
            className="h-8 text-xs font-medium"
            aria-label={t("entitlements.tenantConnect.txn.col.type")}
          >
            <SelectValue placeholder={t("entitlements.tenantConnect.txn.col.type")} />
          </SelectTrigger>
          <SelectContent>
            {TXN_TYPE_OPTIONS.map((opt) => (
              <SelectItem key={opt} value={opt} className="text-xs">
                {typeLabel(opt)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
    </div>
  );

  return (
    <div className="space-y-4">
      {/* Financial Summary KPIs */}
      {isLoading ? (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <StatCard key={i} isLoading label="" value="" />
          ))}
        </div>
      ) : (
        summary && (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard
              icon={ArrowUpRight}
              tone="success"
              label={t("entitlements.tenantConnect.txn.grossRevenue")}
              value={formatCurrency(summary.totalGrossRevenue, summary.currency)}
              subtitle={`${summary.totalTransactions} ${t("entitlements.tenantConnect.transactions")}`}
            />
            <StatCard
              icon={Zap}
              tone="neutral"
              label={t("entitlements.tenantConnect.txn.platformFees")}
              value={formatCurrency(summary.totalPlatformFees, summary.currency)}
              subtitle={t("entitlements.tenantConnect.txn.deducted")}
            />
            <StatCard
              icon={Banknote}
              tone="info"
              label={t("entitlements.tenantConnect.txn.netRevenue")}
              value={formatCurrency(summary.totalNetRevenue, summary.currency)}
              subtitle={t("entitlements.tenantConnect.txn.yourEarnings")}
            />
            <StatCard
              icon={ArrowDownLeft}
              tone="danger"
              label={t("entitlements.tenantConnect.txn.refunded")}
              value={formatCurrency(summary.totalRefunded, summary.currency)}
              subtitle={`${summary.refundCount} ${t("entitlements.tenantConnect.txn.refunds")}`}
            />
          </div>
        )
      )}

      {/* Transactions Table */}
      <Card>
        <CardHeader className="border-b border-nx-line pb-3">
          <CardTitle className="text-base">{t("entitlements.tenantConnect.txn.title")}</CardTitle>
          <CardDescription className="mt-0.5">
            {t("entitlements.tenantConnect.txn.desc")}
          </CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          <TanStackCrudTable
            tableId="billing.stripe-transactions"
            data={txnItems}
            columns={columns}
            loading={isLoading}
            enableResponsiveColumns
            enableDensityToggle
            toolbarFilters={toolbarFilters}
            toolbarActiveFilterCount={activeFilterCount}
            sortColumn={sortColumn}
            sortDirection={sortDirection}
            onSortChange={onSortChange}
            onRefresh={onRefresh}
            hasActiveFilters={Boolean(status) || Boolean(type)}
            onClearFilters={() => {
              setStatus(undefined);
              setType(undefined);
              setPage(1);
            }}
            emptyLabel={t("entitlements.tenantConnect.txn.empty")}
            pagination={{
              page,
              pageSize,
              totalCount,
              onPageChange: setPage,
            }}
          />
        </CardContent>
      </Card>
    </div>
  );
}
