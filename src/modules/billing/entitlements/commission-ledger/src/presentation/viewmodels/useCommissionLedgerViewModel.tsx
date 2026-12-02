"use client";

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Zap, ClipboardList } from "lucide-react";
import { useEnhancedToast } from "@core/hooks/use-enhanced-toast";
import { entitlementsContainer } from "@modules/entitlements/di";
import type { CrudColumn } from "@core/crud/components/generic-crud-view";
import {
  CellIdentity,
  CellStatusDot,
  CellNumeric,
  CellDate,
  type CellStatusDotTone,
} from "@core/crud";
import { CommissionLedgerEntry } from "../../domain/entities/CommissionLedgerEntry";
import { CommissionInvoice } from "../../domain/entities/CommissionInvoice";
import { useI18n } from "@core/providers/i18n-provider";
import { formatDateUtc } from "@core/common/utils";

const STATUS_TONE: Record<string, CellStatusDotTone> = {
  Collected: "success",
  Paid: "success",
  Pending: "warning",
  Overdue: "danger",
  Failed: "danger",
  Refunded: "danger",
  Waived: "neutral",
};

/**
 * React hook/ViewModel orchestrating state and data flows for commission ledger view model.
 * Manages TanStack Query hooks, query cache keys, and repository fetch requests.
 */
export function useCommissionLedgerViewModel() {
  const { t } = useI18n();
  const { toast } = useEnhancedToast();
  const queryClient = useQueryClient();

  const { commissionLedgerRepository } = entitlementsContainer;

  const [ledgerPage, setLedgerPage] = useState(1);
  const [invoicePage, setInvoicePage] = useState(1);
  const pageSize = 10;

  // Per-row pending state — keyed by invoice id so retrying/waiving one
  // invoice never busies/disables the Retry/Waive buttons on other rows.
  const [pendingWaiveIds, setPendingWaiveIds] = useState<Set<string>>(new Set());
  const [pendingRetryIds, setPendingRetryIds] = useState<Set<string>>(new Set());

  const { data: ledgerData, isLoading: isLoadingLedgers } = useQuery({
    queryKey: ["commission-ledgers", ledgerPage, pageSize],
    queryFn: () => commissionLedgerRepository.getLedgers({ page: ledgerPage, pageSize }),
  });

  const { data: invoiceData, isLoading: isLoadingInvoices } = useQuery({
    queryKey: ["commission-invoices", invoicePage, pageSize],
    queryFn: () => commissionLedgerRepository.getInvoices({ page: invoicePage, pageSize }),
  });

  const waiveMutation = useMutation({
    mutationFn: ({ id, notes }: { id: string; notes: string }) =>
      commissionLedgerRepository.waiveInvoice(id, notes),
    onMutate: ({ id }) => {
      setPendingWaiveIds((prev) => new Set(prev).add(id));
    },
    onSuccess: () => {
      toast({
        title: t("common.success"),
        description: t("entitlements.commissionLedger.waived"),
      });
      queryClient.invalidateQueries({ queryKey: ["commission-invoices"] });
    },
    onError: (error: Error) => {
      toast({
        title: t("common.error"),
        description: error.message,
        variant: "destructive",
      });
    },
    onSettled: (_data, _err, { id }) => {
      setPendingWaiveIds((prev) => {
        const next = new Set(prev);
        next.delete(id);
        return next;
      });
    },
  });

  const retryMutation = useMutation({
    mutationFn: (id: string) => commissionLedgerRepository.retryCharge(id),
    onMutate: (id) => {
      setPendingRetryIds((prev) => new Set(prev).add(id));
    },
    onSuccess: () => {
      toast({
        title: t("common.success"),
        description: t("entitlements.commissionLedger.retryScheduled"),
      });
      queryClient.invalidateQueries({ queryKey: ["commission-invoices"] });
    },
    onError: (error: Error) => {
      toast({
        title: t("common.error"),
        description: error.message,
        variant: "destructive",
      });
    },
    onSettled: (_data, _err, id) => {
      setPendingRetryIds((prev) => {
        const next = new Set(prev);
        next.delete(id);
        return next;
      });
    },
  });

  const ledgerColumns: CrudColumn<CommissionLedgerEntry>[] = [
    {
      key: "tenantId",
      label: t("entitlements.commissionLedger.tenantId"),
      priority: "core",
      render: (_value, item) => <CellIdentity primary={item.tenantId} />,
    },
    {
      key: "gateway",
      label: t("entitlements.commissionLedger.gateway"),
      priority: "secondary",
      groupable: true,
      render: (_value, item) => item.displayGateway,
    },
    {
      key: "collectionMethod",
      label: t("entitlements.commissionLedger.collectionMethod"),
      priority: "secondary",
      render: (_value, item) =>
        item.isInstant ? (
          <span className="inline-flex items-center gap-1.5 text-xs text-nx-ink-2">
            <Zap aria-hidden="true" className="h-3.5 w-3.5" />
            {t("entitlements.commissionLedger.collectionMethodInstant")}
          </span>
        ) : (
          <span className="inline-flex items-center gap-1.5 text-xs text-nx-ink-2">
            <ClipboardList aria-hidden="true" className="h-3.5 w-3.5" />
            {t("entitlements.commissionLedger.collectionMethodPostBilling")}
          </span>
        ),
    },
    {
      key: "grossAmount",
      label: t("entitlements.commissionLedger.grossAmount"),
      priority: "core",
      numeric: true,
      align: "end",
      render: (value, item) => (
        <CellNumeric
          value={value as number}
          format="currency"
          currency={item.currency}
          minimumFractionDigits={2}
          maximumFractionDigits={2}
        />
      ),
    },
    {
      key: "commissionAmount",
      label: t("entitlements.commissionLedger.commission"),
      priority: "secondary",
      numeric: true,
      align: "end",
      render: (value, item) => (
        <CellNumeric
          value={value as number}
          format="currency"
          currency={item.currency}
          minimumFractionDigits={2}
          maximumFractionDigits={2}
          suffix={`(${item.commissionRateDisplay})`}
          tone="muted"
        />
      ),
    },
    {
      key: "netAmount",
      label: t("entitlements.commissionLedger.netAmount"),
      priority: "core",
      numeric: true,
      align: "end",
      render: (value, item) => (
        <CellNumeric
          value={value as number}
          format="currency"
          currency={item.currency}
          minimumFractionDigits={2}
          maximumFractionDigits={2}
          emphasize
        />
      ),
    },
    {
      key: "status",
      label: t("entitlements.commissionLedger.status"),
      priority: "core",
      groupable: true,
      render: (value) => (
        <CellStatusDot
          tone={STATUS_TONE[String(value)] ?? "neutral"}
          label={String(value ?? "")}
        />
      ),
    },
    {
      key: "createdAt",
      label: t("entitlements.commissionLedger.date"),
      priority: "detail",
      render: (value) => <CellDate value={value as string} format="datetime" muted />,
    },
  ];

  const invoiceColumns: CrudColumn<CommissionInvoice>[] = [
    {
      key: "invoiceNumber",
      label: t("entitlements.commissionLedger.invoiceNumber"),
      priority: "core",
      render: (value) => <CellIdentity primary={String(value ?? "")} />,
    },
    {
      key: "periodStart",
      label: t("entitlements.commissionLedger.period"),
      priority: "secondary",
      render: (value, item) => (
        <span className="text-xs text-nx-ink-2 tabular-nums">
          {`${formatDateUtc(value)} - ${formatDateUtc(item.periodEnd)}`}
        </span>
      ),
    },
    {
      key: "totalCommission",
      label: t("entitlements.commissionLedger.total"),
      priority: "core",
      numeric: true,
      align: "end",
      render: (value, item) => (
        <CellNumeric
          value={value as number}
          format="currency"
          currency={item.currency}
          minimumFractionDigits={2}
          maximumFractionDigits={2}
          emphasize
        />
      ),
    },
    {
      key: "status",
      label: t("entitlements.commissionLedger.status"),
      priority: "core",
      groupable: true,
      render: (value) => (
        <CellStatusDot
          tone={STATUS_TONE[String(value)] ?? "neutral"}
          label={String(value ?? "")}
        />
      ),
    },
    {
      key: "actions",
      label: t("entitlements.commissionLedger.actions"),
      priority: "core",
      render: (_value, item) => item.id,
    },
  ];

  return {
    ledgerTable: {
      items: ledgerData?.items || [],
      pagination: {
        page: ledgerPage,
        pageSize,
        totalCount: ledgerData?.totalCount || 0,
        totalPages: Math.ceil((ledgerData?.totalCount || 0) / pageSize),
        onPageChange: setLedgerPage,
      },
      isLoading: isLoadingLedgers,
      columns: ledgerColumns,
    },
    invoiceTable: {
      items: invoiceData?.items || [],
      pagination: {
        page: invoicePage,
        pageSize,
        totalCount: invoiceData?.totalCount || 0,
        totalPages: Math.ceil((invoiceData?.totalCount || 0) / pageSize),
        onPageChange: setInvoicePage,
      },
      isLoading: isLoadingInvoices,
      columns: invoiceColumns,
    },
    actions: {
      waive: (id: string, notes: string) => waiveMutation.mutateAsync({ id, notes }),
      isWaiving: (id: string) => pendingWaiveIds.has(id),
      retry: (id: string) => retryMutation.mutateAsync(id),
      isRetrying: (id: string) => pendingRetryIds.has(id),
    },
  };
}
