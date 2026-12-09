"use client";

import { useCallback, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { getFinanceContainer } from "../../../di";
import type {
  FinanceInvoiceDetail,
  FinanceInvoiceLine,
  FinanceLineAttributionInput,
} from "../../domain/entities/Finance";
import { financeKeys } from "../utils/financeKeys";

function isVisibleActionableLine(line: FinanceInvoiceLine): boolean {
  return !line.isRedacted && line.id !== "redacted";
}

/**
 * Loads full invoice line details for line-level payment allocation or refund planning,
 * filtering out restricted cross-branch redacted rows (`id === "redacted"` / `isRedacted`)
 * so users only target authorized lines within their scope.
 */
export function useFinanceLineSettlement({
  tenantScope,
  invoiceId,
  mode,
  enabled,
}: {
  tenantScope: string | null;
  invoiceId: string;
  mode: "allocate" | "refund";
  enabled: boolean;
}) {
  const { financeRepository } = getFinanceContainer();
  const [useLineAttribution, setUseLineAttribution] = useState(false);
  const [lineAmounts, setLineAmounts] = useState<Record<string, string>>({});

  const detailQuery = useQuery<FinanceInvoiceDetail>({
    queryKey: financeKeys.invoiceDetail(tenantScope ?? "none", invoiceId),
    queryFn: () => financeRepository.getInvoiceById(invoiceId),
    enabled: Boolean(tenantScope) && Boolean(invoiceId) && enabled,
  });

  const detailData = detailQuery.data ?? null;
  const rawLines = detailData?.lines;

  const eligibleLines = useMemo(() => {
    const lines = rawLines ?? [];
    return lines.filter((line) => {
      if (!isVisibleActionableLine(line)) return false;
      if (mode === "allocate") return line.outstandingAmount > 0;
      return line.allocatedAmount - line.refundedAmount > 0;
    });
  }, [mode, rawLines]);

  const setLineAmount = useCallback((lineId: string, value: string) => {
    setLineAmounts((prev) => ({ ...prev, [lineId]: value }));
  }, []);

  const resetLines = useCallback(() => {
    setLineAmounts({});
    setUseLineAttribution(false);
  }, []);

  const parsedAttributions = useMemo<FinanceLineAttributionInput[]>(() => {
    if (!useLineAttribution) return [];
    const list: FinanceLineAttributionInput[] = [];
    for (const line of eligibleLines) {
      const numeric = Number(lineAmounts[line.id] ?? "");
      if (Number.isFinite(numeric) && numeric > 0) {
        list.push({ invoiceLineId: line.id, amount: numeric });
      }
    }
    return list;
  }, [eligibleLines, lineAmounts, useLineAttribution]);

  const lineTotalAmount = useMemo(
    () => parsedAttributions.reduce((sum, entry) => sum + entry.amount, 0),
    [parsedAttributions],
  );

  return {
    invoiceDetail: detailData,
    loading: detailQuery.isLoading,
    eligibleLines,
    hasRedactedLines: detailData?.hasRedactedLines ?? false,
    useLineAttribution,
    setUseLineAttribution,
    lineAmounts,
    setLineAmount,
    resetLines,
    parsedAttributions,
    lineTotalAmount,
  };
}
