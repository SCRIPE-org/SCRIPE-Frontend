"use client";

import { useMemo } from "react";
import { useRouter } from "next/navigation";
import {
  TanStackCrudTable,
  CellIdentity,
  CellStatusDot,
  CellNumeric,
  CellDate,
  type DataGridColumn,
  type CellStatusDotTone,
} from "@core/crud";
import type { CrudAction } from "@core/crud";
import { useConvertedAmount } from "@core/hooks/useConvertedAmount";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@core/ui/select";
import { ArrowRight, Tag } from "lucide-react";

interface SubscriptionItem {
  id: string;
  tenantId: string;
  tenantName: string;
  editionName: string;
  isDowngraded?: boolean;
  status: string;
  type: string;
  totalAmount: number;
  totalAmountUsd: number;
  currency: string;
  appliedPromoCode?: string;
  promotionDiscount?: number;
  startDate: string;
  endDate?: string;
}

interface SubscriptionsDataTableProps {
  subscriptions: SubscriptionItem[];
  search: string;
  setSearch: (s: string) => void;
  statusFilter: string;
  setStatusFilter: (s: string) => void;
  typeFilter: string;
  setTypeFilter: (s: string) => void;
  sortColumn?: string;
  sortDirection?: "asc" | "desc";
  onSortChange?: (column: string, direction: "asc" | "desc") => void;
  onRefresh?: () => void;
  totalCount: number;
  totalPromoDiscount: number;
  totalMrr: number;
  formatDisplay: (amount: number, currency: string) => string;
  t: (key: string) => string;
}

const STATUS_TONE: Record<string, CellStatusDotTone> = {
  Active: "success",
  Trialing: "info",
  Suspended: "warning",
  Canceled: "danger",
  Expired: "neutral",
  GracePeriod: "warning",
};

const TYPE_TONE: Record<string, CellStatusDotTone> = {
  Monthly: "accent",
  Yearly: "info",
  Lifetime: "accent",
  Trial: "info",
  AddOn: "neutral",
};

const STATUS_OPTIONS = ["all", "Active", "Trialing", "Suspended", "Canceled"] as const;
const TYPE_OPTIONS = ["all", "Monthly", "Yearly", "Lifetime", "Trial"] as const;

function computeMonthlyMrr(sub: SubscriptionItem): number {
  if (sub.status === "Canceled" || sub.status === "Expired" || sub.type === "Lifetime") {
    return 0;
  }
  return sub.type === "Yearly" ? sub.totalAmountUsd / 12 : sub.totalAmountUsd;
}

/**
 * Presentation UI component rendering the subscriptions data grid via TanStackCrudTable.
 */
export function SubscriptionsDataTable({
  subscriptions,
  search,
  setSearch,
  statusFilter,
  setStatusFilter,
  typeFilter,
  setTypeFilter,
  totalCount,
  totalPromoDiscount,
  totalMrr,
  formatDisplay,
  t,
  sortColumn,
  sortDirection,
  onSortChange,
  onRefresh,
}: SubscriptionsDataTableProps) {
  const router = useRouter();
  const { convertAmount, getDisplayCurrency } = useConvertedAmount();

  const columns = useMemo<DataGridColumn<SubscriptionItem>[]>(
    () => [
      {
        key: "tenantName",
        label: t("common.tenant"),
        priority: "core",
        sortable: true,
        locked: true,
        minWidth: 155,
        maxWidth: 220,
        render: (_value, sub) => (
          <CellIdentity
            primary={sub.tenantName}
            href={`/tenants/${encodeURIComponent(sub.tenantId)}`}
          />
        ),
      },
      {
        key: "editionName",
        label: t("entSubscriptions.edition"),
        priority: "core",
        sortable: true,
        groupable: true,
        minWidth: 125,
        render: (_value, sub) => (
          <CellIdentity
            primary={sub.editionName}
            trailing={
              sub.isDowngraded ? (
                <CellStatusDot
                  variant="inline"
                  tone="warning"
                  label={t("entSubscriptions.downgraded")}
                />
              ) : undefined
            }
          />
        ),
      },
      {
        key: "status",
        label: t("common.status"),
        priority: "core",
        sortable: true,
        groupable: true,
        minWidth: 105,
        render: (_value, sub) => (
          <CellStatusDot
            tone={STATUS_TONE[sub.status] ?? "neutral"}
            label={t(`tenant.statusLabel.${sub.status.toLowerCase()}`) || sub.status}
          />
        ),
      },
      {
        key: "type",
        label: t("entSubscriptions.type"),
        priority: "secondary",
        sortable: true,
        groupable: true,
        minWidth: 96,
        render: (_value, sub) => (
          <CellStatusDot
            variant="inline"
            tone={TYPE_TONE[sub.type] ?? "neutral"}
            label={t(`tenant.typeLabel.${sub.type.toLowerCase()}`) || sub.type}
          />
        ),
      },
      {
        key: "totalAmount",
        label: t("entSubscriptions.amount"),
        priority: "core",
        sortable: true,
        numeric: true,
        align: "end",
        minWidth: 110,
        render: (_value, sub) => (
          <CellNumeric
            value={convertAmount(sub.totalAmount, sub.currency)}
            format="currency"
            currency={getDisplayCurrency(sub.currency)}
            minimumFractionDigits={2}
            maximumFractionDigits={2}
            emphasize
          />
        ),
      },
      {
        key: "appliedPromoCode",
        label: t("tenant.promoCode"),
        priority: "detail",
        minWidth: 130,
        render: (_value, sub) =>
          sub.appliedPromoCode ? (
            <div className="flex flex-col gap-0.5">
              <CellStatusDot variant="pill" tone="success" label={sub.appliedPromoCode} />
              {sub.promotionDiscount != null && sub.promotionDiscount > 0 && (
                <CellNumeric
                  value={-convertAmount(sub.promotionDiscount, sub.currency)}
                  format="currency"
                  currency={getDisplayCurrency(sub.currency)}
                  minimumFractionDigits={2}
                  maximumFractionDigits={2}
                  tone="positive"
                  align="start"
                  className="text-xs"
                />
              )}
            </div>
          ) : (
            <span className="text-sm text-nx-ink-3">—</span>
          ),
      },
      {
        key: "mrrContribution",
        label: t("entSubscriptions.mrrContribution"),
        priority: "secondary",
        numeric: true,
        align: "end",
        minWidth: 115,
        render: (_value, sub) => {
          const mrr = computeMonthlyMrr(sub);
          return (
            <CellNumeric
              value={convertAmount(mrr, "USD")}
              format="currency"
              currency={getDisplayCurrency("USD")}
              minimumFractionDigits={2}
              maximumFractionDigits={2}
              tone="muted"
              suffix={t("entSubscriptions.perMonthSuffix")}
            />
          );
        },
      },
      {
        key: "startDate",
        label: t("entSubscriptions.startDate"),
        priority: "detail",
        sortable: true,
        minWidth: 115,
        render: (_value, sub) => <CellDate value={sub.startDate} format="medium" muted />,
      },
      {
        key: "endDate",
        label: t("entSubscriptions.endDate"),
        priority: "secondary",
        sortable: true,
        width: "115px",
        minWidth: 115,
        className: "whitespace-nowrap",
        render: (_value, sub) =>
          sub.endDate ? (
            <CellDate
              value={sub.endDate}
              format="medium"
              muted
              className="whitespace-nowrap"
            />
          ) : (
            <span className="text-sm text-nx-ink-3 tabular-nums">∞</span>
          ),
      },
    ],
    [convertAmount, getDisplayCurrency, t]
  );

  const actions = useMemo<CrudAction<SubscriptionItem>[]>(
    () => [
      {
        label: t("entSubscriptions.manage"),
        icon: <ArrowRight className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />,
        onClick: (sub) =>
          router.push(`/entitlements/subscriptions/${encodeURIComponent(sub.tenantId)}`),
      },
    ],
    [router, t]
  );

  const activeFilterCount = (statusFilter !== "all" ? 1 : 0) + (typeFilter !== "all" ? 1 : 0);

  const toolbarFilters = (
    <div className="flex flex-wrap items-center gap-2">
      <Select value={statusFilter} onValueChange={setStatusFilter}>
        <SelectTrigger
          className="h-8 w-auto min-w-[130px] text-xs"
          aria-label={t("common.status")}
        >
          <SelectValue placeholder={t("entSubscriptions.allStatuses")} />
        </SelectTrigger>
        <SelectContent>
          {STATUS_OPTIONS.map((status) => (
            <SelectItem key={status} value={status} className="text-xs">
              {status === "all"
                ? t("entSubscriptions.allStatuses")
                : t(`tenant.statusLabel.${status.toLowerCase()}`) || status}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <Select value={typeFilter} onValueChange={setTypeFilter}>
        <SelectTrigger
          className="h-8 w-auto min-w-[130px] text-xs"
          aria-label={t("entSubscriptions.type")}
        >
          <SelectValue placeholder={t("entSubscriptions.allBillingTypes")} />
        </SelectTrigger>
        <SelectContent>
          {TYPE_OPTIONS.map((type) => (
            <SelectItem key={type} value={type} className="text-xs">
              {type === "all"
                ? t("entSubscriptions.allBillingTypes")
                : t(`tenant.typeLabel.${type.toLowerCase()}`) || type}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );

  return (
    <div className="space-y-3">
      <TanStackCrudTable
        tableId="billing.subscriptions"
        data={subscriptions}
        columns={columns}
        actions={actions}
        enableResponsiveColumns
        enableColumnResizing
        enableDensityToggle
        searchValue={search}
        onSearch={setSearch}
        searchPlaceholder={t("entSubscriptions.searchPlaceholder")}
        toolbarFilters={toolbarFilters}
        toolbarActiveFilterCount={activeFilterCount}
        sortColumn={sortColumn}
        sortDirection={sortDirection}
        onSortChange={onSortChange}
        onRefresh={onRefresh}
        getRowHref={(sub) => `/tenants/${encodeURIComponent(sub.tenantId)}`}
        hasActiveFilters={Boolean(search) || statusFilter !== "all" || typeFilter !== "all"}
        onClearFilters={() => {
          setSearch("");
          setStatusFilter("all");
          setTypeFilter("all");
        }}
        emptyLabel={t("common.noResults")}
        hidePagination
      />

      <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-medium text-nx-ink-2 tabular-nums">
        <span>
          {subscriptions.length} {t("common.of")} {totalCount} {t("common.total")}
        </span>
        <div className="flex items-center gap-4">
          {totalPromoDiscount > 0 && (
            <span className="flex items-center gap-1 text-success">
              <Tag className="h-3 w-3" aria-hidden="true" />
              {t("dashboard.footer.promoDiscount")}: {formatDisplay(totalPromoDiscount, "USD")}
            </span>
          )}
          <span>
            {t("entSubscriptions.totalMrr")}:{" "}
            <span className="font-semibold text-nx-ink">{formatDisplay(totalMrr, "USD")}</span>
          </span>
        </div>
      </div>
    </div>
  );
}
