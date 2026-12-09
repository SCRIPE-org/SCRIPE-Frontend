"use client";

import { useState, useCallback, useEffect, useRef } from "react";
import { useI18n } from "@core/providers/i18n-provider";
import { usePermission } from "@core/hooks/use-permission";
import { useEnhancedToast } from "@core/hooks/use-enhanced-toast";
import { useAcademyServiceLocator } from "@modules/academy/di";
import { ACADEMY_PERMISSIONS, downloadBlobFile, useAcademyScope } from "@modules/academy/shared";
import type { IAcademyFinanceRepository } from "../../domain/interfaces/IAcademyFinanceRepository";
import type {
  AcademyFeeReceivableItem,
  AcademyFeesSummaryByCurrency,
  FeesReceivablesFilters,
} from "../../domain/entities/AcademyReceivable";

/**
 * ViewModel managing Academy fees & receivables reconciliation state, pagination,
 * PBAC gating, tenant scoping, and authenticated CSV blob export.
 */
export function useAcademyFeesReceivablesViewModel(repositoryOverride?: IAcademyFinanceRepository) {
  const locator = useAcademyServiceLocator();
  const repository = repositoryOverride ?? locator.feesReceivablesRepository;
  const { t, language } = useI18n();
  const toast = useEnhancedToast();
  const toastRef = useRef(toast);
  toastRef.current = toast;
  const [tenantId] = useAcademyScope();
  const canView = usePermission(ACADEMY_PERMISSIONS.ACADEMY_ENROLLMENTS_VIEW);

  const [items, setItems] = useState<AcademyFeeReceivableItem[]>([]);
  const [summaries, setSummaries] = useState<AcademyFeesSummaryByCurrency[]>([]);
  const [totalCount, setTotalCount] = useState<number>(0);
  const [page, setPage] = useState<number>(1);
  const [pageSize, setPageSize] = useState<number>(25);
  const [asOfUtc, setAsOfUtc] = useState<string>("");
  const [blockedCapabilities, setBlockedCapabilities] = useState<string[]>([]);
  const [selectedItem, setSelectedItem] = useState<AcademyFeeReceivableItem | null>(null);

  const [branchFilter, setBranchFilter] = useState<string>("");
  const [programFilter, setProgramFilter] = useState<string>("");
  const [statusFilter, setStatusFilter] = useState<string>("");
  const [currencyFilter, setCurrencyFilter] = useState<string>("");
  const [overdueOnly, setOverdueOnly] = useState<boolean>(false);
  const [searchQuery, setSearchQuery] = useState<string>("");

  const [loading, setLoading] = useState<boolean>(false);
  const [exporting, setExporting] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const fetchReceivables = useCallback(
    async (filters?: FeesReceivablesFilters) => {
      if (!canView || !tenantId) {
        setItems([]);
        setSummaries([]);
        setTotalCount(0);
        setBlockedCapabilities([]);
        return;
      }

      setLoading(true);
      setError(null);
      const effectivePage = Math.max(1, filters?.page ?? page);
      const effectivePageSize = Math.min(100, Math.max(1, filters?.pageSize ?? pageSize));

      try {
        const data = await repository.getFeesReceivables({
          branchId: filters?.branchId ?? (branchFilter || undefined),
          programId: filters?.programId ?? (programFilter || undefined),
          billingStatus: filters?.billingStatus ?? (statusFilter || undefined),
          currencyCode: filters?.currencyCode ?? (currencyFilter || undefined),
          overdueOnly:
            filters?.overdueOnly !== undefined ? filters.overdueOnly : overdueOnly || undefined,
          page: effectivePage,
          pageSize: effectivePageSize,
        });

        setItems(data.items);
        setSummaries(data.summaries);
        setTotalCount(data.totalCount);
        setAsOfUtc(data.asOfUtc);
        setBlockedCapabilities(data.blockedCapabilities);
      } catch (err) {
        const msg = err instanceof Error ? err.message : t("academy.feesReceivables.loadError");
        setError(msg);
        toastRef.current.error(t("academy.feesReceivables.loadError"), { description: msg });
      } finally {
        setLoading(false);
      }
    },
    [
      canView,
      tenantId,
      repository,
      branchFilter,
      programFilter,
      statusFilter,
      currencyFilter,
      overdueOnly,
      page,
      pageSize,
      t,
    ],
  );

  const handleExportCsv = useCallback(async () => {
    if (!canView || !tenantId || exporting) return;
    setExporting(true);
    try {
      const blob = await repository.exportCsv({
        branchId: branchFilter || undefined,
        programId: programFilter || undefined,
        billingStatus: statusFilter || undefined,
        currencyCode: currencyFilter || undefined,
        overdueOnly: overdueOnly || undefined,
      });
      downloadBlobFile(
        blob,
        `academy_fees_receivables_${new Date().toISOString().slice(0, 10)}.csv`,
      );
      toastRef.current.success(t("academy.feesReceivables.exportSuccess"));
    } catch (err) {
      const msg = err instanceof Error ? err.message : t("academy.feesReceivables.exportError");
      toastRef.current.error(t("academy.feesReceivables.exportError"), { description: msg });
    } finally {
      setExporting(false);
    }
  }, [
    canView,
    tenantId,
    exporting,
    repository,
    branchFilter,
    programFilter,
    statusFilter,
    currencyFilter,
    overdueOnly,
    t,
  ]);

  const notifyFinanceOwnedAction = useCallback(
    (messageKey: string) => {
      toastRef.current.info(t("academy.feesReceivables.financeSystemOfRecord"), {
        description: t(messageKey),
      });
    },
    [t],
  );

  useEffect(() => {
    setSelectedItem(null);
    setItems([]);
    setSummaries([]);
    setTotalCount(0);
    setAsOfUtc("");
    setBlockedCapabilities([]);
    setError(null);
  }, [tenantId]);

  useEffect(() => {
    void fetchReceivables();
  }, [fetchReceivables]);

  const filteredItems = items.filter((item) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    const athleteEn = item.athleteNameEn?.toLowerCase() || "";
    const athleteAr = item.athleteNameAr || "";
    const inv = item.financeInvoiceReference?.toLowerCase() || "";
    const extRef = item.externalSettlementReference?.toLowerCase() || "";
    const progEn = item.programNameEn.toLowerCase();
    const progAr = item.programNameAr || "";
    return (
      athleteEn.includes(q) ||
      athleteAr.includes(q) ||
      inv.includes(q) ||
      extRef.includes(q) ||
      progEn.includes(q) ||
      progAr.includes(q)
    );
  });

  return {
    canView,
    tenantId,
    language,
    items: filteredItems,
    rawItems: items,
    summaries,
    totalCount,
    page,
    pageSize,
    asOfUtc,
    blockedCapabilities,
    selectedItem,
    branchFilter,
    programFilter,
    statusFilter,
    currencyFilter,
    overdueOnly,
    searchQuery,
    loading,
    exporting,
    error,
    setPage,
    setPageSize: (next: number) => {
      setPage(1);
      setPageSize(Math.min(100, Math.max(1, next)));
    },
    setSelectedItem,
    setBranchFilter: (next: string) => {
      setPage(1);
      setBranchFilter(next);
    },
    setProgramFilter: (next: string) => {
      setPage(1);
      setProgramFilter(next);
    },
    setStatusFilter: (next: string) => {
      setPage(1);
      setStatusFilter(next);
    },
    setCurrencyFilter: (next: string) => {
      setPage(1);
      setCurrencyFilter(next);
    },
    setOverdueOnly: (next: boolean) => {
      setPage(1);
      setOverdueOnly(next);
    },
    setSearchQuery,
    fetchReceivables,
    handleExportCsv,
    notifyFinanceOwnedAction,
  };
}
