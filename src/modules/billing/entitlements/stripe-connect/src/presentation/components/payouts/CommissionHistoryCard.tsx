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
import { Card, CardHeader, CardTitle, CardContent } from "@core/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@core/ui/select";
import { Receipt } from "lucide-react";
import type { Commission } from "../../../domain/entities/ConnectAccount";

/**
 * Filter state for commission history.
 */
export interface PayoutsFilter {
  status?: string;
}

const STATUS_TONE: Record<string, CellStatusDotTone> = {
  Collected: "success",
  Pending: "warning",
  Refunded: "danger",
  Failed: "danger",
};

interface CommissionHistoryCardProps {
  commissions: Commission[];
  totalCount: number;
  page: number;
  totalPages: number;
  filter: PayoutsFilter;
  isLoading: boolean;
  sortColumn?: string;
  sortDirection?: "asc" | "desc";
  onSortChange?: (column: string, direction: "asc" | "desc") => void;
  onRefresh?: () => void;
  onPageChange: (page: number) => void;
  onFilterChange: (f: Partial<PayoutsFilter>) => void;
  onClearFilter: () => void;
}

/**
 * Presentation UI component rendering the commission history card via TanStackCrudTable.
 */
export function CommissionHistoryCard({
  commissions,
  totalCount,
  page,
  totalPages,
  filter,
  isLoading,
  sortColumn,
  sortDirection,
  onSortChange,
  onRefresh,
  onPageChange,
  onFilterChange,
  onClearFilter,
}: CommissionHistoryCardProps) {
  const { t } = useI18n();

  const columns = useMemo<DataGridColumn<Commission>[]>(
    () => [
      {
        key: "collectedAt",
        label: t("entitlements.stripeConnect.date"),
        priority: "core",
        sortable: true,
        locked: true,
        minWidth: 120,
        render: (_value, c) => <CellDate value={c.collectedAt ?? c.createdAt} format="medium" muted />,
      },
      {
        key: "grossAmount",
        label: t("entitlements.stripeConnect.gross"),
        priority: "core",
        sortable: true,
        numeric: true,
        align: "end",
        minWidth: 110,
        render: (_value, c) => (
          <CellNumeric
            value={c.grossAmount}
            format="currency"
            currency={c.currency}
            minimumFractionDigits={2}
            maximumFractionDigits={2}
          />
        ),
      },
      {
        key: "commissionAmount",
        label: t("entitlements.stripeConnect.fee"),
        priority: "secondary",
        sortable: true,
        numeric: true,
        align: "end",
        minWidth: 110,
        render: (_value, c) => (
          <CellNumeric
            value={-c.commissionAmount}
            format="currency"
            currency={c.currency}
            minimumFractionDigits={2}
            maximumFractionDigits={2}
            tone="negative"
          />
        ),
      },
      {
        key: "netAmount",
        label: t("entitlements.stripeConnect.net"),
        priority: "core",
        sortable: true,
        numeric: true,
        align: "end",
        minWidth: 110,
        render: (_value, c) => (
          <CellNumeric
            value={c.netAmount}
            format="currency"
            currency={c.currency}
            minimumFractionDigits={2}
            maximumFractionDigits={2}
            tone="positive"
            emphasize
          />
        ),
      },
      {
        key: "commissionRate",
        label: t("entitlements.stripeConnect.commissionRate"),
        priority: "secondary",
        sortable: true,
        numeric: true,
        align: "end",
        minWidth: 110,
        render: (_value, c) => (
          <CellNumeric
            value={c.commissionRate * 100}
            format="percent"
            minimumFractionDigits={1}
            maximumFractionDigits={1}
            tone="muted"
          />
        ),
      },
      {
        key: "status",
        label: t("common.status"),
        priority: "core",
        sortable: true,
        groupable: true,
        minWidth: 120,
        render: (_value, c) => (
          <CellStatusDot
            tone={STATUS_TONE[c.status] ?? "neutral"}
            label={t(`entitlements.stripeConnect.status${c.status}`)}
          />
        ),
      },
      {
        key: "stripePaymentIntentId",
        label: t("entitlements.stripeConnect.paymentRef"),
        priority: "detail",
        minWidth: 140,
        render: (_value, c) => (
          <span
            className="block max-w-[140px] truncate text-xs text-nx-ink-3 tabular-nums"
            title={c.stripePaymentIntentId ?? undefined}
          >
            {c.stripePaymentIntentId ? `${c.stripePaymentIntentId.substring(0, 16)}…` : "—"}
          </span>
        ),
      },
    ],
    [t]
  );

  const toolbarFilters = (
    <div className="flex flex-wrap items-center gap-2">
      <Select
        value={filter.status || "all"}
        onValueChange={(v) => onFilterChange({ status: v === "all" ? undefined : v })}
      >
        <SelectTrigger className="h-8 w-36 text-xs" aria-label={t("common.status")}>
          <SelectValue placeholder={t("common.status")} />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">{t("common.all")}</SelectItem>
          <SelectItem value="Collected">
            {t("entitlements.stripeConnect.statusCollected")}
          </SelectItem>
          <SelectItem value="Pending">
            {t("entitlements.stripeConnect.statusPending")}
          </SelectItem>
          <SelectItem value="Refunded">
            {t("entitlements.stripeConnect.statusRefunded")}
          </SelectItem>
        </SelectContent>
      </Select>
    </div>
  );

  const resolvedPageSize =
    totalPages > 0 && totalCount > 0 ? Math.max(1, Math.ceil(totalCount / totalPages)) : 10;

  return (
    <Card>
      <CardHeader className="border-b border-nx-line pb-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <CardTitle className="flex items-center gap-2 text-base">
            <Receipt className="h-4 w-4 text-nx-ink-3" aria-hidden="true" />
            {t("entitlements.stripeConnect.commissionHistory")}
          </CardTitle>
          <p className="text-xs text-nx-ink-3 tabular-nums">
            {t("entitlements.stripeConnect.totalRecords", { count: totalCount })}
          </p>
        </div>
      </CardHeader>

      <CardContent className="p-0">
        <TanStackCrudTable
          tableId="billing.commission-history"
          data={commissions}
          columns={columns}
          loading={isLoading}
          overrideTableStyle="minimal"
          enableResponsiveColumns
          enableDensityToggle
          toolbarFilters={toolbarFilters}
          toolbarActiveFilterCount={filter.status ? 1 : 0}
          sortColumn={sortColumn}
          sortDirection={sortDirection}
          onSortChange={onSortChange}
          onRefresh={onRefresh}
          hasActiveFilters={Boolean(filter.status)}
          onClearFilters={onClearFilter}
          emptyLabel={t("entitlements.stripeConnect.noCommissions")}
          pagination={{
            page,
            pageSize: resolvedPageSize,
            totalCount,
            pagesCount: totalPages,
            onPageChange,
          }}
        />
      </CardContent>
    </Card>
  );
}
