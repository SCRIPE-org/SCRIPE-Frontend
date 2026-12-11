"use client";

import { useQuery } from "@tanstack/react-query";
import { entitlementsContainer } from "@modules/entitlements/di";
import { downloadBlobFile } from "@core/common/file-download";
import type { BillingDashboard } from "../../domain/entities/BillingDashboard";
import { appLogger } from "@/core/common/logger";

/**
 * Dashboard ViewModel — fetches server-computed KPIs from the billing dashboard API.
 * All financial calculations (MRR, ARR, churn) are performed on the backend.
 * This hook simply consumes the pre-computed data.
 */
export function useBillingDashboardViewModel() {
  const { billingRepository } = entitlementsContainer;

  const dashboardQuery = useQuery<BillingDashboard>({
    queryKey: ["entitlements", "billing", "dashboard"],
    queryFn: () => billingRepository.getDashboard(),
    staleTime: 60_000, // 1 minute cache
    refetchOnWindowFocus: false,
  });

  const downloadInvoicePdf = async (invoiceId: string, invoiceNumber: string) => {
    try {
      const fallbackFilename = `invoice-${invoiceNumber}.pdf`;
      if (typeof billingRepository.downloadInvoicePdfWithMeta === "function") {
        const { blob, filename } = await billingRepository.downloadInvoicePdfWithMeta(invoiceId);
        downloadBlobFile(blob, filename ?? fallbackFilename);
      } else {
        const blob = await billingRepository.downloadInvoicePdf(invoiceId);
        downloadBlobFile(blob, fallbackFilename);
      }
    } catch (error) {
      appLogger.error("Failed to download invoice PDF:", error);
    }
  };

  return {
    dashboard: dashboardQuery.data ?? null,
    isLoading: dashboardQuery.isLoading,
    isError: dashboardQuery.isError,
    refetch: dashboardQuery.refetch,
    downloadInvoicePdf,
  };
}
